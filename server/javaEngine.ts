import vm from 'node:vm';
import crypto from 'node:crypto';
import type {
  DiagnosticItem,
  ExecutionResult,
  ProjectFile,
  TestCaseResult,
  TestCaseSpec,
} from '../src/types/ide.ts';

interface ParsedExceptionHandler {
  exceptionTypes: string[];
  methodName: string;
  responseStatus?: number;
}

interface ParsedRoute {
  httpMethod: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  fullPath: string;
  methodName: string;
  corsOrigin?: string;
  params: {
    kind: 'path' | 'query' | 'body' | 'header' | 'file' | 'other';
    name: string;
    type: string;
    required: boolean;
    defaultValue?: string;
    validate?: boolean;
  }[];
  responseStatus?: number;
}

export interface MultipartUploadFile {
  fieldName: string;
  originalFilename: string;
  contentType: string;
  size: number;
  buffer: Buffer;
}

export interface MultipartPayload {
  files: Record<string, MultipartUploadFile>;
  fields: Record<string, string>;
}

interface ParsedClass {
  name: string;
  filePath: string;
  packageName: string;
  annotations: string[];
  superClass?: string;
  interfaces: string[];
  isInterface: boolean;
  isAbstract: boolean;
  isRecord?: boolean;
  corsOrigin?: string;
  basePath: string;
  routes: ParsedRoute[];
  exceptionHandlers: ParsedExceptionHandler[];
  autowiredFields: { fieldName: string; typeName: string }[];
  constructorDeps: { paramName: string; typeName: string }[];
  fields: { name: string; type: string; annotations: string[] }[];
  hasMain?: boolean;
  rawSource: string;
}

export interface SpringBootRuntime {
  workspaceKey: string;
  running: boolean;
  startedAt: number;
  port: number;
  classes: ParsedClass[];
  routes: {
    httpMethod: string;
    fullPath: string;
    controllerName: string;
    methodName: string;
    corsOrigin?: string;
    route: ParsedRoute;
  }[];
  exceptionAdvices: {
    adviceName: string;
    handlers: ParsedExceptionHandler[];
  }[];
  globalCorsOrigin?: string;
  vmContext: vm.Context;
  controllerInstances: Record<string, unknown>;
  sqlTables: Record<string, Record<string, unknown>[]>;
  virtualFiles: Record<string, string>;
  logs: string[];
}

const activeRuntimes = new Map<string, SpringBootRuntime>();

function stripCommentsAndStrings(code: string): string {
  let out = '';
  let inString = false;
  let inTextBlock = false;
  let inChar = false;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const next = code[i + 1] ?? '';
    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += '\n';
      } else {
        out += ' ';
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        out += '  ';
        i++;
      } else {
        out += ch === '\n' ? '\n' : ' ';
      }
      continue;
    }
    if (inTextBlock) {
      if (ch === '"' && code.slice(i, i + 3) === '"""') {
        inTextBlock = false;
        out += '"""';
        i += 2;
      } else {
        out += ch === '\n' ? '\n' : ' ';
      }
      continue;
    }
    if (inString) {
      if (ch === '\\' && i + 1 < code.length) {
        out += '  ';
        i++;
      } else if (ch === '"') {
        inString = false;
        out += '"';
      } else {
        out += ' ';
      }
      continue;
    }
    if (inChar) {
      if (ch === '\\' && i + 1 < code.length) {
        out += '  ';
        i++;
      } else if (ch === "'") {
        inChar = false;
        out += "'";
      } else {
        out += ' ';
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      out += '  ';
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      out += '  ';
      i++;
      continue;
    }
    if (ch === '"' && code.slice(i, i + 3) === '"""') {
      inTextBlock = true;
      out += '"""';
      i += 2;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += '"';
      continue;
    }
    if (ch === "'") {
      inChar = true;
      out += "'";
      continue;
    }
    out += ch;
  }
  return out;
}

export function validateJavaSyntax(files: ProjectFile[]): {
  diagnostics: DiagnosticItem[];
  stderr: string;
} {
  const diagnostics: DiagnosticItem[] = [];
  const stderrLines: string[] = [];

  for (const file of files) {
    if (file.language !== 'java') continue;
    const lines = file.content.split('\n');
    const stripped = stripCommentsAndStrings(file.content);

    // 1. Check brace / paren / bracket balance
    const stack: { ch: string; line: number; col: number }[] = [];
    const pairs: Record<string, string> = { '{': '}', '(': ')', '[': ']' };
    const closing: Record<string, string> = { '}': '{', ')': '(', ']': '[' };
    let lineNum = 1;
    let colNum = 0;

    for (let i = 0; i < stripped.length; i++) {
      const ch = stripped[i];
      if (ch === '\n') {
        lineNum++;
        colNum = 0;
        continue;
      }
      colNum++;
      if (pairs[ch]) {
        stack.push({ ch, line: lineNum, col: colNum });
      } else if (closing[ch]) {
        const last = stack[stack.length - 1];
        if (!last || last.ch !== closing[ch]) {
          diagnostics.push({
            file: file.name,
            line: lineNum,
            column: colNum,
            severity: 'error',
            message: `unexpected '${ch}'`,
            suggestion: `Check matching '${closing[ch]}' before line ${lineNum}.`,
          });
          stderrLines.push(
            `${file.name}:${lineNum}: error: unexpected '${ch}'\n  ${lines[lineNum - 1] ?? ''}\n  ${' '.repeat(Math.max(0, colNum - 1))}^`
          );
        } else {
          stack.pop();
        }
      }
    }

    if (stack.length > 0) {
      const unclosed = stack[stack.length - 1];
      const expected = pairs[unclosed.ch];
      diagnostics.push({
        file: file.name,
        line: unclosed.line,
        column: unclosed.col,
        severity: 'error',
        message: `reached end of file while parsing; expected '${expected}'`,
        suggestion: `You opened '${unclosed.ch}' on line ${unclosed.line} without closing it with '${expected}'.`,
      });
      stderrLines.push(
        `${file.name}:${unclosed.line}: error: reached end of file while parsing (missing '${expected}')\n  ${lines[unclosed.line - 1] ?? ''}\n  ${' '.repeat(Math.max(0, unclosed.col - 1))}^`
      );
    }

    // 2. Check missing semicolons on obvious Java statements
    const strippedLines = stripped.split('\n');
    let parenDepth = 0;
    for (let idx = 0; idx < strippedLines.length; idx++) {
      const rawLine = strippedLines[idx];
      const trimmed = rawLine.trim();
      for (const c of trimmed) {
        if (c === '(') parenDepth++;
        if (c === ')') parenDepth = Math.max(0, parenDepth - 1);
      }
      if (!trimmed) continue;
      if (parenDepth > 0) continue;
      if (
        trimmed.startsWith('@') ||
        /^(?:public|private|protected)?\s*(?:abstract\s+|final\s+|static\s+)*(?:class|interface|enum|record)\s+/.test(
          trimmed
        ) ||
        trimmed.endsWith('{') ||
        trimmed.endsWith('}') ||
        trimmed.endsWith(';') ||
        trimmed.endsWith(',') ||
        trimmed.endsWith(':') ||
        trimmed.endsWith('(') ||
        trimmed.endsWith('[') ||
        trimmed.endsWith('.') ||
        trimmed.endsWith('->') ||
        trimmed.endsWith('"""') ||
        (/(?:\+\+|--)$/.test(trimmed) === false && /[+\-*/%=&|?<>^]$/.test(trimmed)) ||
        /^(?:throws|implements|extends|case\b|default\b)/.test(trimmed)
      ) {
        continue;
      }
      // Control structures or method/constructor signatures
      if (
        /^(if|else|for|while|switch|try|catch|finally|do)\b/.test(trimmed) ||
        (/\)\s*(?:throws\s+[\w.,\s]+)?$/.test(trimmed) &&
          /^(?:(?:public|private|protected|static|final|abstract|synchronized|default)\s+)*[\w.<>[\],\s?]+\s+[A-Za-z_]\w*\s*\(/.test(
            trimmed
          ))
      ) {
        continue;
      }
      // Check if next non-empty line continues the expression or opens a block
      let nextTrimmed = '';
      for (let j = idx + 1; j < strippedLines.length; j++) {
        if (strippedLines[j].trim()) {
          nextTrimmed = strippedLines[j].trim();
          break;
        }
      }
      if (
        nextTrimmed.startsWith('{') ||
        nextTrimmed.startsWith('.') ||
        nextTrimmed.startsWith('+') ||
        nextTrimmed.startsWith('-') ||
        nextTrimmed.startsWith('*') ||
        nextTrimmed.startsWith('/') ||
        nextTrimmed.startsWith('&&') ||
        nextTrimmed.startsWith('||') ||
        nextTrimmed.startsWith('?') ||
        nextTrimmed.startsWith(':') ||
        nextTrimmed.startsWith(')') ||
        nextTrimmed.startsWith('->') ||
        nextTrimmed.startsWith('"""') ||
        nextTrimmed.startsWith('throws ') ||
        nextTrimmed.startsWith('implements ') ||
        nextTrimmed.startsWith('extends ')
      ) {
        continue;
      }
      // Likely missing semicolon on statement
      if (
        /^(package |import |return\b|throw |break|continue|System\.|var |int |long |double |float |boolean |char |byte |short |String |List<|ArrayList<|LinkedList<|Queue<|Deque<|ArrayDeque<|PriorityQueue<|Map<|HashMap<|LinkedHashMap<|TreeMap<|ConcurrentHashMap<|Set<|HashSet<|LinkedHashSet<|TreeSet<|BlockingQueue<|ArrayBlockingQueue<|LinkedBlockingQueue<|Thread |Runnable |ExecutorService |CompletableFuture<|Future<|AtomicInteger |AtomicLong |AtomicBoolean |ReentrantLock |CountDownLatch |this\.|[a-zA-Z_]\w*\s*=|[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)+\(.*\)$)/.test(
          trimmed
        )
      ) {
        const originalLine = lines[idx] ?? '';
        diagnostics.push({
          file: file.name,
          line: idx + 1,
          column: originalLine.length + 1,
          severity: 'error',
          message: `';' expected`,
          suggestion: `Add a semicolon ';' at the end of line ${idx + 1}.`,
        });
        stderrLines.push(
          `${file.name}:${idx + 1}: error: ';' expected\n  ${originalLine}\n  ${' '.repeat(originalLine.length)}^`
        );
      }
    }
  }

  return {
    diagnostics,
    stderr: stderrLines.join('\n\n'),
  };
}

function parseResponseStatus(anns: string): number | undefined {
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.CREATED\s*\)/.test(anns)) return 201;
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.NO_CONTENT\s*\)/.test(anns)) return 204;
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.BAD_REQUEST\s*\)/.test(anns)) return 400;
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.UNAUTHORIZED\s*\)/.test(anns)) return 401;
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.FORBIDDEN\s*\)/.test(anns)) return 403;
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.NOT_FOUND\s*\)/.test(anns)) return 404;
  if (/@ResponseStatus\(\s*(?:value\s*=\s*)?HttpStatus\.CONFLICT\s*\)/.test(anns)) return 409;
  return undefined;
}

function parseCorsOrigin(anns: string): string | undefined {
  if (!/@CrossOrigin\b/.test(anns)) return undefined;
  const originMatch = anns.match(/@CrossOrigin\(\s*(?:origins\s*=\s*|value\s*=\s*)?\{?\s*"([^"]*)"/);
  return originMatch?.[1] || '*';
}

function parseJavaClasses(files: ProjectFile[]): ParsedClass[] {
  const classes: ParsedClass[] = [];

  for (const file of files) {
    if (file.language !== 'java') continue;
    const rawSrc = file.content;
    const { protectedCode: src, literals } = protectLiterals(rawSrc);
    const pkgMatch = src.match(/^\s*package\s+([\w.]+)\s*;/m);
    const packageName = pkgMatch ? pkgMatch[1] : '';

    // Find class/interface/record declaration (comments stripped & string literals shielded)
    const classRegex =
      /((?:@[A-Za-z_]\w*(?:\([^)]*\))?\s*)*)(?:public\s+|private\s+|protected\s+)?(?:(abstract)\s+)?(class|interface|record)\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?(?:\s*\([^)]*\))?(?:\s+extends\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?)?(?:\s+implements\s+([^{]+))?\s*\{/g;

    let match: RegExpExecArray | null;
    while ((match = classRegex.exec(src)) !== null) {
      const annotationBlock = restoreLiterals(match[1] || '', literals);
      const isAbstract = Boolean(match[2]);
      const isInterface = match[3] === 'interface';
      const isRecord = match[3] === 'record';
      const name = match[4];
      const superClass = match[5];
      const interfaces = match[6]
        ? match[6].split(',').map((s) => s.trim().replace(/<.*>/, ''))
        : [];

      const annotations = [...annotationBlock.matchAll(/@([A-Za-z_]\w*)/g)].map(
        (m) => m[1]
      );
      const reqMapMatch = annotationBlock.match(
        /@RequestMapping\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"\s*\)/
      );
      const basePath = reqMapMatch ? reqMapMatch[1] : '';
      const classCorsOrigin = parseCorsOrigin(annotationBlock);

      // Extract class body via brace matching on comment/literal-protected source
      const bodyStart = match.index + match[0].length;
      let depth = 1;
      let i = bodyStart;
      while (i < src.length && depth > 0) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        i++;
      }
      const classBody = src.slice(bodyStart, i - 1);

      const routes: ParsedRoute[] = [];
      const exceptionHandlers: ParsedExceptionHandler[] = [];
      const autowiredFields: { fieldName: string; typeName: string }[] = [];
      const constructorDeps: { paramName: string; typeName: string }[] = [];
      const fields: { name: string; type: string; annotations: string[] }[] = [];

      // Parse fields and @Autowired
      const fieldRegex =
        /((?:@[A-Za-z_]\w*(?:\([^)]*\))?\s*)*)(?:private|protected|public)\s+(?:final\s+)?([\w<>[\],\s?]+?)\s+([a-zA-Z_]\w*)\s*(?:=[^;]+)?;/g;
      let fMatch: RegExpExecArray | null;
      while ((fMatch = fieldRegex.exec(classBody)) !== null) {
        const fAnn = restoreLiterals(fMatch[1] || '', literals);
        const fType = fMatch[2].trim();
        const fName = fMatch[3].trim();
        const annList = [...fAnn.matchAll(/@([A-Za-z_]\w*)/g)].map((m) => m[1]);
        fields.push({ name: fName, type: fType, annotations: annList });
        if (annList.includes('Autowired')) {
          autowiredFields.push({ fieldName: fName, typeName: fType.replace(/<.*>/, '') });
        }
      }

      // Parse constructor dependencies
      const ctorRegex = new RegExp(`public\\s+${name}\\s*\\(([^)]*)\\)\\s*\\{`);
      const ctorMatch = classBody.match(ctorRegex);
      if (ctorMatch && ctorMatch[1].trim()) {
        const params = splitTopLevelCommas(ctorMatch[1]);
        for (const p of params) {
          const parts = p.trim().split(/\s+/);
          if (parts.length >= 2) {
            constructorDeps.push({
              typeName: parts[parts.length - 2].replace(/<.*>/, ''),
              paramName: parts[parts.length - 1],
            });
          }
        }
      }

      // Parse Spring route methods and @ExceptionHandler methods
      const methodAnnRegex =
        /((?:@[A-Za-z_]\w*(?:\([^)]*\))?\s*)+)(?:public|private|protected)?\s*[\w<>[\],?\s]+\s+([a-zA-Z_]\w*)\s*\(/g;
      let mMatch: RegExpExecArray | null;
      while ((mMatch = methodAnnRegex.exec(classBody)) !== null) {
        const anns = restoreLiterals(mMatch[1], literals);
        const methodName = mMatch[2];
        // Read balanced parameter list inside (...)
        let pIdx = mMatch.index + mMatch[0].length;
        let pDepth = 1;
        const pStart = pIdx;
        while (pIdx < classBody.length && pDepth > 0) {
          const ch = classBody[pIdx];
          if (ch === '(') pDepth++;
          else if (ch === ')') pDepth--;
          pIdx++;
        }
        const paramsRaw = restoreLiterals(classBody.slice(pStart, Math.max(pStart, pIdx - 1)), literals);
        const afterParams = classBody.slice(pIdx, pIdx + 120);
        if (!/^\s*(?:throws\s+[\w.,\s]+)?\{/.test(afterParams)) continue;

        // Check @ExceptionHandler methods
        const excMatch = anns.match(/@ExceptionHandler\(\s*\{?([^)]+)\}?\s*\)/);
        if (excMatch) {
          const exceptionTypes = [...excMatch[1].matchAll(/([A-Za-z_]\w*)\.class/g)].map((x) => x[1]);
          if (exceptionTypes.length > 0) {
            exceptionHandlers.push({
              exceptionTypes,
              methodName,
              responseStatus: parseResponseStatus(anns),
            });
          }
          continue;
        }

        let httpMethod: ParsedRoute['httpMethod'] | null = null;
        let subPath = '';

        const mappingPatterns: {
          regex: RegExp;
          method: ParsedRoute['httpMethod'];
        }[] = [
          {
            regex: /@GetMapping(?:\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"[^)]*\)|\(\s*[^)]*\))?/,
            method: 'GET',
          },
          {
            regex: /@PostMapping(?:\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"[^)]*\)|\(\s*[^)]*\))?/,
            method: 'POST',
          },
          {
            regex: /@PutMapping(?:\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"[^)]*\)|\(\s*[^)]*\))?/,
            method: 'PUT',
          },
          {
            regex: /@DeleteMapping(?:\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"[^)]*\)|\(\s*[^)]*\))?/,
            method: 'DELETE',
          },
          {
            regex: /@PatchMapping(?:\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"[^)]*\)|\(\s*[^)]*\))?/,
            method: 'PATCH',
          },
        ];

        for (const mp of mappingPatterns) {
          const found = anns.match(mp.regex);
          if (found) {
            httpMethod = mp.method;
            subPath = found[1] ?? '';
            break;
          }
        }

        if (!httpMethod) {
          const reqM = anns.match(
            /@RequestMapping\(\s*(?:(?:value|path)\s*=\s*)?"([^"]*)"(?:[^)]*method\s*=\s*RequestMethod\.(\w+))?[^)]*\)/
          );
          if (reqM) {
            subPath = reqM[1] ?? '';
            const mVerb = (reqM[2] ?? 'GET').toUpperCase();
            if (mVerb === 'POST' || mVerb === 'PUT' || mVerb === 'DELETE' || mVerb === 'PATCH') {
              httpMethod = mVerb;
            } else {
              httpMethod = 'GET';
            }
          }
        }

        if (!httpMethod) continue;

        const cleanBase = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
        const cleanSub = subPath
          ? subPath.startsWith('/')
            ? subPath
            : `/${subPath}`
          : '';
        const fullPath = `${cleanBase}${cleanSub}` || '/';

        // Parse method parameters
        const parsedParams: ParsedRoute['params'] = [];
        if (paramsRaw.trim()) {
          const splitParams = splitTopLevelCommas(paramsRaw);
          for (const rawP of splitParams) {
            const p = rawP.trim();
            const isBody = /@RequestBody\b/.test(p);
            const isValid = /@Valid\b/.test(p);
            const pathVar = p.match(/@PathVariable(?:\(\s*(?:value\s*=\s*|name\s*=\s*)?"([^"]+)"\s*\))?/);
            const reqParam = p.match(/@(?:RequestParam|RequestPart)(?:\(([^)]*)\))?/);
            const reqHeader = p.match(/@RequestHeader(?:\(([^)]*)\))?/);

            const cleaned = p
              .replace(/@[A-Za-z_]\w*(?:\([^)]*\))?\s*/g, '')
              .trim();
            const tokens = cleaned.split(/\s+/);
            const paramName = tokens[tokens.length - 1] ?? 'arg';
            const paramType = tokens.slice(0, -1).join(' ') || 'Object';

            if (/\bMultipartFile\b/.test(paramType)) {
              const opts = reqParam?.[1] || '';
              const explicitName =
                opts.match(/(?:value|name)\s*=\s*"([^"]+)"/)?.[1] ||
                opts.match(/^\s*"([^"]+)"\s*$/)?.[1];
              const requiredFalse = /required\s*=\s*false/.test(opts);
              parsedParams.push({
                kind: 'file',
                name: explicitName || paramName,
                type: paramType,
                required: !requiredFalse,
              });
            } else if (isBody) {
              parsedParams.push({
                kind: 'body',
                name: paramName,
                type: paramType,
                required: true,
                validate: isValid,
              });
            } else if (pathVar) {
              parsedParams.push({
                kind: 'path',
                name: pathVar[1] || paramName,
                type: paramType,
                required: true,
              });
            } else if (reqParam) {
              const opts = reqParam[1] || '';
              const explicitName =
                opts.match(/(?:value|name)\s*=\s*"([^"]+)"/)?.[1] ||
                opts.match(/^\s*"([^"]+)"\s*$/)?.[1];
              const requiredFalse = /required\s*=\s*false/.test(opts);
              const defVal = opts.match(/defaultValue\s*=\s*"([^"]*)"/)?.[1];
              parsedParams.push({
                kind: 'query',
                name: explicitName || paramName,
                type: paramType,
                required: !requiredFalse && defVal === undefined,
                defaultValue: defVal,
              });
            } else if (reqHeader) {
              const hOpts = reqHeader[1] || '';
              const explicitHeader =
                hOpts.match(/(?:value|name)\s*=\s*"([^"]+)"/)?.[1] ||
                hOpts.match(/^\s*"([^"]+)"\s*$/)?.[1];
              const requiredFalse = /required\s*=\s*false/.test(hOpts);
              parsedParams.push({
                kind: 'header',
                name: explicitHeader || paramName,
                type: paramType,
                required: !requiredFalse,
              });
            } else {
              parsedParams.push({
                kind: 'other',
                name: paramName,
                type: paramType,
                required: false,
              });
            }
          }
        }

        const responseStatus = parseResponseStatus(anns);
        const methodCorsOrigin = parseCorsOrigin(anns) || classCorsOrigin;

        routes.push({
          httpMethod,
          fullPath,
          methodName,
          corsOrigin: methodCorsOrigin,
          params: parsedParams,
          responseStatus,
        });
      }

      classes.push({
        name,
        filePath: file.path,
        packageName,
        annotations,
        superClass,
        interfaces,
        isInterface,
        isAbstract,
        isRecord,
        corsOrigin: classCorsOrigin,
        basePath,
        routes,
        exceptionHandlers,
        autowiredFields,
        constructorDeps,
        fields,
        hasMain: /(?:public\s+static|static\s+public)\s+void\s+main\s*\(/.test(classBody),
        rawSource: rawSrc,
      });
    }
  }

  return classes;
}

function splitTopLevelCommas(input: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let angle = 0;
  let current = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '<') angle++;
    else if (ch === '>') angle = Math.max(0, angle - 1);
    if (ch === ',' && depth === 0 && angle === 0) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) result.push(current);
  return result;
}

const GENERIC_ARGS_RE = '<(?:[^<>]|<(?:[^<>]|<(?:[^<>]|<[^>]*>)*>)*>)*>';

function protectLiterals(src: string): { protectedCode: string; literals: string[] } {
  const literals: string[] = [];
  let out = '';
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1] ?? '';

    // Line comment -> replace with spaces preserving newline
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }

    // Block comment -> replace with spaces preserving newlines
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < src.length) {
        if (src[i] === '*' && src[i + 1] === '/') {
          i += 2;
          break;
        }
        if (src[i] === '\n') out += '\n';
        i++;
      }
      out += ' ';
      continue;
    }

    // Java text block """..."""
    if (ch === '"' && src.slice(i, i + 3) === '"""') {
      i += 3;
      if (src[i] === '\r') i++;
      if (src[i] === '\n') i++;
      const start = i;
      while (i < src.length && src.slice(i, i + 3) !== '"""') i++;
      const rawBlock = src.slice(start, i);
      if (src.slice(i, i + 3) === '"""') i += 3;
      const idx = literals.length;
      literals.push(JSON.stringify(rawBlock));
      out += `__JLIT_${idx}__`;
      continue;
    }

    // Standard string literal "..."
    if (ch === '"') {
      const start = i;
      i++;
      while (i < src.length) {
        if (src[i] === '\\' && i + 1 < src.length) {
          i += 2;
        } else if (src[i] === '"') {
          i++;
          break;
        } else {
          i++;
        }
      }
      const idx = literals.length;
      literals.push(src.slice(start, i));
      out += `__JLIT_${idx}__`;
      continue;
    }

    // Char literal '...' -> convert to JS string literal token
    if (ch === "'") {
      const start = i;
      i++;
      while (i < src.length) {
        if (src[i] === '\\' && i + 1 < src.length) {
          i += 2;
        } else if (src[i] === "'") {
          i++;
          break;
        } else {
          i++;
        }
      }
      const idx = literals.length;
      literals.push(src.slice(start, i));
      out += `__JLIT_${idx}__`;
      continue;
    }

    out += ch;
    i++;
  }

  return { protectedCode: out, literals };
}

function restoreLiterals(code: string, literals: string[]): string {
  return code.replace(/__JLIT_(\d+)__/g, (_, idxStr) => literals[Number(idxStr)] ?? '""');
}

function stripBalancedAnnotations(code: string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    if (code[i] === '@') {
      let j = i + 1;
      if (j < code.length && /[A-Za-z_]/.test(code[j])) {
        while (j < code.length && /[\w.]/.test(code[j])) j++;
        let k = j;
        while (k < code.length && /\s/.test(code[k])) k++;
        if (code[k] === '(') {
          let depth = 1;
          k++;
          while (k < code.length && depth > 0) {
            if (code[k] === '(') depth++;
            else if (code[k] === ')') depth--;
            k++;
          }
          i = k;
          out += ' ';
          continue;
        }
        i = j;
        out += ' ';
        continue;
      }
    }
    out += code[i];
    i++;
  }
  return out;
}

// Convert Java source code into clean sandboxed JS classes/functions
function transpileJavaSourceToJS(javaSources: string[]): string {
  const combined = javaSources.join('\n\n');
  const { protectedCode, literals } = protectLiterals(combined);

  // Strip package and import statements cleanly (handles consecutive declarations on same/adjacent lines)
  let code = protectedCode;
  let prevCode = '';
  while (code !== prevCode) {
    prevCode = code;
    code = code.replace(/(^|[;\n])\s*(?:package|import)\s+(?:static\s+)?[\w.*]+\s*;/g, '$1');
  }

  // Strip annotations cleanly (safe: strings are protected as __JLIT_n__)
  code = stripBalancedAnnotations(code);

  // Rewrite simple anonymous Runnable / Thread / Comparator classes before class extraction
  code = rewriteAnonymousInnerClasses(code);

  // Handle interfaces -> skip interface declarations so they don't break JS syntax
  code = removeInterfaces(code);

  // Handle enums & records -> extract prebuilt JS classes so transformJavaClassesToJS doesn't re-parse them
  const { cleanedCode, prebuiltJs } = transformEnumsAndRecords(code);

  // Transform Java classes and methods block by block
  const jsCode = prebuiltJs.join('\n') + '\n' + transformJavaClassesToJS(cleanedCode);
  return restoreLiterals(jsCode, literals);
}

function rewriteAnonymousInnerClasses(src: string): string {
  const anonRe = /\bnew\s+(Runnable|Thread|Comparator)(?:\s*<[^>]*>)?\s*\(\s*\)\s*\{/g;
  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = anonRe.exec(src)) !== null) {
    out += src.slice(lastIndex, match.index);
    const kind = match[1];
    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let i = bodyStart;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') depth--;
      i++;
    }
    const inner = src.slice(bodyStart, i - 1);
    if (kind === 'Runnable' || kind === 'Thread') {
      const runMatch = inner.match(/\bpublic\s+void\s+run\s*\(\s*\)\s*\{([\s\S]*)\}\s*$/);
      if (runMatch) {
        const lambdaExpr = `() => {\n${runMatch[1]}\n}`;
        out += kind === 'Thread' ? `new Thread(${lambdaExpr})` : lambdaExpr;
      } else {
        out += src.slice(match.index, i);
      }
    } else if (kind === 'Comparator') {
      const cmpMatch = inner.match(
        /\bpublic\s+int\s+compare\s*\(\s*[\w.<>[\]\s]+\s+([A-Za-z_]\w*)\s*,\s*[\w.<>[\]\s]+\s+([A-Za-z_]\w*)\s*\)\s*\{([\s\S]*)\}\s*$/
      );
      if (cmpMatch) {
        out += `(${cmpMatch[1]}, ${cmpMatch[2]}) => {\n${cmpMatch[3]}\n}`;
      } else {
        out += src.slice(match.index, i);
      }
    } else {
      out += src.slice(match.index, i);
    }
    lastIndex = i;
    anonRe.lastIndex = i;
  }
  out += src.slice(lastIndex);
  return out;
}

function transformEnumsAndRecords(src: string): { cleanedCode: string; prebuiltJs: string[] } {
  const prebuiltJs: string[] = [];

  // Rewrite Java enums: enum Role { ADMIN, USER; ... } -> class Role { static ADMIN = "ADMIN"; static USER = "USER"; ... }
  const code = src.replace(
    /\b(?:public\s+|private\s+|protected\s+)?enum\s+([A-Za-z_]\w*)(?:\s+implements\s+[^{]+)?\s*\{([\s\S]*?)\}/g,
    (_, enumName: string, inner: string) => {
      const semiIdx = inner.indexOf(';');
      const constantsPart = semiIdx === -1 ? inner : inner.slice(0, semiIdx);
      const constants = constantsPart
        .split(',')
        .map((c) => c.trim().replace(/\(.*\)$/, '').trim())
        .filter((c) => /^[A-Za-z_]\w*$/.test(c));
      const statics = constants.map((c) => `  static ${c} = "${c}";`).join('\n');
      prebuiltJs.push(`class ${enumName} {\n${statics}\n}\nglobalThis.${enumName} = ${enumName};`);
      return '';
    }
  );

  // Rewrite Java records: record UserDto(String name, int age) { ... }
  const recordHeaderRegex =
    /\b(?:public\s+|private\s+|protected\s+)?record\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?\s*\(([^)]*)\)(?:\s+implements\s+[^{]+)?\s*\{/g;
  let cleanedCode = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = recordHeaderRegex.exec(code)) !== null) {
    cleanedCode += code.slice(lastIndex, match.index);
    const recName = match[1];
    const paramsRaw = match[2].trim();
    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let i = bodyStart;
    while (i < code.length && depth > 0) {
      if (code[i] === '{') depth++;
      else if (code[i] === '}') depth--;
      i++;
    }
    const extraBody = code.slice(bodyStart, i - 1).trim();
    const fields = paramsRaw
      ? splitTopLevelCommas(paramsRaw)
          .map((p) => p.trim().split(/\s+/).pop() || '')
          .filter(Boolean)
      : [];
    prebuiltJs.push(buildJSClass(recName, undefined, extraBody, fields));
    lastIndex = i;
    recordHeaderRegex.lastIndex = i;
  }
  cleanedCode += code.slice(lastIndex);
  return { cleanedCode, prebuiltJs };
}

function removeInterfaces(src: string): string {
  let result = '';
  let i = 0;
  const regex = new RegExp(
    `\\b(?:public\\s+)?interface\\s+[A-Za-z_]\\w*(?:\\s*${GENERIC_ARGS_RE})?(?:\\s+extends\\s+[^{]+)?\\s*\\{`,
    'g'
  );
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(src)) !== null) {
    result += src.slice(lastIndex, match.index);
    let depth = 1;
    i = match.index + match[0].length;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') depth--;
      i++;
    }
    lastIndex = i;
    regex.lastIndex = i;
  }
  result += src.slice(lastIndex);
  return result;
}

function transformJavaClassesToJS(src: string): string {
  const classHeaderRegex = new RegExp(
    `(?:public\\s+|private\\s+|protected\\s+)?(?:abstract\\s+|final\\s+|static\\s+)*class\\s+([A-Za-z_]\\w*)(?:\\s*${GENERIC_ARGS_RE})?(?:\\s+extends\\s+([A-Za-z_]\\w*)(?:\\s*${GENERIC_ARGS_RE})?)?(?:\\s+implements\\s+[^{]+)?\\s*\\{`,
    'g'
  );

  const parsed: { className: string; superClass?: string; jsCode: string }[] = [];
  let trailing = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = classHeaderRegex.exec(src)) !== null) {
    trailing += src.slice(lastIndex, match.index);
    const className = match[1];
    const superClass = match[2];

    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let i = bodyStart;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') depth--;
      i++;
    }
    const classBody = src.slice(bodyStart, i - 1);
    parsed.push({
      className,
      superClass,
      jsCode: buildJSClass(className, superClass, classBody),
    });
    lastIndex = i;
    classHeaderRegex.lastIndex = i;
  }

  trailing += src.slice(lastIndex);

  // Topological sort so parent classes are declared before subclasses
  const byName = new Map(parsed.map((c) => [c.className, c]));
  const visited = new Set<string>();
  const ordered: string[] = [];

  const visit = (c: { className: string; superClass?: string; jsCode: string }) => {
    if (visited.has(c.className)) return;
    visited.add(c.className);
    if (c.superClass && byName.has(c.superClass)) {
      visit(byName.get(c.superClass)!);
    }
    ordered.push(c.jsCode);
  };

  for (const c of parsed) {
    visit(c);
  }

  return ordered.join('\n') + '\n' + trailing;
}

function extractSuperCall(code: string): { fullMatch: string; argsRaw: string } | null {
  const m = /\bsuper\s*\(/.exec(code);
  if (!m) return null;
  const openIdx = m.index + m[0].length;
  let depth = 1;
  let i = openIdx;
  while (i < code.length && depth > 0) {
    if (code[i] === '(') depth++;
    else if (code[i] === ')') depth--;
    i++;
  }
  const argsRaw = code.slice(openIdx, Math.max(openIdx, i - 1));
  let end = i;
  while (end < code.length && /\s/.test(code[end])) end++;
  if (code[end] === ';') end++;
  return { fullMatch: code.slice(m.index, end), argsRaw };
}

function buildJSClass(
  className: string,
  superClass: string | undefined,
  body: string,
  recordFields?: string[]
): string {
  const fields: { name: string; init: string; isStatic: boolean }[] = [];
  const constructors: { params: string[]; body: string }[] = [];
  const methods: { name: string; params: string[]; body: string; isStatic: boolean }[] = [];
  const nestedJsBlocks: string[] = [];
  const staticCtxNested: string[] = [];

  let i = 0;
  while (i < body.length) {
    while (i < body.length && /\s/.test(body[i])) i++;
    if (i >= body.length) break;

    let paren = 0;
    let angle = 0;
    let bracket = 0;
    let brace = 0;
    let seenEq = false;
    let start = i;
    let foundChar = '';

    while (i < body.length) {
      const ch = body[i];
      if (ch === '(') paren++;
      else if (ch === ')') paren = Math.max(0, paren - 1);
      else if (ch === '[') bracket++;
      else if (ch === ']') bracket = Math.max(0, bracket - 1);
      else if (!seenEq && paren === 0 && brace === 0 && ch === '<') angle++;
      else if (!seenEq && paren === 0 && brace === 0 && ch === '>') angle = Math.max(0, angle - 1);
      else if (!seenEq && paren === 0 && angle === 0 && bracket === 0 && ch === '=') {
        seenEq = true;
      } else if (seenEq) {
        if (ch === '{') brace++;
        else if (ch === '}') brace = Math.max(0, brace - 1);
        else if (paren === 0 && bracket === 0 && brace === 0 && ch === ';') {
          foundChar = ';';
          break;
        }
      } else if (paren === 0 && angle === 0 && bracket === 0 && (ch === ';' || ch === '{')) {
        foundChar = ch;
        break;
      }
      i++;
    }

    const header = body.slice(start, i).trim();

    if (foundChar === ';') {
      i++;
      if (!header) continue;
      // Ignore nested abstract method signatures without body
      if (/\)\s*$/.test(header) && !header.includes('=')) continue;
      const isStatic = /\bstatic\b/.test(header);
      const eqIdx = header.indexOf('=');
      const left = eqIdx === -1 ? header : header.slice(0, eqIdx).trim();
      let init = eqIdx === -1 ? 'null' : transformJavaExpressions(header.slice(eqIdx + 1).trim());
      // Handle array literal field init: int[] nums = {1, 2, 3}
      if (init.startsWith('{') && init.endsWith('}') && !init.includes(':')) {
        init = `[${init.slice(1, -1)}]`;
      }
      if (eqIdx === -1) {
        if (/\b(int|long|double|float|short|byte)\b/.test(left) && !left.includes('[')) init = '0';
        else if (/\bboolean\b/.test(left) && !left.includes('[')) init = 'false';
      }
      const nameMatch = left.match(/([A-Za-z_]\w*)\s*(?:\[\s*\])*$/);
      if (nameMatch) {
        fields.push({ name: nameMatch[1], init, isStatic });
      }
      continue;
    }

    if (foundChar === '{') {
      const blockStart = i + 1;
      let bDepth = 1;
      i++;
      while (i < body.length && bDepth > 0) {
        const ch = body[i];
        if (ch === '{') bDepth++;
        else if (ch === '}') bDepth--;
        i++;
      }
      const blockBody = body.slice(blockStart, i - 1);

      if (!header || header === 'static') continue;

      // Support nested classes (e.g., static class Node { ... }) by hoisting them
      const nestedClassMatch = header.match(
        new RegExp(`^(?:(?:public|private|protected|static|final|abstract)\\s+)*class\\s+([A-Za-z_]\\w*)(?:\\s*${GENERIC_ARGS_RE})?(?:\\s+extends\\s+([A-Za-z_]\\w*)(?:\\s*${GENERIC_ARGS_RE})?)?(?:\\s+implements\\s+[^{]+)?$`)
      );
      if (nestedClassMatch) {
        const nestedName = nestedClassMatch[1];
        const nestedSuper = nestedClassMatch[2];
        // Prepend nested class to trailing output outside enclosing class
        if (!staticCtxNested.includes(nestedName)) {
          staticCtxNested.push(nestedName);
          nestedJsBlocks.push(buildJSClass(nestedName, nestedSuper, blockBody));
        }
        continue;
      }

      const openP = header.indexOf('(');
      const closeP = header.lastIndexOf(')');
      if (openP !== -1 && closeP !== -1) {
        const beforeP = header.slice(0, openP).trim();
        const paramsRaw = header.slice(openP + 1, closeP).trim();
        const isStatic = /\bstatic\b/.test(beforeP);
        const tokens = beforeP
          .replace(/\b(public|private|protected|static|final|abstract|synchronized|default)\b/g, '')
          .replace(new RegExp(GENERIC_ARGS_RE, 'g'), '')
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const methodName = tokens[tokens.length - 1] || '';

        const paramNames: string[] = [];
        if (paramsRaw) {
          for (const rp of splitTopLevelCommas(paramsRaw)) {
            const cleaned = rp.trim().replace(/\.\.\./g, '');
            const pParts = cleaned.split(/\s+/);
            const pName = pParts[pParts.length - 1]?.replace(/\[\s*\]/g, '');
            if (pName) paramNames.push(pName);
          }
        }

        if (methodName === className && tokens.length === 1) {
          constructors.push({ params: paramNames, body: blockBody });
        } else if (methodName) {
          methods.push({
            name: methodName,
            params: paramNames,
            body: blockBody,
            isStatic,
          });
        }
      }
      continue;
    }
    i++;
  }

  const staticFieldNames = fields.filter((f) => f.isStatic).map((f) => f.name);
  const staticMethodNames = methods.filter((m) => m.isStatic).map((m) => m.name);
  const staticCtx = { className, fields: staticFieldNames, methods: staticMethodNames };

  // Generate JS class
  const extendsClause = superClass ? ` extends ${superClass}` : '';
  let js = `class ${className}${extendsClause} {\n`;

  // Static fields (rewrite references to earlier static members if any)
  for (const f of fields.filter((x) => x.isStatic)) {
    js += `  static ${f.name} = ${f.init};\n`;
  }

  // Constructor (supports overloaded constructors, this(...) chaining, record components, and super(...) calls cleanly)
  js += `  constructor(...__args) {\n`;
  if (recordFields) {
    recordFields.forEach((rf, idx) => {
      js += `    this.__rec_${rf} = __args[${idx}];\n`;
    });
  }
  if (superClass) {
    if (constructors.length > 0) {
      constructors.forEach((ctor, idx) => {
        const prefix = idx === 0 ? 'if' : 'else if';
        const cond =
          idx === 0 && constructors.length === 1
            ? 'true'
            : `__args.length === ${ctor.params.length}`;
        const sup = extractSuperCall(ctor.body);
        let superCall = 'super();';
        if (sup) {
          let rawArgs = transformJavaExpressions(sup.argsRaw.trim());
          ctor.params.forEach((p, pi) => {
            rawArgs = rawArgs.replace(new RegExp(`\\b${p}\\b`, 'g'), `__args[${pi}]`);
          });
          superCall = `super(${rawArgs});`;
        }
        js += `    ${prefix} (${cond}) {\n      ${superCall}\n    }\n`;
      });
      if (constructors.length > 1) {
        js += `    else {\n      super(...__args);\n    }\n`;
      }
    } else {
      js += `    super(...__args);\n`;
    }
  }
  for (const f of fields.filter((x) => !x.isStatic)) {
    js += `    this.${f.name} = ${f.init};\n`;
  }
  if (constructors.length > 0) {
    js += `    this.__ctorInit(...__args);\n`;
  } else if (!recordFields) {
    // Allow Spring @RequestBody / JSON hydration if object passed to constructor
    js += `    if (__args.length === 1 && __args[0] && typeof __args[0] === 'object' && !Array.isArray(__args[0])) {\n`;
    js += `      Object.assign(this, __args[0]);\n`;
    js += `    }\n`;
  }
  js += `  }\n`;

  if (constructors.length > 0) {
    js += `  __ctorInit(...__args) {\n`;
    constructors.forEach((ctor, idx) => {
      const cond =
        idx === 0 && constructors.length === 1
          ? 'true'
          : `__args.length === ${ctor.params.length}`;
      js += `    if (${cond}) {\n`;
      ctor.params.forEach((p, pi) => {
        js += `      let ${p} = __args[${pi}];\n`;
      });
      const ctorInstanceFields = [
        ...(recordFields || []),
        ...fields.filter((f) => !f.isStatic).map((f) => f.name),
      ];
      const ctorInstanceMethods = [
        ...(recordFields || []),
        ...methods.filter((m) => !m.isStatic).map((m) => m.name),
      ];
      let cBody = ctor.body;
      const sup = extractSuperCall(cBody);
      if (sup) {
        cBody = cBody.replace(sup.fullMatch, '');
      }
      // Support Java constructor chaining this(...)
      cBody = cBody.replace(/(?<!\.)\bthis\s*\(/g, 'this.__ctorInit(');
      cBody = transformJavaBlock(
        cBody,
        ctorInstanceFields,
        ctorInstanceMethods,
        ctor.params,
        staticCtx
      );
      if (recordFields) {
        for (const rf of recordFields) {
          cBody = cBody.replace(new RegExp(`\\bthis\\.${rf}\\b(?!\\s*\\()`, 'g'), `this.__rec_${rf}`);
        }
      }
      js += `      ${cBody}\n`;
      js += `    }\n`;
    });
    js += `  }\n`;
  }

  if (recordFields) {
    for (const rf of recordFields) {
      const cap = rf.charAt(0).toUpperCase() + rf.slice(1);
      js += `  ${rf}() { return this.__rec_${rf}; }\n`;
      js += `  get${cap}() { return this.__rec_${rf}; }\n`;
    }
    const toJsonEntries = recordFields.map((rf) => `${rf}: this.__rec_${rf}`).join(', ');
    const toStringExpr = recordFields.map((rf) => `"${rf}=" + this.__rec_${rf}`).join(' + ", " + ') || '""';
    js += `  toJSON() { return { ${toJsonEntries} }; }\n`;
    js += `  toString() { return "${className}[" + ${toStringExpr} + "]"; }\n`;
  }

  // Group overloaded methods by name if multiple exist
  const methodGroups = new Map<string, typeof methods>();
  for (const m of methods) {
    const key = `${m.isStatic ? 'static:' : ''}${m.name}`;
    const arr = methodGroups.get(key) || [];
    arr.push(m);
    methodGroups.set(key, arr);
  }

  const instanceFieldNames = [
    ...(recordFields || []),
    ...fields.filter((f) => !f.isStatic).map((f) => f.name),
  ];
  const instanceMethodNames = [
    ...(recordFields || []),
    ...methods.filter((m) => !m.isStatic).map((m) => m.name),
  ];

  const rewriteRecordAccess = (codeStr: string) => {
    if (!recordFields) return codeStr;
    let out = codeStr;
    for (const rf of recordFields) {
      out = out.replace(new RegExp(`\\bthis\\.${rf}\\b(?!\\s*\\()`, 'g'), `this.__rec_${rf}`);
    }
    return out;
  };

  for (const [, group] of methodGroups) {
    const first = group[0];
    const staticKw = first.isStatic ? 'static ' : '';
    if (group.length === 1) {
      const m = first;
      const transformed = rewriteRecordAccess(
        transformJavaBlock(
          m.body,
          m.isStatic ? [] : instanceFieldNames,
          m.isStatic ? [] : instanceMethodNames,
          m.params,
          staticCtx
        )
      );
      js += `  ${staticKw}${m.name}(${m.params.join(', ')}) {\n${transformed}\n  }\n`;
    } else {
      js += `  ${staticKw}${first.name}(...__args) {\n`;
      for (const m of group) {
        const transformed = rewriteRecordAccess(
          transformJavaBlock(
            m.body,
            m.isStatic ? [] : instanceFieldNames,
            m.isStatic ? [] : instanceMethodNames,
            m.params,
            staticCtx
          )
        );
        js += `    if (__args.length === ${m.params.length}) {\n`;
        m.params.forEach((p, pi) => {
          js += `      let ${p} = __args[${pi}];\n`;
        });
        js += `      ${transformed}\n`;
        js += `    }\n`;
      }
      js += `  }\n`;
    }
  }

  js += `}\n`;
  js += `globalThis.${className} = ${className};\n`;
  if (nestedJsBlocks.length > 0) {
    js = nestedJsBlocks.join('\n') + '\n' + js;
  }
  return js;
}

function rewriteTryWithResources(code: string): string {
  const tryResRe = /\btry\s*\(\s*/g;
  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tryResRe.exec(code)) !== null) {
    out += code.slice(lastIndex, match.index);
    let p = match.index + match[0].length;
    let pDepth = 1;
    while (p < code.length && pDepth > 0) {
      if (code[p] === '(') pDepth++;
      else if (code[p] === ')') pDepth--;
      p++;
    }
    const resourceDecl = code.slice(match.index + match[0].length, Math.max(match.index + match[0].length, p - 1)).trim();
    let afterP = p;
    while (afterP < code.length && /\s/.test(code[afterP])) afterP++;
    if (code[afterP] !== '{') {
      out += match[0];
      lastIndex = match.index + match[0].length;
      continue;
    }

    const eqIdx = resourceDecl.indexOf('=');
    let varName = '';
    let initExpr = '';
    if (eqIdx !== -1) {
      const leftParts = resourceDecl.slice(0, eqIdx).trim().split(/\s+/);
      varName = leftParts[leftParts.length - 1] || '__res';
      initExpr = resourceDecl.slice(eqIdx + 1).trim();
    }

    let b = afterP + 1;
    let bDepth = 1;
    while (b < code.length && bDepth > 0) {
      if (code[b] === '{') bDepth++;
      else if (code[b] === '}') bDepth--;
      b++;
    }
    const tryBody = code.slice(afterP + 1, b - 1);

    // Check if followed by catch (...) { ... } or finally { ... }
    let tailEnd = b;
    let catchFinally = '';
    const rest = code.slice(b);
    const cfMatch = rest.match(/^\s*(?:catch|finally)\b/);
    if (cfMatch) {
      let cPos = b + rest.indexOf(cfMatch[0].trim());
      while (cPos < code.length) {
        const sub = code.slice(cPos);
        const m = sub.match(/^\s*(?:catch\s*\([^)]*\)|finally)\s*\{/);
        if (!m) break;
        let d = 1;
        let idx = cPos + m[0].length;
        while (idx < code.length && d > 0) {
          if (code[idx] === '{') d++;
          else if (code[idx] === '}') d--;
          idx++;
        }
        catchFinally += ' ' + code.slice(cPos, idx).trim();
        cPos = idx;
      }
      tailEnd = cPos;
    }

    if (varName && initExpr) {
      const transformedBody = rewriteTryWithResources(tryBody);
      out += `{ let ${varName} = ${initExpr}; try {\n${transformedBody}\n}${catchFinally ? ' ' + catchFinally : ''} finally { try { if (${varName} && typeof ${varName}.close === 'function') ${varName}.close(); } catch (__closeErr) {} } }`;
    } else {
      out += code.slice(match.index, tailEnd);
    }

    lastIndex = tailEnd;
    tryResRe.lastIndex = tailEnd;
  }

  out += code.slice(lastIndex);
  return out;
}

function rewriteJavaSwitchConstructs(code: string): string {
  const swRe = /\bswitch\s*\(/g;
  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = swRe.exec(code)) !== null) {
    out += code.slice(lastIndex, match.index);
    let p = match.index + match[0].length;
    let pDepth = 1;
    while (p < code.length && pDepth > 0) {
      if (code[p] === '(') pDepth++;
      else if (code[p] === ')') pDepth--;
      p++;
    }
    const condExpr = code.slice(match.index + match[0].length, Math.max(match.index + match[0].length, p - 1)).trim();
    let afterP = p;
    while (afterP < code.length && /\s/.test(code[afterP])) afterP++;
    if (code[afterP] !== '{') {
      out += match[0];
      lastIndex = match.index + match[0].length;
      continue;
    }

    let b = afterP + 1;
    let bDepth = 1;
    while (b < code.length && bDepth > 0) {
      if (code[b] === '{') bDepth++;
      else if (code[b] === '}') bDepth--;
      b++;
    }
    const rawBody = code.slice(afterP + 1, b - 1);
    const body = rewriteJavaSwitchConstructs(rawBody);

    const beforeSwitch = out.trimEnd();
    const isExprSwitch =
      /(?:=|return|\(|,|:|\?)$/.test(beforeSwitch) || /\byield$/.test(beforeSwitch);

    const usesArrowSyntax = /(?:^|[;{}\n])\s*(?:case\s+[^:{;\n]+|default)\s*->/m.test(body);

    if (!usesArrowSyntax) {
      if (isExprSwitch) {
        const converted = body.replace(/\byield\s+/g, 'return ');
        out += `(() => { switch (${condExpr}) {${converted}} })()`;
      } else {
        out += `switch (${condExpr}) {${body}}`;
      }
      lastIndex = b;
      swRe.lastIndex = b;
      continue;
    }

    // Parse arrow switch cases: case A, B -> exprOrBlock; / default -> exprOrBlock;
    let convertedCases = '';
    let idx = 0;
    while (idx < body.length) {
      while (idx < body.length && /\s/.test(body[idx])) idx++;
      if (idx >= body.length) break;

      const remaining = body.slice(idx);
      const caseHdr = remaining.match(/^(?:(default)|case\s+((?:(?!->).)+?))\s*->\s*/s);
      if (!caseHdr) {
        convertedCases += body[idx];
        idx++;
        continue;
      }

      if (caseHdr[1]) {
        convertedCases += 'default: ';
      } else {
        const labels = splitTopLevelCommas(caseHdr[2]).map((l) => l.trim()).filter(Boolean);
        convertedCases += labels.map((l) => `case ${l}: `).join('');
      }

      idx += caseHdr[0].length;
      while (idx < body.length && /\s/.test(body[idx])) idx++;

      if (body[idx] === '{') {
        let cbDepth = 1;
        const cbStart = idx + 1;
        idx++;
        while (idx < body.length && cbDepth > 0) {
          if (body[idx] === '{') cbDepth++;
          else if (body[idx] === '}') cbDepth--;
          idx++;
        }
        let blockInner = body.slice(cbStart, idx - 1);
        if (isExprSwitch) {
          blockInner = blockInner.replace(/\byield\s+/g, 'return ');
          convertedCases += `{ ${blockInner} }\n`;
        } else {
          convertedCases += `{ ${blockInner} } break;\n`;
        }
      } else {
        let eDepth = 0;
        const eStart = idx;
        while (idx < body.length) {
          const ch = body[idx];
          if (ch === '(' || ch === '[' || ch === '{') eDepth++;
          else if (ch === ')' || ch === ']' || ch === '}') eDepth = Math.max(0, eDepth - 1);
          else if (eDepth === 0 && ch === ';') break;
          idx++;
        }
        const rhs = body.slice(eStart, idx).trim();
        if (body[idx] === ';') idx++;
        if (isExprSwitch) {
          if (/^throw\b/.test(rhs)) {
            convertedCases += `${rhs};\n`;
          } else {
            convertedCases += `return (${rhs});\n`;
          }
        } else {
          convertedCases += `${rhs}; break;\n`;
        }
      }
    }

    if (isExprSwitch) {
      out += `(() => { switch (${condExpr}) {\n${convertedCases}} })()`;
    } else {
      out += `switch (${condExpr}) {\n${convertedCases}}`;
    }
    lastIndex = b;
    swRe.lastIndex = b;
  }

  out += code.slice(lastIndex);
  return out;
}

function transformJavaBlock(
  body: string,
  instanceFields: string[] = [],
  instanceMethods: string[] = [],
  localParams: string[] = [],
  staticCtx?: { className: string; fields: string[]; methods: string[] }
): string {
  let code = rewriteTryWithResources(body);
  code = rewriteJavaSwitchConstructs(code);
  // Strip synchronized(lock) { ... } blocks cleanly in single-VM sandbox
  code = code.replace(/\bsynchronized\s*\([^)]+\)\s*\{/g, '{');

  // Integer division truncation for typed int/long declarations: int avg = total / count;
  code = code.replace(
    /(?<=^|[;{}\n])(\s*)(?:final\s+)?(?:int|long)\s+([a-zA-Z_]\w*)\s*=\s*([^;\n]+);/gm,
    (full, ws: string, vName: string, rhs: string) => {
      if (rhs.includes('/')) {
        return `${ws}let ${vName} = __truncInt(${rhs});`;
      }
      return full;
    }
  );

  // Replace System.out / Scanner / Math / Java types
  code = transformJavaExpressions(code);

  // Enhanced for-loop: for (Type item : collection) -> for (let item of collection)
  code = code.replace(
    new RegExp(
      `for\\s*\\(\\s*(?:final\\s+)?[A-Za-z_](?:[\\w.\\s,?\\[\\]]|${GENERIC_ARGS_RE})*\\s+([a-zA-Z_]\\w*)\\s*:\\s*([^)]+)\\)`,
      'g'
    ),
    'for (let $1 of $2)'
  );

  // Standard for-loop: for (int i = 0; ...) -> for (let i = 0; ...)
  code = code.replace(
    /for\s*\(\s*(?:int|long|double|float|short|byte|var)\s+([a-zA-Z_]\w*)\s*=/g,
    'for (let $1 ='
  );

  // Catch blocks: catch (Exception e) -> catch (e)
  code = code.replace(/catch\s*\(\s*[\w.|]+\s+([a-zA-Z_]\w*)\s*\)/g, 'catch ($1)');

  // Variable declarations (handles nested generics, spaced arrays `String []`, and consecutive same-line decls)
  const javaTypes = `(?:var|int|long|double|float|boolean|char|short|byte|String|Integer|Long|Double|Boolean|Object|Scanner|File|FileWriter|BufferedReader|StringBuilder|LocalDate|LocalDateTime|MultipartFile|Thread|Runnable|ExecutorService|AtomicInteger|AtomicLong|AtomicBoolean|ReentrantLock|CountDownLatch|ResponseEntity(?:\\s*${GENERIC_ARGS_RE})?|Optional(?:\\s*${GENERIC_ARGS_RE})?|List(?:\\s*${GENERIC_ARGS_RE})?|ArrayList(?:\\s*${GENERIC_ARGS_RE})?|LinkedList(?:\\s*${GENERIC_ARGS_RE})?|CopyOnWriteArrayList(?:\\s*${GENERIC_ARGS_RE})?|Queue(?:\\s*${GENERIC_ARGS_RE})?|Deque(?:\\s*${GENERIC_ARGS_RE})?|ArrayDeque(?:\\s*${GENERIC_ARGS_RE})?|PriorityQueue(?:\\s*${GENERIC_ARGS_RE})?|BlockingQueue(?:\\s*${GENERIC_ARGS_RE})?|ArrayBlockingQueue(?:\\s*${GENERIC_ARGS_RE})?|LinkedBlockingQueue(?:\\s*${GENERIC_ARGS_RE})?|Map(?:\\s*${GENERIC_ARGS_RE})?|HashMap(?:\\s*${GENERIC_ARGS_RE})?|LinkedHashMap(?:\\s*${GENERIC_ARGS_RE})?|TreeMap(?:\\s*${GENERIC_ARGS_RE})?|ConcurrentHashMap(?:\\s*${GENERIC_ARGS_RE})?|Set(?:\\s*${GENERIC_ARGS_RE})?|HashSet(?:\\s*${GENERIC_ARGS_RE})?|LinkedHashSet(?:\\s*${GENERIC_ARGS_RE})?|TreeSet(?:\\s*${GENERIC_ARGS_RE})?|CompletableFuture(?:\\s*${GENERIC_ARGS_RE})?|Future(?:\\s*${GENERIC_ARGS_RE})?|Comparator(?:\\s*${GENERIC_ARGS_RE})?|[A-Z][A-Za-z0-9_]*(?:\\s*${GENERIC_ARGS_RE})?)(?:\\s*\\[\\s*\\])*`;

  const varDeclRegex = new RegExp(
    `(?<=^|[;{}\n])(\\s*)(?:final\\s+)?${javaTypes}\\s+([a-zA-Z_]\\w*)\\s*(?:\\[\\s*\\]\\s*)?(=|;)`,
    'gm'
  );
  code = code.replace(varDeclRegex, '$1let $2 $3');

  // Array literals with type: new int[]{1, 2, 3} or new String[]{"a"}
  code = code.replace(/new\s+[\w.]+\s*\[\s*\]\s*\{([^}]*)\}/g, '[$1]');
  // new byte[n] / new int[n] / new String[n]
  code = code.replace(/new\s+byte\s*\[([^\]]+)\]/g, 'Buffer.alloc($1)');
  code = code.replace(
    /new\s+(?:int|long|double|float|short|char|boolean|String|Object|[A-Z][A-Za-z0-9_]*)\s*\[([^\]]+)\]/g,
    'new Array($1).fill(null)'
  );

  // Direct Java array initializer: int[] nums = {1, 2, 3}; -> already has let nums = {1, 2, 3}
  code = code.replace(/=\s*\{([^{};]+)\}\s*;/g, (full, inner) => {
    if (!inner.includes(':')) return `= [${inner}];`;
    return full;
  });

  // Track locals, lambda params, and catch params so fields/static members don't clobber local identifiers
  const declaredLocals = new Set<string>(localParams);
  for (const m of code.matchAll(/\blet\s+([a-zA-Z_]\w*)/g)) {
    declaredLocals.add(m[1]);
  }
  for (const m of code.matchAll(/\bcatch\s*\(\s*([a-zA-Z_]\w*)\s*\)/g)) {
    declaredLocals.add(m[1]);
  }
  for (const m of code.matchAll(/\(([^()]*)\)\s*=>/g)) {
    const rawParams = m[1].trim();
    if (rawParams) {
      for (const p of rawParams.split(',')) {
        const cleanName = p.trim();
        if (/^[a-zA-Z_]\w*$/.test(cleanName)) declaredLocals.add(cleanName);
      }
    }
  }

  for (const field of instanceFields) {
    if (declaredLocals.has(field)) continue;
    const fRegex = new RegExp(`(?<!\\.)\\b${field}\\b(?!\\s*:)`, 'g');
    code = code.replace(fRegex, `this.${field}`);
  }
  for (const method of instanceMethods) {
    const mRegex = new RegExp(`(?<!\\.|new\\s+|function\\s+)\\b${method}\\s*\\(`, 'g');
    code = code.replace(mRegex, `this.${method}(`);
  }

  // Bind unqualified static fields and static methods to ClassName.member
  if (staticCtx) {
    for (const sField of staticCtx.fields) {
      if (declaredLocals.has(sField)) continue;
      const sfRegex = new RegExp(`(?<!\\.)\\b${sField}\\b(?!\\s*:)`, 'g');
      code = code.replace(sfRegex, `${staticCtx.className}.${sField}`);
    }
    for (const sMethod of staticCtx.methods) {
      const smRegex = new RegExp(`(?<!\\.|new\\s+|function\\s+)\\b${sMethod}\\s*\\(`, 'g');
      code = code.replace(smRegex, `${staticCtx.className}.${sMethod}(`);
    }
  }

  return code;
}

function transformJavaExpressions(expr: string): string {
  let code = expr;

  // Java lambdas: (Student s) -> ..., (a, b) -> ..., () -> ..., x -> ...
  code = code.replace(/\(([^()]*)\)\s*->/g, (_m, paramsStr: string) => {
    const trimmed = paramsStr.trim();
    if (!trimmed) return '() =>';
    const stripped = splitTopLevelCommas(trimmed).map((p) => {
      const cleaned = p.trim().replace(/\[\s*\]/g, '').trim();
      const tokens = cleaned.split(/\s+/);
      return tokens[tokens.length - 1] || cleaned;
    });
    return `(${stripped.join(', ')}) =>`;
  });
  code = code.replace(/\b([a-zA-Z_]\w*)\s*->/g, '($1) =>');

  // Java instanceof (supports boxed/primitive Strings, Numbers, Booleans, Collections & classes)
  code = code.replace(
    /(\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*(?:\([^)]*\))?)*|\d+(?:\.\d+)?|__JLIT_\d+__|\([^()]+\))\s+instanceof\s+([A-Za-z_]\w*)/g,
    '__javaInstanceOf($1, "$2", typeof $2 !== "undefined" ? $2 : null)'
  );

  // Method references: Class::method
  code = code.replace(/\bString::toUpperCase\b/g, '(s) => s.toUpperCase()');
  code = code.replace(/\bString::toLowerCase\b/g, '(s) => s.toLowerCase()');
  code = code.replace(/\bSystem\.out::println\b/g, '(x) => System.out.println(x)');
  code = code.replace(
    /([A-Za-z_]\w*)::([a-zA-Z_]\w*)/g,
    '(x) => (x && typeof x.$2 === "function" ? x.$2() : $1.$2(x))'
  );

  // new String(bytes, ...) -> __javaNewString(bytes, ...)
  code = code.replace(/\bnew\s+String\s*\(/g, '__javaNewString(');

  // Generic constructors: new ArrayList<>() or new HashMap<String, List<String>>()
  code = code.replace(
    new RegExp(`new\\s+([A-Za-z_]\\w*)\\s*${GENERIC_ARGS_RE}\\s*\\(`, 'g'),
    'new $1('
  );

  // Float/Long literals: 10L -> 10, 3.14f -> 3.14
  code = code.replace(/\b(\d+)[lL]\b/g, '$1');
  code = code.replace(/\b(\d+(?:\.\d+)?)[fF]\b/g, '$1');

  // Java casts
  code = code.replace(
    new RegExp(
      `\\(\\s*(?:double|float|byte\\[\\]|String|Object|MultipartFile|List(?:${GENERIC_ARGS_RE})?|Map(?:${GENERIC_ARGS_RE})?|Set(?:${GENERIC_ARGS_RE})?|Student|Todo|Employee|Expense|User|Product|Order|Book|StoredFile|Enrollment)\\s*\\)\\s*`,
      'g'
    ),
    ''
  );
  code = code.replace(
    /\(\s*(?:int|long)\s*\)\s*([a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*(?:\([^)]*\))?)?|\([^)]+\))/g,
    'Math.trunc($1)'
  );

  // Java helpers
  code = code.replace(/\.equals\s*\(/g, '.__equals(');
  code = code.replace(/\.equalsIgnoreCase\s*\(/g, '.__equalsIgnoreCase(');
  code = code.replace(/\.isEmpty\s*\(\s*\)/g, '.__isEmpty()');
  code = code.replace(/\.isBlank\s*\(\s*\)/g, '.__isBlank()');
  code = code.replace(/\.contains\s*\(/g, '.__contains(');
  code = code.replace(/\.replace\s*\(/g, '.__javaReplace(');
  code = code.replace(/\.size\s*\(\s*\)/g, '.__size()');
  code = code.replace(/\.length\s*\(\s*\)/g, '.length');
  code = code.replace(/\.toCharArray\s*\(\s*\)/g, '.split("")');
  code = code.replace(/\.getBytes\s*\([^)]*\)/g, '.__getBytes()');

  code = code.replace(/\bString\.format\s*\(/g, '__stringFormat(');
  code = code.replace(/\bString\.valueOf\s*\(/g, 'String(');
  code = code.replace(/\bInteger\.parseInt\s*\(/g, 'parseInt(');
  code = code.replace(/\bDouble\.parseDouble\s*\(/g, 'parseFloat(');
  code = code.replace(/\bLong\.parseLong\s*\(/g, 'parseInt(');

  return code;
}

function createJavaStdLib(
  stdoutBuf: string[],
  stdinLines: string[],
  virtualFiles: Record<string, string>,
  sqlTables: Record<string, Record<string, unknown>[]>
) {
  let stdinIdx = 0;

  // Polyfill helpers inside isolated vm context ONLY (non-enumerable so JSON/Object.keys stay clean)
  const polyfillScript = `
    Object.defineProperty(Object.prototype, '__equals', {
      value: function(other) { return this === other || (other !== null && other !== undefined && JSON.stringify(this) === JSON.stringify(other)); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Number.prototype, '__equals', {
      value: function(other) { return other !== null && other !== undefined && Number(this) === Number(other); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Boolean.prototype, '__equals', {
      value: function(other) { return Boolean(this) === Boolean(other); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__equals', {
      value: function(other) { return String(this) === String(other); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__equalsIgnoreCase', {
      value: function(other) { return String(this).toLowerCase() === String(other).toLowerCase(); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__isEmpty', {
      value: function() { return this.length === 0; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__isBlank', {
      value: function() { return this.trim().length === 0; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__contains', {
      value: function(sub) { return this.includes(String(sub)); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__size', {
      value: function() { return this.length; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__getBytes', {
      value: function() { return Buffer.from(String(this), 'utf8'); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, '__javaReplace', {
      value: function(target, replacement) {
        return String(this).split(String(target)).join(String(replacement));
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, 'replaceFirst', {
      value: function(regex, replacement) {
        return String(this).replace(new RegExp(String(regex)), String(replacement));
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, 'compareTo', {
      value: function(other) {
        const a = String(this), b = String(other);
        return a < b ? -1 : a > b ? 1 : 0;
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, 'formatted', {
      value: function(...args) { return __stringFormat(String(this), args); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Error.prototype, 'getMessage', {
      value: function() { return this.message || String(this); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Boolean, 'parseBoolean', {
      value: function(s) { return String(s).toLowerCase() === 'true'; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String, 'join', {
      value: function(delim, ...items) {
        const d = String(delim ?? '');
        if (items.length === 1 && items[0] && typeof items[0][Symbol.iterator] === 'function' && typeof items[0] !== 'string') {
          return [...items[0]].map(String).join(d);
        }
        return items.map(String).join(d);
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(String.prototype, 'charAt', {
      value: function(i) { return this[i] ?? ''; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, '__size', {
      value: function() { return this.length; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, '__isEmpty', {
      value: function() { return this.length === 0; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, '__contains', {
      value: function(item) { return this.includes(item); },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'add', {
      value: function(item) { this.push(item); return true; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'addAll', {
      value: function(other) {
        if (other && typeof other[Symbol.iterator] === 'function') {
          for (const x of other) this.push(x);
          return true;
        }
        return false;
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'get', {
      value: function(idx) {
        if (idx < 0 || idx >= this.length) throw new Error('IndexOutOfBoundsException: Index ' + idx + ' out of bounds for length ' + this.length);
        return this[idx];
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'set', {
      value: function(idx, val) {
        if (idx < 0 || idx >= this.length) throw new Error('IndexOutOfBoundsException: Index ' + idx);
        const old = this[idx]; this[idx] = val; return old;
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'remove', {
      value: function(idxOrObj) {
        if (typeof idxOrObj === 'number') { return this.splice(idxOrObj, 1)[0]; }
        const i = this.indexOf(idxOrObj);
        if (i !== -1) { this.splice(i, 1); return true; }
        return false;
      },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'clear', {
      value: function() { this.length = 0; },
      enumerable: false, configurable: true, writable: true
    });
    Object.defineProperty(Array.prototype, 'stream', {
      value: function() { return new JavaStream([...this]); },
      enumerable: false, configurable: true, writable: true
    });
  `;

  function formatPrintf(fmt: string, args: unknown[]): string {
    let idx = 0;
    return fmt.replace(/%([0-9.]*)([sdfb])/g, (_, spec, type) => {
      const val = args[idx++];
      if (type === 'd') return String(Math.trunc(Number(val ?? 0)));
      if (type === 'f') {
        const decMatch = spec.match(/\.(\d+)/);
        const dec = decMatch ? Number(decMatch[1]) : 2;
        return Number(val ?? 0).toFixed(dec);
      }
      if (type === 'b') return String(Boolean(val));
      return String(val ?? '');
    });
  }

  class ArrayList extends Array<unknown> {
    constructor(initial?: unknown) {
      super();
      if (Array.isArray(initial)) {
        for (const item of initial) this.push(item);
      }
    }
    size() {
      return this.length;
    }
    __size() {
      return this.length;
    }
    isEmpty() {
      return this.length === 0;
    }
    __isEmpty() {
      return this.length === 0;
    }
    contains(item: unknown) {
      return this.includes(item);
    }
    __contains(item: unknown) {
      return this.includes(item);
    }
    add(itemOrIdx: unknown, maybeItem?: unknown) {
      if (maybeItem !== undefined && typeof itemOrIdx === 'number') {
        this.splice(itemOrIdx, 0, maybeItem);
        return true;
      }
      this.push(itemOrIdx);
      return true;
    }
    get(idx: number) {
      if (idx < 0 || idx >= this.length) {
        throw new Error(`IndexOutOfBoundsException: Index ${idx} out of bounds for length ${this.length}`);
      }
      return this[idx];
    }
    set(idx: number, val: unknown) {
      const old = this[idx];
      this[idx] = val;
      return old;
    }
    remove(idxOrObj: unknown) {
      if (typeof idxOrObj === 'number') {
        return this.splice(idxOrObj, 1)[0];
      }
      const idx = this.indexOf(idxOrObj);
      if (idx !== -1) {
        this.splice(idx, 1);
        return true;
      }
      return false;
    }
    addAll(other: Iterable<unknown>) {
      if (other && typeof other[Symbol.iterator] === 'function') {
        for (const item of other) this.push(item);
        return true;
      }
      return false;
    }
    subList(from: number, to: number) {
      return new ArrayList(this.slice(from, to));
    }
    removeIf(pred: (item: unknown) => boolean) {
      const before = this.length;
      for (let i = this.length - 1; i >= 0; i--) {
        if (pred(this[i])) this.splice(i, 1);
      }
      return this.length !== before;
    }
    sort(cmp?: (a: unknown, b: unknown) => number) {
      const fn =
        cmp ??
        ((a: unknown, b: unknown) => {
          if (a && typeof (a as { compareTo?: (o: unknown) => number }).compareTo === 'function') {
            return (a as { compareTo: (o: unknown) => number }).compareTo(b);
          }
          if (typeof a === 'number' && typeof b === 'number') return a - b;
          return String(a).localeCompare(String(b));
        });
      return super.sort(fn);
    }
    clear() {
      this.length = 0;
    }
    stream() {
      return new JavaStream([...this]);
    }
    toString() {
      return `[${this.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(', ')}]`;
    }
  }

  class LinkedList extends ArrayList {
    addFirst(v: unknown) {
      this.unshift(v);
    }
    addLast(v: unknown) {
      this.push(v);
    }
    removeFirst() {
      if (this.length === 0) throw new Error('NoSuchElementException: LinkedList is empty');
      return this.shift();
    }
    removeLast() {
      if (this.length === 0) throw new Error('NoSuchElementException: LinkedList is empty');
      return this.pop();
    }
    getFirst() {
      if (this.length === 0) throw new Error('NoSuchElementException: LinkedList is empty');
      return this[0];
    }
    getLast() {
      if (this.length === 0) throw new Error('NoSuchElementException: LinkedList is empty');
      return this[this.length - 1];
    }
    offer(v: unknown) {
      this.push(v);
      return true;
    }
    poll() {
      return this.length === 0 ? null : this.shift();
    }
    peek() {
      return this.length === 0 ? null : this[0];
    }
    pushItem(v: unknown) {
      this.unshift(v);
    }
  }

  class ArrayDeque {
    private items: unknown[] = [];
    constructor(initial?: unknown) {
      if (initial && typeof (initial as Iterable<unknown>)[Symbol.iterator] === 'function') {
        for (const x of initial as Iterable<unknown>) this.items.push(x);
      }
    }
    offer(v: unknown) {
      this.items.push(v);
      return true;
    }
    offerLast(v: unknown) {
      this.items.push(v);
      return true;
    }
    offerFirst(v: unknown) {
      this.items.unshift(v);
      return true;
    }
    add(v: unknown) {
      this.items.push(v);
      return true;
    }
    addLast(v: unknown) {
      this.items.push(v);
    }
    addFirst(v: unknown) {
      this.items.unshift(v);
    }
    poll() {
      return this.items.length === 0 ? null : this.items.shift();
    }
    pollFirst() {
      return this.items.length === 0 ? null : this.items.shift();
    }
    pollLast() {
      return this.items.length === 0 ? null : this.items.pop();
    }
    peek() {
      return this.items.length === 0 ? null : this.items[0];
    }
    peekFirst() {
      return this.items.length === 0 ? null : this.items[0];
    }
    peekLast() {
      return this.items.length === 0 ? null : this.items[this.items.length - 1];
    }
    push(v: unknown) {
      this.items.unshift(v);
    }
    pop() {
      if (this.items.length === 0) throw new Error('NoSuchElementException: Deque is empty');
      return this.items.shift();
    }
    remove() {
      if (this.items.length === 0) throw new Error('NoSuchElementException: Deque is empty');
      return this.items.shift();
    }
    size() {
      return this.items.length;
    }
    __size() {
      return this.items.length;
    }
    isEmpty() {
      return this.items.length === 0;
    }
    __isEmpty() {
      return this.items.length === 0;
    }
    contains(v: unknown) {
      return this.items.includes(v);
    }
    __contains(v: unknown) {
      return this.items.includes(v);
    }
    clear() {
      this.items.length = 0;
    }
    stream() {
      return new JavaStream([...this.items]);
    }
    [Symbol.iterator]() {
      return this.items[Symbol.iterator]();
    }
    toString() {
      return `[${this.items.map(String).join(', ')}]`;
    }
    toJSON() {
      return [...this.items];
    }
  }

  class PriorityQueue {
    private items: unknown[] = [];
    private cmp: (a: unknown, b: unknown) => number;
    constructor(cmpOrCap?: unknown) {
      if (typeof cmpOrCap === 'function') {
        this.cmp = cmpOrCap as (a: unknown, b: unknown) => number;
      } else {
        this.cmp = (a: unknown, b: unknown) => {
          if (a && typeof (a as { compareTo?: (o: unknown) => number }).compareTo === 'function') {
            return (a as { compareTo: (o: unknown) => number }).compareTo(b);
          }
          if (typeof a === 'number' && typeof b === 'number') return a - b;
          return String(a).localeCompare(String(b));
        };
      }
    }
    offer(v: unknown) {
      this.items.push(v);
      this.items.sort(this.cmp);
      return true;
    }
    add(v: unknown) {
      return this.offer(v);
    }
    poll() {
      return this.items.length === 0 ? null : this.items.shift();
    }
    peek() {
      return this.items.length === 0 ? null : this.items[0];
    }
    size() {
      return this.items.length;
    }
    __size() {
      return this.items.length;
    }
    isEmpty() {
      return this.items.length === 0;
    }
    __isEmpty() {
      return this.items.length === 0;
    }
    contains(v: unknown) {
      return this.items.includes(v);
    }
    __contains(v: unknown) {
      return this.items.includes(v);
    }
    clear() {
      this.items.length = 0;
    }
    stream() {
      return new JavaStream([...this.items]);
    }
    [Symbol.iterator]() {
      return this.items[Symbol.iterator]();
    }
    toString() {
      return `[${this.items.map(String).join(', ')}]`;
    }
    toJSON() {
      return [...this.items];
    }
  }

  class HashMap {
    protected store = new Map<string, unknown>();
    put(k: unknown, v: unknown) {
      const key = String(k);
      const prev = this.store.get(key) ?? null;
      this.store.set(key, v);
      return prev;
    }
    putIfAbsent(k: unknown, v: unknown) {
      const key = String(k);
      if (this.store.has(key)) return this.store.get(key);
      this.store.set(key, v);
      return null;
    }
    computeIfAbsent(k: unknown, fn: (key: string) => unknown) {
      const key = String(k);
      if (this.store.has(key)) return this.store.get(key);
      const val = fn(key);
      this.store.set(key, val);
      return val;
    }
    __javaReplace(k: unknown, v: unknown) {
      const key = String(k);
      if (!this.store.has(key)) return null;
      const prev = this.store.get(key);
      this.store.set(key, v);
      return prev;
    }
    forEach(fn: (k: string, v: unknown) => void) {
      for (const [k, v] of this.store.entries()) fn(k, v);
    }
    get(k: unknown) {
      const key = String(k);
      return this.store.has(key) ? this.store.get(key) : null;
    }
    getOrDefault(k: unknown, def: unknown) {
      const key = String(k);
      return this.store.has(key) ? this.store.get(key) : def;
    }
    containsKey(k: unknown) {
      return this.store.has(String(k));
    }
    containsValue(v: unknown) {
      for (const val of this.store.values()) {
        if (val === v) return true;
      }
      return false;
    }
    remove(k: unknown) {
      const key = String(k);
      const prev = this.store.get(key) ?? null;
      this.store.delete(key);
      return prev;
    }
    keySet() {
      return new ArrayList([...this.store.keys()]);
    }
    values() {
      return new ArrayList([...this.store.values()]);
    }
    entrySet() {
      return new ArrayList(
        [...this.store.entries()].map(([k, v]) => ({
          getKey: () => k,
          getValue: () => v,
        }))
      );
    }
    __size() {
      return this.store.size;
    }
    size() {
      return this.store.size;
    }
    __isEmpty() {
      return this.store.size === 0;
    }
    isEmpty() {
      return this.store.size === 0;
    }
    merge(k: unknown, v: unknown, fn: (oldVal: unknown, newVal: unknown) => unknown) {
      const key = String(k);
      if (!this.store.has(key)) {
        this.store.set(key, v);
        return v;
      }
      const next = fn(this.store.get(key), v);
      this.store.set(key, next);
      return next;
    }
    clear() {
      this.store.clear();
    }
    protected entriesOrdered(): [string, unknown][] {
      return [...this.store.entries()];
    }
    toString() {
      return `{${this.entriesOrdered().map(([k, v]) => `${k}=${v}`).join(', ')}}`;
    }
    toJSON() {
      const obj: Record<string, unknown> = {};
      for (const [k, v] of this.entriesOrdered()) obj[k] = v;
      return obj;
    }
  }

  class LinkedHashMap extends HashMap {}
  class ConcurrentHashMap extends HashMap {}

  class TreeMap extends HashMap {
    private sortKeys(keys: string[]): string[] {
      const allNums = keys.length > 0 && keys.every((k) => !Number.isNaN(Number(k)));
      return [...keys].sort((a, b) => (allNums ? Number(a) - Number(b) : a < b ? -1 : a > b ? 1 : 0));
    }
    protected override entriesOrdered(): [string, unknown][] {
      const keys = this.sortKeys([...this.store.keys()]);
      return keys.map((k) => [k, this.store.get(k)]);
    }
    override keySet() {
      return new ArrayList(this.entriesOrdered().map(([k]) => k));
    }
    override values() {
      return new ArrayList(this.entriesOrdered().map(([, v]) => v));
    }
    override entrySet() {
      return new ArrayList(
        this.entriesOrdered().map(([k, v]) => ({
          getKey: () => k,
          getValue: () => v,
        }))
      );
    }
    override forEach(fn: (k: string, v: unknown) => void) {
      for (const [k, v] of this.entriesOrdered()) fn(k, v);
    }
    firstKey() {
      const entries = this.entriesOrdered();
      if (entries.length === 0) throw new Error('NoSuchElementException: TreeMap is empty');
      return entries[0][0];
    }
    lastKey() {
      const entries = this.entriesOrdered();
      if (entries.length === 0) throw new Error('NoSuchElementException: TreeMap is empty');
      return entries[entries.length - 1][0];
    }
  }

  class HashSet {
    protected store = new Set<unknown>();
    add(v: unknown) {
      const had = this.store.has(v);
      this.store.add(v);
      return !had;
    }
    addAll(other: Iterable<unknown>) {
      let changed = false;
      if (other && typeof other[Symbol.iterator] === 'function') {
        for (const item of other) {
          if (this.add(item)) changed = true;
        }
      }
      return changed;
    }
    remove(v: unknown) {
      return this.store.delete(v);
    }
    __contains(v: unknown) {
      return this.store.has(v);
    }
    contains(v: unknown) {
      return this.store.has(v);
    }
    __size() {
      return this.store.size;
    }
    size() {
      return this.store.size;
    }
    __isEmpty() {
      return this.store.size === 0;
    }
    isEmpty() {
      return this.store.size === 0;
    }
    clear() {
      this.store.clear();
    }
    protected orderedValues(): unknown[] {
      return [...this.store.values()];
    }
    stream() {
      return new JavaStream(this.orderedValues());
    }
    [Symbol.iterator]() {
      return this.orderedValues()[Symbol.iterator]();
    }
    toString() {
      return `[${this.orderedValues().map(String).join(', ')}]`;
    }
    toJSON() {
      return this.orderedValues();
    }
  }

  class LinkedHashSet extends HashSet {}

  class TreeSet extends HashSet {
    protected override orderedValues(): unknown[] {
      return [...this.store.values()].sort((a, b) =>
        typeof a === 'number' && typeof b === 'number' ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
      );
    }
    first() {
      const vals = this.orderedValues();
      if (vals.length === 0) throw new Error('NoSuchElementException: TreeSet is empty');
      return vals[0];
    }
    last() {
      const vals = this.orderedValues();
      if (vals.length === 0) throw new Error('NoSuchElementException: TreeSet is empty');
      return vals[vals.length - 1];
    }
  }

  let currentThreadName = 'main';
  let nextThreadCounter = 1;

  class JavaThread {
    private target: (() => void) | null = null;
    private threadName: string;
    private alive = false;
    constructor(targetOrName?: unknown, maybeName?: string) {
      if (typeof targetOrName === 'function') {
        this.target = targetOrName as () => void;
        this.threadName = maybeName ? String(maybeName) : `Thread-${nextThreadCounter++}`;
      } else if (targetOrName && typeof (targetOrName as { run?: () => void }).run === 'function') {
        const obj = targetOrName as { run: () => void };
        this.target = () => obj.run();
        this.threadName = maybeName ? String(maybeName) : `Thread-${nextThreadCounter++}`;
      } else if (typeof targetOrName === 'string') {
        this.threadName = targetOrName;
      } else {
        this.threadName = `Thread-${nextThreadCounter++}`;
      }
    }
    run() {
      if (this.target) this.target();
    }
    start() {
      const prev = currentThreadName;
      currentThreadName = this.threadName;
      this.alive = true;
      try {
        this.run();
      } finally {
        this.alive = false;
        currentThreadName = prev;
      }
    }
    join() {
      this.alive = false;
    }
    getName() {
      return this.threadName;
    }
    setName(name: string) {
      this.threadName = String(name);
    }
    isAlive() {
      return this.alive;
    }
    static sleep(_ms: number) {}
    static currentThread() {
      return {
        getName: () => currentThreadName,
      };
    }
  }

  class AtomicInteger {
    private val: number;
    constructor(initial = 0) {
      this.val = Math.trunc(Number(initial));
    }
    get() {
      return this.val;
    }
    set(v: number) {
      this.val = Math.trunc(Number(v));
    }
    getAndSet(v: number) {
      const prev = this.val;
      this.val = Math.trunc(Number(v));
      return prev;
    }
    incrementAndGet() {
      this.val += 1;
      return this.val;
    }
    getAndIncrement() {
      const prev = this.val;
      this.val += 1;
      return prev;
    }
    decrementAndGet() {
      this.val -= 1;
      return this.val;
    }
    getAndDecrement() {
      const prev = this.val;
      this.val -= 1;
      return prev;
    }
    addAndGet(delta: number) {
      this.val += Math.trunc(Number(delta));
      return this.val;
    }
    getAndAdd(delta: number) {
      const prev = this.val;
      this.val += Math.trunc(Number(delta));
      return prev;
    }
    compareAndSet(expect: number, update: number) {
      if (this.val === Math.trunc(Number(expect))) {
        this.val = Math.trunc(Number(update));
        return true;
      }
      return false;
    }
    toString() {
      return String(this.val);
    }
    valueOf() {
      return this.val;
    }
  }

  class AtomicLong extends AtomicInteger {}

  class AtomicBoolean {
    private val: boolean;
    constructor(initial = false) {
      this.val = Boolean(initial);
    }
    get() {
      return this.val;
    }
    set(v: boolean) {
      this.val = Boolean(v);
    }
    compareAndSet(expect: boolean, update: boolean) {
      if (this.val === Boolean(expect)) {
        this.val = Boolean(update);
        return true;
      }
      return false;
    }
    toString() {
      return String(this.val);
    }
  }

  class ReentrantLock {
    private locked = false;
    lock() {
      this.locked = true;
    }
    unlock() {
      this.locked = false;
    }
    tryLock() {
      if (this.locked) return false;
      this.locked = true;
      return true;
    }
    isLocked() {
      return this.locked;
    }
  }

  class CountDownLatch {
    private count: number;
    constructor(count: number) {
      this.count = Math.max(0, Math.trunc(Number(count)));
    }
    countDown() {
      if (this.count > 0) this.count -= 1;
    }
    await() {}
    getCount() {
      return this.count;
    }
  }

  class ArrayBlockingQueue extends ArrayDeque {
    private capacity: number;
    constructor(capacity = 16) {
      super();
      this.capacity = Math.max(1, Math.trunc(Number(capacity)));
    }
    put(v: unknown) {
      this.offer(v);
    }
    take() {
      return this.poll();
    }
    remainingCapacity() {
      return Math.max(0, this.capacity - this.size());
    }
  }

  class JavaCompletableFuture {
    private value: unknown;
    constructor(value: unknown) {
      this.value = value;
    }
    static completedFuture(val: unknown) {
      return new JavaCompletableFuture(val);
    }
    static supplyAsync(supplier: () => unknown, _executor?: unknown) {
      const prev = currentThreadName;
      currentThreadName = 'ForkJoinPool-worker-1';
      try {
        return new JavaCompletableFuture(supplier());
      } finally {
        currentThreadName = prev;
      }
    }
    static runAsync(runnable: () => void, _executor?: unknown) {
      const prev = currentThreadName;
      currentThreadName = 'ForkJoinPool-worker-1';
      try {
        runnable();
        return new JavaCompletableFuture(null);
      } finally {
        currentThreadName = prev;
      }
    }
    static allOf(..._futures: unknown[]) {
      return new JavaCompletableFuture(null);
    }
    thenApply(fn: (v: unknown) => unknown) {
      return new JavaCompletableFuture(fn(this.value));
    }
    thenAccept(fn: (v: unknown) => void) {
      fn(this.value);
      return new JavaCompletableFuture(null);
    }
    thenRun(fn: () => void) {
      fn();
      return new JavaCompletableFuture(null);
    }
    exceptionally(_fn: (err: unknown) => unknown) {
      return this;
    }
    join() {
      return this.value;
    }
    get() {
      return this.value;
    }
    isDone() {
      return true;
    }
  }

  function createExecutorService(poolSize = 2) {
    let shutdownFlag = false;
    let taskNum = 0;
    const runWithPoolThread = (fn: () => unknown) => {
      if (shutdownFlag) throw new Error('RejectedExecutionException: Executor has been shut down');
      taskNum++;
      const prev = currentThreadName;
      currentThreadName = `pool-1-thread-${((taskNum - 1) % Math.max(1, poolSize)) + 1}`;
      try {
        return fn();
      } finally {
        currentThreadName = prev;
      }
    };
    return {
      execute: (task: (() => void) | { run: () => void }) => {
        const fn = typeof task === 'function' ? task : () => task.run();
        runWithPoolThread(fn);
      },
      submit: (task: (() => unknown) | { run?: () => void; call?: () => unknown }) => {
        const fn =
          typeof task === 'function'
            ? task
            : typeof task.call === 'function'
            ? () => task.call!()
            : () => task.run?.();
        const res = runWithPoolThread(fn);
        return {
          get: () => res,
          isDone: () => true,
          cancel: () => false,
        };
      },
      shutdown: () => {
        shutdownFlag = true;
      },
      shutdownNow: () => {
        shutdownFlag = true;
        return new ArrayList();
      },
      isShutdown: () => shutdownFlag,
      isTerminated: () => shutdownFlag,
      awaitTermination: () => true,
    };
  }

  function wrapComparator(cmp: (a: unknown, b: unknown) => number) {
    const fn = cmp as ((a: unknown, b: unknown) => number) & {
      reversed: () => unknown;
      thenComparing: (other: unknown) => unknown;
    };
    fn.reversed = () => wrapComparator((a, b) => -cmp(a, b));
    fn.thenComparing = (other: unknown) => {
      const second =
        typeof other === 'function' && other.length === 1
          ? (a: unknown, b: unknown) => {
              const va = (other as (x: unknown) => unknown)(a);
              const vb = (other as (x: unknown) => unknown)(b);
              return typeof va === 'number' && typeof vb === 'number'
                ? va - vb
                : String(va).localeCompare(String(vb));
            }
          : (other as (a: unknown, b: unknown) => number);
      return wrapComparator((a, b) => {
        const primary = cmp(a, b);
        return primary !== 0 ? primary : second(a, b);
      });
    };
    return fn;
  }

  class JavaOptional {
    private value: unknown;
    constructor(value: unknown) {
      this.value = value;
    }
    static of(val: unknown) {
      if (val === null || val === undefined) {
        throw new Error('NullPointerException: Optional.of() value cannot be null');
      }
      return new JavaOptional(val);
    }
    static ofNullable(val: unknown) {
      return new JavaOptional(val ?? null);
    }
    static empty() {
      return new JavaOptional(null);
    }
    isPresent() {
      return this.value !== null && this.value !== undefined;
    }
    __isEmpty() {
      return !this.isPresent();
    }
    isEmpty() {
      return !this.isPresent();
    }
    get() {
      if (!this.isPresent()) throw new Error('NoSuchElementException: No value present');
      return this.value;
    }
    orElse(fallback: unknown) {
      return this.isPresent() ? this.value : fallback;
    }
    orElseThrow(supplier?: () => Error) {
      if (this.isPresent()) return this.value;
      throw supplier ? supplier() : new Error('NoSuchElementException: Resource not found');
    }
    map(fn: (v: unknown) => unknown) {
      return this.isPresent() ? JavaOptional.ofNullable(fn(this.value)) : JavaOptional.empty();
    }
    filter(pred: (v: unknown) => boolean) {
      return this.isPresent() && pred(this.value) ? this : JavaOptional.empty();
    }
    flatMap(fn: (v: unknown) => JavaOptional) {
      return this.isPresent() ? fn(this.value) : JavaOptional.empty();
    }
    ifPresent(fn: (v: unknown) => void) {
      if (this.isPresent()) fn(this.value);
    }
    ifPresentOrElse(fn: (v: unknown) => void, emptyAction: () => void) {
      if (this.isPresent()) fn(this.value);
      else emptyAction();
    }
    orElseGet(supplier: () => unknown) {
      return this.isPresent() ? this.value : supplier();
    }
  }

  class JavaStream {
    private items: unknown[];
    constructor(items: unknown[]) {
      this.items = items;
    }
    filter(pred: (x: unknown) => boolean) {
      return new JavaStream(this.items.filter(pred));
    }
    map(fn: (x: unknown) => unknown) {
      return new JavaStream(this.items.map(fn));
    }
    mapToDouble(fn: (x: unknown) => number) {
      const nums = this.items.map((x) => Number(fn(x)));
      return {
        sum: () => nums.reduce((a, b) => a + b, 0),
        average: () => JavaOptional.ofNullable(nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null),
      };
    }
    mapToInt(fn: (x: unknown) => number) {
      const nums = this.items.map((x) => Math.trunc(Number(fn(x))));
      return {
        sum: () => nums.reduce((a, b) => a + b, 0),
      };
    }
    sorted(cmp?: (a: unknown, b: unknown) => number) {
      const copy = [...this.items];
      if (cmp) copy.sort(cmp);
      else copy.sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0));
      return new JavaStream(copy);
    }
    limit(n: number) {
      return new JavaStream(this.items.slice(0, n));
    }
    skip(n: number) {
      return new JavaStream(this.items.slice(n));
    }
    distinct() {
      return new JavaStream([...new Set(this.items)]);
    }
    count() {
      return this.items.length;
    }
    findFirst() {
      return JavaOptional.ofNullable(this.items[0] ?? null);
    }
    anyMatch(pred: (x: unknown) => boolean) {
      return this.items.some(pred);
    }
    forEach(fn: (x: unknown) => void) {
      this.items.forEach(fn);
    }
    collect(collector?: { type: string; delim?: string; classifier?: (x: unknown) => unknown; downstream?: { type: string } }) {
      if (collector?.type === 'joining') {
        return this.items.map(String).join(collector.delim ?? '');
      }
      if (collector?.type === 'set') {
        const s = new HashSet();
        this.items.forEach((x) => s.add(x));
        return s;
      }
      if (collector?.type === 'groupingBy' && collector.classifier) {
        const groups = new Map<unknown, unknown[]>();
        for (const item of this.items) {
          const k = collector.classifier(item);
          const arr = groups.get(k) || [];
          arr.push(item);
          groups.set(k, arr);
        }
        const map = new HashMap();
        for (const [k, arr] of groups.entries()) {
          if (collector.downstream?.type === 'counting') {
            map.put(k, arr.length);
          } else {
            map.put(k, new ArrayList(arr));
          }
        }
        return map;
      }
      return new ArrayList(this.items);
    }
    toList() {
      return new ArrayList(this.items);
    }
  }

  class JavaMultipartFile {
    private fieldName: string;
    private originalFilename: string;
    private mimeType: string;
    private dataBuffer: Buffer;
    constructor(
      fieldName: string,
      originalFilename: string,
      mimeType: string,
      dataBuffer: Buffer
    ) {
      this.fieldName = fieldName;
      this.originalFilename = originalFilename;
      this.mimeType = mimeType;
      this.dataBuffer = dataBuffer;
    }
    getName() {
      return this.fieldName;
    }
    getOriginalFilename() {
      return this.originalFilename;
    }
    getContentType() {
      return this.mimeType || 'application/octet-stream';
    }
    getSize() {
      return this.dataBuffer.length;
    }
    __size() {
      return this.dataBuffer.length;
    }
    isEmpty() {
      return this.dataBuffer.length === 0;
    }
    __isEmpty() {
      return this.dataBuffer.length === 0;
    }
    getBytes() {
      return Buffer.from(this.dataBuffer);
    }
    __getBytes() {
      return Buffer.from(this.dataBuffer);
    }
    getInputStream() {
      return {
        readAllBytes: () => Buffer.from(this.dataBuffer),
      };
    }
    transferTo(destPath: string) {
      virtualFiles[String(destPath)] = this.dataBuffer.toString('base64');
    }
  }

  class JavaResponseEntity {
    public statusCode: number;
    public bodyValue: unknown;
    public headers: Record<string, string>;
    constructor(arg0?: unknown, arg1?: unknown, arg2?: unknown) {
      const isHttpStatus = (x: unknown): x is { value: number } =>
        Boolean(
          x &&
            typeof x === 'object' &&
            typeof (x as { value?: unknown }).value === 'number' &&
            Object.keys(x as object).length === 1
        );
      this.headers = {};
      if (arg1 === undefined && arg2 === undefined) {
        if (isHttpStatus(arg0)) {
          this.statusCode = arg0.value;
          this.bodyValue = null;
        } else {
          this.statusCode = 200;
          this.bodyValue = arg0 ?? null;
        }
      } else if (arg2 === undefined) {
        if (isHttpStatus(arg1)) {
          // Spring signature: new ResponseEntity<>(body, HttpStatus.CREATED)
          this.bodyValue = arg0 ?? null;
          this.statusCode = arg1.value;
        } else if (typeof arg0 === 'number') {
          this.statusCode = arg0;
          this.bodyValue = arg1 ?? null;
        } else if (isHttpStatus(arg0)) {
          this.statusCode = arg0.value;
          this.bodyValue = arg1 ?? null;
        } else {
          this.statusCode = 200;
          this.bodyValue = arg0 ?? null;
        }
      } else {
        this.statusCode = typeof arg0 === 'number' ? arg0 : isHttpStatus(arg2) ? arg2.value : 200;
        this.bodyValue = typeof arg0 === 'number' ? arg1 : arg0;
        if (typeof arg2 === 'object' && arg2 && !isHttpStatus(arg2)) {
          this.headers = { ...(arg2 as Record<string, string>) };
        }
      }
    }
    header(name: string, value: string) {
      this.headers[String(name)] = String(value);
      return this;
    }
    contentType(ct: unknown) {
      this.headers['Content-Type'] = String(ct || 'application/octet-stream');
      return this;
    }
    body(b: unknown) {
      this.bodyValue = b;
      return this;
    }
    build() {
      return this;
    }
    static ok(body?: unknown) {
      return new JavaResponseEntity(200, body ?? null);
    }
    static status(codeOrHttp: number | { value: number }) {
      const code = typeof codeOrHttp === 'number' ? codeOrHttp : codeOrHttp.value;
      return new JavaResponseEntity(code, null);
    }
    static created(_uri?: unknown) {
      return new JavaResponseEntity(201, null);
    }
    static notFound() {
      return new JavaResponseEntity(404, null);
    }
    static badRequest() {
      return new JavaResponseEntity(400, null);
    }
    static noContent() {
      return new JavaResponseEntity(204, null);
    }
  }

  class Scanner {
    constructor(_source?: unknown) {}
    nextLine() {
      return stdinLines[stdinIdx++] ?? '';
    }
    nextInt() {
      const v = parseInt(stdinLines[stdinIdx++] ?? '0', 10);
      return Number.isNaN(v) ? 0 : v;
    }
    nextDouble() {
      const v = parseFloat(stdinLines[stdinIdx++] ?? '0');
      return Number.isNaN(v) ? 0 : v;
    }
    next() {
      return (stdinLines[stdinIdx++] ?? '').trim().split(/\s+/)[0] ?? '';
    }
    hasNextLine() {
      return stdinIdx < stdinLines.length;
    }
    close() {}
  }

  class StringBuilder {
    private buf = '';
    constructor(init?: string) {
      if (init) this.buf = String(init);
    }
    append(val: unknown) {
      this.buf += String(val);
      return this;
    }
    replace(start: number, end: number, str: string) {
      this.buf = this.buf.slice(0, start) + String(str) + this.buf.slice(end);
      return this;
    }
    __javaReplace(start: number, end: number, str: string) {
      return this.replace(start, end, str);
    }
    reverse() {
      this.buf = this.buf.split('').reverse().join('');
      return this;
    }
    toString() {
      return this.buf;
    }
    get length() {
      return this.buf.length;
    }
  }

  // Spring Data JPA dynamic Repository Factory
  function createJpaRepository(entityName: string, tableName: string) {
    if (!sqlTables[tableName]) sqlTables[tableName] = [];
    const rows = sqlTables[tableName];
    let nextId = rows.reduce((max, r) => Math.max(max, Number(r.id || 0)), 0) + 1;

    const repo: Record<string, unknown> = {
      findAll: () => new ArrayList([...rows]),
      findById: (id: unknown) => {
        const found = rows.find((r) => String(r.id) === String(id)) ?? null;
        return JavaOptional.ofNullable(found);
      },
      save: (entity: Record<string, unknown>) => {
        if (!entity || typeof entity !== 'object') return entity;
        if (entity.id === undefined || entity.id === null || Number(entity.id) === 0) {
          entity.id = nextId++;
          rows.push(entity);
        } else {
          const idx = rows.findIndex((r) => String(r.id) === String(entity.id));
          if (idx !== -1) rows[idx] = entity;
          else rows.push(entity);
        }
        return entity;
      },
      deleteById: (id: unknown) => {
        const idx = rows.findIndex((r) => String(r.id) === String(id));
        if (idx !== -1) rows.splice(idx, 1);
      },
      existsById: (id: unknown) => rows.some((r) => String(r.id) === String(id)),
      count: () => rows.length,
    };

    return new Proxy(repo, {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        // Support dynamic Spring Data derived queries like findByEmail, findByDepartment, findByNameContainingIgnoreCase
        if (prop.startsWith('findBy')) {
          return (arg: unknown) => {
            const rest = prop.slice(6);
            if (rest.endsWith('ContainingIgnoreCase')) {
              const field = rest.replace('ContainingIgnoreCase', '').toLowerCase();
              const q = String(arg ?? '').toLowerCase();
              return new ArrayList(
                rows.filter((r) => {
                  const key = Object.keys(r).find((k) => k.toLowerCase() === field);
                  return key ? String(r[key] ?? '').toLowerCase().includes(q) : false;
                })
              );
            }
            const field = rest.toLowerCase();
            const matches = rows.filter((r) => {
              const key = Object.keys(r).find((k) => k.toLowerCase() === field);
              return key ? String(r[key]) === String(arg) : false;
            });
            if (entityName === 'User' && field === 'email') {
              return JavaOptional.ofNullable(matches[0] ?? null);
            }
            return new ArrayList(matches);
          };
        }
        return undefined;
      },
    });
  }

  const sandbox = {
    polyfillScript,
    System: {
      out: {
        println: (...args: unknown[]) => {
          const line = args
            .map((a) => {
              if (a === null || a === undefined) return 'null';
              if (Array.isArray(a)) return `[${a.join(', ')}]`;
              if (typeof a === 'object' && typeof (a as { toString?: () => string }).toString === 'function') {
                const str = (a as { toString: () => string }).toString();
                if (str !== '[object Object]') return str;
                return JSON.stringify(a);
              }
              return String(a);
            })
            .join(' ');
          stdoutBuf.push(line);
        },
        print: (arg: unknown) => {
          const val = String(arg ?? '');
          if (stdoutBuf.length === 0) stdoutBuf.push(val);
          else stdoutBuf[stdoutBuf.length - 1] += val;
        },
        printf: (fmt: string, ...args: unknown[]) => {
          const formatted = formatPrintf(fmt, args);
          const parts = formatted.split('\n');
          if (stdoutBuf.length === 0) stdoutBuf.push(parts[0]);
          else stdoutBuf[stdoutBuf.length - 1] += parts[0];
          for (let i = 1; i < parts.length; i++) stdoutBuf.push(parts[i]);
        },
      },
      err: {
        println: (arg: unknown) => stdoutBuf.push(`[ERR] ${String(arg ?? '')}`),
      },
      in: {},
      currentTimeMillis: () => Date.now(),
    },
    __stringFormat: formatPrintf,
    ArrayList,
    LinkedList,
    CopyOnWriteArrayList: ArrayList,
    ArrayDeque,
    PriorityQueue,
    ArrayBlockingQueue,
    LinkedBlockingQueue: ArrayBlockingQueue,
    List: {
      of: (...args: unknown[]) => new ArrayList(args),
    },
    Arrays: {
      asList: (...args: unknown[]) => new ArrayList(args),
      toString: (arr: unknown[]) => `[${(arr || []).join(', ')}]`,
      sort: (arr: unknown[]) => (arr || []).sort((a, b) => Number(a) - Number(b)),
      stream: (arr: unknown[]) => new JavaStream([...(arr || [])]),
    },
    IntStream: {
      range: (start: number, end: number) => {
        const items: number[] = [];
        for (let x = start; x < end; x++) items.push(x);
        return new JavaStream(items);
      },
      rangeClosed: (start: number, end: number) => {
        const items: number[] = [];
        for (let x = start; x <= end; x++) items.push(x);
        return new JavaStream(items);
      },
    },
    Comparator: {
      comparing: (fn: (x: unknown) => unknown) =>
        wrapComparator((a, b) => {
          const va = fn(a);
          const vb = fn(b);
          if (typeof va === 'number' && typeof vb === 'number') return va - vb;
          return String(va).localeCompare(String(vb));
        }),
      comparingInt: (fn: (x: unknown) => number) =>
        wrapComparator((a, b) => Math.trunc(Number(fn(a))) - Math.trunc(Number(fn(b)))),
      comparingLong: (fn: (x: unknown) => number) =>
        wrapComparator((a, b) => Math.trunc(Number(fn(a))) - Math.trunc(Number(fn(b)))),
      comparingDouble: (fn: (x: unknown) => number) =>
        wrapComparator((a, b) => Number(fn(a)) - Number(fn(b))),
      naturalOrder: () =>
        wrapComparator((a, b) =>
          typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
        ),
      reverseOrder: () =>
        wrapComparator((a, b) =>
          typeof a === 'number' && typeof b === 'number' ? b - a : String(b).localeCompare(String(a))
        ),
    },
    Collections: {
      sort: (list: unknown[], cmp?: (a: unknown, b: unknown) => number) =>
        list.sort(
          cmp ??
            ((a, b) => {
              if (a && typeof (a as { compareTo?: (o: unknown) => number }).compareTo === 'function') {
                return (a as { compareTo: (o: unknown) => number }).compareTo(b);
              }
              return typeof a === 'number' && typeof b === 'number'
                ? a - b
                : String(a).localeCompare(String(b));
            })
        ),
      reverse: (list: unknown[]) => list.reverse(),
      max: (list: unknown[]) =>
        list.reduce((m, x) => (Number(x) > Number(m) ? x : m), list[0]),
      min: (list: unknown[]) =>
        list.reduce((m, x) => (Number(x) < Number(m) ? x : m), list[0]),
      unmodifiableList: (list: unknown[]) => new ArrayList([...list]),
      emptyList: () => new ArrayList(),
    },
    HashMap,
    LinkedHashMap,
    TreeMap,
    ConcurrentHashMap,
    Map: {
      of: (...args: unknown[]) => {
        const m = new HashMap();
        for (let i = 0; i < args.length; i += 2) {
          m.put(args[i], args[i + 1]);
        }
        return m;
      },
    },
    HashSet,
    LinkedHashSet,
    TreeSet,
    Set: {
      of: (...args: unknown[]) => {
        const s = new HashSet();
        args.forEach((a) => s.add(a));
        return s;
      },
    },
    Thread: JavaThread,
    AtomicInteger,
    AtomicLong,
    AtomicBoolean,
    ReentrantLock,
    CountDownLatch,
    CompletableFuture: JavaCompletableFuture,
    Executors: {
      newFixedThreadPool: (n: number) => createExecutorService(n),
      newSingleThreadExecutor: () => createExecutorService(1),
      newCachedThreadPool: () => createExecutorService(4),
    },
    TimeUnit: {
      MILLISECONDS: 'MILLISECONDS',
      SECONDS: 'SECONDS',
      MINUTES: 'MINUTES',
    },
    Optional: JavaOptional,
    JavaStream,
    Collectors: {
      toList: () => ({ type: 'list' }),
      toSet: () => ({ type: 'set' }),
      joining: (delim = '') => ({ type: 'joining', delim }),
      groupingBy: (classifier: (x: unknown) => unknown, downstream?: { type: string }) => ({
        type: 'groupingBy',
        classifier,
        downstream,
      }),
      counting: () => ({ type: 'counting' }),
    },
    ResponseEntity: JavaResponseEntity,
    HttpStatus: {
      OK: { value: 200 },
      CREATED: { value: 201 },
      NO_CONTENT: { value: 204 },
      BAD_REQUEST: { value: 400 },
      UNAUTHORIZED: { value: 401 },
      FORBIDDEN: { value: 403 },
      NOT_FOUND: { value: 404 },
      CONFLICT: { value: 409 },
    },
    Scanner,
    StringBuilder,
    Math,
    Character: {
      isDigit: (ch: string) => /^[0-9]$/.test(String(ch)),
      isLetter: (ch: string) => /^[a-zA-Z]$/.test(String(ch)),
      isLetterOrDigit: (ch: string) => /^[a-zA-Z0-9]$/.test(String(ch)),
      isWhitespace: (ch: string) => /^\s$/.test(String(ch)),
      isUpperCase: (ch: string) => /^[A-Z]$/.test(String(ch)),
      isLowerCase: (ch: string) => /^[a-z]$/.test(String(ch)),
      toUpperCase: (ch: string) => String(ch).toUpperCase(),
      toLowerCase: (ch: string) => String(ch).toLowerCase(),
    },
    Double: {
      compare: (a: number, b: number) => (Number(a) < Number(b) ? -1 : Number(a) > Number(b) ? 1 : 0),
      parseDouble: (s: unknown) => parseFloat(String(s)),
      valueOf: (v: unknown) => Number(v),
    },
    Integer: {
      compare: (a: number, b: number) => (Math.trunc(Number(a)) < Math.trunc(Number(b)) ? -1 : Math.trunc(Number(a)) > Math.trunc(Number(b)) ? 1 : 0),
      parseInt: (s: unknown) => parseInt(String(s), 10),
      valueOf: (v: unknown) => Math.trunc(Number(v)),
    },
    UUID: {
      randomUUID: () => ({ toString: () => crypto.randomUUID() }),
    },
    LocalDate: {
      now: () => ({ toString: () => new Date().toISOString().slice(0, 10) }),
    },
    LocalDateTime: {
      now: () => ({ toString: () => new Date().toISOString() }),
    },
    Files: {
      writeString: (p: string, content: string) => {
        virtualFiles[String(p)] = String(content);
      },
      readString: (p: string) => {
        if (!(String(p) in virtualFiles)) {
          throw new Error(`NoSuchFileException: ${p}`);
        }
        return virtualFiles[String(p)];
      },
      exists: (p: string) => String(p) in virtualFiles,
    },
    Path: {
      of: (p: string) => String(p),
    },
    Paths: {
      get: (p: string) => String(p),
    },
    BCrypt: {
      hashpw: (pw: string) => {
        const salt = crypto.randomBytes(6).toString('hex');
        const hash = crypto.scryptSync(String(pw), salt, 24).toString('hex');
        return `$2a$10$${salt}$${hash}`;
      },
      checkpw: (pw: string, stored: string) => {
        const parts = String(stored).split('$');
        if (parts.length < 5) return false;
        const salt = parts[3];
        const expected = parts[4];
        const actual = crypto.scryptSync(String(pw), salt, 24).toString('hex');
        return actual === expected;
      },
    },
    JwtUtil: {
      generateToken: (subject: string) => {
        const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
        const payload = Buffer.from(
          JSON.stringify({ sub: subject, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })
        ).toString('base64url');
        const sig = crypto.createHmac('sha256', 'javalab-sandbox-secret').update(`${header}.${payload}`).digest('base64url');
        return `${header}.${payload}.${sig}`;
      },
      validateToken: (token: string) => {
        const parts = String(token || '').replace(/^Bearer\s+/i, '').split('.');
        if (parts.length !== 3) return false;
        const sig = crypto.createHmac('sha256', 'javalab-sandbox-secret').update(`${parts[0]}.${parts[1]}`).digest('base64url');
        return sig === parts[2];
      },
      extractUsername: (token: string) => {
        const parts = String(token || '').replace(/^Bearer\s+/i, '').split('.');
        if (parts.length !== 3) return null;
        try {
          const decoded = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
          return decoded.sub ?? null;
        } catch {
          return null;
        }
      },
    },
    Buffer,
    MultipartFile: JavaMultipartFile,
    MediaType: {
      MULTIPART_FORM_DATA_VALUE: 'multipart/form-data',
      APPLICATION_JSON_VALUE: 'application/json',
      APPLICATION_OCTET_STREAM_VALUE: 'application/octet-stream',
      APPLICATION_OCTET_STREAM: 'application/octet-stream',
      TEXT_PLAIN_VALUE: 'text/plain',
      TEXT_PLAIN: 'text/plain',
      IMAGE_PNG_VALUE: 'image/png',
      IMAGE_PNG: 'image/png',
      IMAGE_JPEG_VALUE: 'image/jpeg',
      IMAGE_JPEG: 'image/jpeg',
      APPLICATION_PDF_VALUE: 'application/pdf',
      parseMediaType: (val: unknown) => String(val || 'application/octet-stream'),
    },
    HttpHeaders: {
      CONTENT_DISPOSITION: 'Content-Disposition',
      CONTENT_TYPE: 'Content-Type',
      AUTHORIZATION: 'Authorization',
    },
    StandardCharsets: {
      UTF_8: 'utf8',
    },
    Base64: {
      getEncoder: () => ({
        encodeToString: (buf: unknown) =>
          Buffer.isBuffer(buf) || buf instanceof Uint8Array
            ? Buffer.from(buf).toString('base64')
            : Buffer.from(String(buf ?? ''), 'utf8').toString('base64'),
      }),
      getDecoder: () => ({
        decode: (b64: unknown) => Buffer.from(String(b64 ?? ''), 'base64'),
      }),
    },
    Objects: {
      equals: (a: unknown, b: unknown) => a === b,
      nonNull: (a: unknown) => a !== null && a !== undefined,
      isNull: (a: unknown) => a === null || a === undefined,
      requireNonNull: (a: unknown, msg = 'NullPointerException') => {
        if (a === null || a === undefined) throw new Error(msg);
        return a;
      },
    },
    __truncInt: (v: unknown) => (typeof v === 'number' ? Math.trunc(v) : v),
    __javaInstanceOf: (val: unknown, typeName: string, ctor: unknown) => {
      if (val === null || val === undefined) return false;
      if (typeName === 'String') return typeof val === 'string';
      if (typeName === 'Integer' || typeName === 'Long') return typeof val === 'number' && Number.isInteger(val);
      if (typeName === 'Double' || typeName === 'Float' || typeName === 'Number') return typeof val === 'number';
      if (typeName === 'Boolean') return typeof val === 'boolean';
      if (typeName === 'List' || typeName === 'ArrayList' || typeName === 'LinkedList') return Array.isArray(val);
      if (typeName === 'Queue' || typeName === 'Deque' || typeName === 'ArrayDeque') return val instanceof ArrayDeque || val instanceof LinkedList;
      if (typeName === 'PriorityQueue') return val instanceof PriorityQueue;
      if (typeName === 'Map' || typeName === 'HashMap' || typeName === 'LinkedHashMap' || typeName === 'TreeMap' || typeName === 'ConcurrentHashMap') return val instanceof HashMap;
      if (typeName === 'Set' || typeName === 'HashSet' || typeName === 'LinkedHashSet' || typeName === 'TreeSet') return val instanceof HashSet;
      if (typeName === 'Thread') return val instanceof JavaThread;
      if (typeName === 'AtomicInteger' || typeName === 'AtomicLong') return val instanceof AtomicInteger;
      if (typeof ctor === 'function') return val instanceof (ctor as new (...a: unknown[]) => unknown);
      return false;
    },
    __javaNewString: (val: unknown, _charset?: unknown) => {
      if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
        return Buffer.from(val).toString('utf8');
      }
      return val === undefined ? '' : String(val);
    },
    __convertToJavaMap: (obj: unknown): unknown => {
      if (Array.isArray(obj)) {
        return new ArrayList(obj);
      }
      if (obj && typeof obj === 'object') {
        const m = new HashMap();
        for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
          m.put(k, v);
        }
        return m;
      }
      return new HashMap();
    },
    __createMultipartFile: (
      fieldName: string,
      originalFilename: string,
      mimeType: string,
      dataBuffer: Buffer
    ) => new JavaMultipartFile(fieldName, originalFilename, mimeType, dataBuffer),
    Exception: Error,
    RuntimeException: Error,
    IllegalArgumentException: class IllegalArgumentException extends Error {
      constructor(msg: string) {
        super(msg);
        this.name = 'IllegalArgumentException';
      }
      getMessage() {
        return this.message;
      }
    },
    ResourceNotFoundException: class ResourceNotFoundException extends Error {
      constructor(msg: string) {
        super(msg);
        this.name = 'ResourceNotFoundException';
      }
      getMessage() {
        return this.message;
      }
    },
    ArithmeticException: Error,
    NullPointerException: Error,
    InterruptedException: Error,
    ExecutionException: Error,
    GeminiClient: {
      generate: (systemInstruction: string, prompt: string) =>
        `__JAVALAB_AI_REQ__${JSON.stringify({
          model: 'gemini-4-hydrogen',
          systemInstruction: String(systemInstruction || ''),
          prompt: String(prompt || ''),
        })}`,
      ask: (prompt: string) =>
        `__JAVALAB_AI_REQ__${JSON.stringify({
          model: 'gemini-4-hydrogen',
          systemInstruction: 'You are a helpful Java and Spring Boot assistant. Explain things in simple, easy English.',
          prompt: String(prompt || ''),
        })}`,
    },
    __createJpaRepository: createJpaRepository,
  };

  return sandbox;
}

export function runStandaloneJava(
  files: ProjectFile[],
  stdin = '',
  virtualFiles: Record<string, string> = {},
  sqlTables: Record<string, Record<string, unknown>[]> = {}
): ExecutionResult {
  const compileStart = Date.now();
  const { diagnostics, stderr } = validateJavaSyntax(files);
  if (diagnostics.length > 0) {
    return {
      success: false,
      stdout: '',
      stderr,
      diagnostics,
      compileTimeMs: Date.now() - compileStart,
      runTimeMs: 0,
      suggestions: diagnostics.map((d) => d.suggestion).filter(Boolean) as string[],
    };
  }

  const classes = parseJavaClasses(files);
  const javaSources = files.filter((f) => f.language === 'java').map((f) => f.content);
  const mainClass =
    classes.find((c) => c.hasMain) ||
    classes.find((c) => c.name === 'Main') ||
    classes[0];

  if (!mainClass) {
    return {
      success: false,
      stdout: '',
      stderr: 'Error: Main method not found in any class. Define: public static void main(String[] args)',
      diagnostics: [
        {
          file: files[0]?.name || 'Main.java',
          line: 1,
          column: 1,
          severity: 'error',
          message: 'Main method not found',
          suggestion: 'Add `public static void main(String[] args) { ... }` inside your class.',
        },
      ],
      compileTimeMs: Date.now() - compileStart,
      runTimeMs: 0,
    };
  }

  const compileTimeMs = Date.now() - compileStart;
  const runStart = Date.now();
  const stdoutBuf: string[] = [];
  const stdinLines = stdin ? stdin.split(/\r?\n/) : [];
  const sandbox = createJavaStdLib(stdoutBuf, stdinLines, virtualFiles, sqlTables);

  try {
    const jsCode = transpileJavaSourceToJS(javaSources);
    const ctx = vm.createContext(sandbox);
    vm.runInContext(sandbox.polyfillScript, ctx, { timeout: 1500 });
    vm.runInContext(jsCode, ctx, { timeout: 1500 });
    vm.runInContext(`${mainClass.name}.main([]);`, ctx, { timeout: 2000 });

    return {
      success: true,
      stdout: stdoutBuf.join('\n'),
      stderr: '',
      diagnostics: [],
      compileTimeMs,
      runTimeMs: Date.now() - runStart,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      stdout: stdoutBuf.join('\n'),
      stderr: `Exception in thread "main" ${msg}`,
      diagnostics: [
        {
          file: mainClass.filePath.split('/').pop() || 'Main.java',
          line: 1,
          column: 1,
          severity: 'error',
          message: msg,
          suggestion: msg.includes('not defined')
            ? 'Check variable or class spelling and make sure it is declared before use.'
            : 'Review your logic and data types near the failing expression.',
        },
      ],
      compileTimeMs,
      runTimeMs: Date.now() - runStart,
      suggestions: ['Check variable names, types, and method signatures.'],
    };
  }
}

export function startSpringBootServer(
  workspaceKey: string,
  files: ProjectFile[],
  initialSqlTables: Record<string, Record<string, unknown>[]> = {}
): ExecutionResult {
  const compileStart = Date.now();
  const { diagnostics, stderr } = validateJavaSyntax(files);
  if (diagnostics.length > 0) {
    return {
      success: false,
      stdout: '',
      stderr,
      diagnostics,
      compileTimeMs: Date.now() - compileStart,
      runTimeMs: 0,
      serverStarted: false,
      suggestions: diagnostics.map((d) => d.suggestion).filter(Boolean) as string[],
    };
  }

  const classes = parseJavaClasses(files);
  const javaSources = files.filter((f) => f.language === 'java').map((f) => f.content);

  const stdoutBuf: string[] = [];
  const existing = activeRuntimes.get(workspaceKey);
  const sqlTables = existing?.sqlTables ?? JSON.parse(JSON.stringify(initialSqlTables));
  const virtualFiles = existing?.virtualFiles ?? {};
  const sandbox = createJavaStdLib(stdoutBuf, [], virtualFiles, sqlTables);
  const ctx = vm.createContext(sandbox);

  try {
    const jsCode = transpileJavaSourceToJS(javaSources);
    vm.runInContext(sandbox.polyfillScript, ctx, { timeout: 2000 });
    vm.runInContext(jsCode, ctx, { timeout: 2000 });

    // Instantiate Repositories, Services, and Controllers with dependency injection
    const beanInstances: Record<string, unknown> = {};

    // 1. Repositories (interfaces extending JpaRepository or @Repository classes)
    for (const cls of classes) {
      if (cls.isInterface && cls.rawSource.includes('JpaRepository')) {
        const genericMatch = cls.rawSource.match(/JpaRepository\s*<\s*([A-Za-z_]\w*)/);
        const entityName = genericMatch ? genericMatch[1] : 'Entity';
        const tableName = entityName.toLowerCase() + 's';
        const repo = (sandbox.__createJpaRepository as (e: string, t: string) => unknown)(
          entityName,
          tableName
        );
        beanInstances[cls.name] = repo;
      }
    }

    for (const cls of classes) {
      if (!cls.isInterface && cls.annotations.includes('Repository')) {
        beanInstances[cls.name] = vm.runInContext(`new ${cls.name}()`, ctx, { timeout: 1000 });
      }
    }

    // 2. Services (@Service / @Component)
    for (const cls of classes) {
      if (!cls.isInterface && (cls.annotations.includes('Service') || cls.annotations.includes('Component'))) {
        const deps = cls.constructorDeps.map((d) => beanInstances[d.typeName] ?? null);
        (ctx as Record<string, unknown>).__ctorArgs = deps;
        const instance = vm.runInContext(`new ${cls.name}(...__ctorArgs)`, ctx, { timeout: 1000 });
        for (const af of cls.autowiredFields) {
          if (beanInstances[af.typeName]) {
            (instance as Record<string, unknown>)[af.fieldName] = beanInstances[af.typeName];
          }
        }
        beanInstances[cls.name] = instance;
      }
    }

    // 3. Controllers (@RestController / @Controller / @RestControllerAdvice / @ControllerAdvice)
    const controllerInstances: Record<string, unknown> = {};
    const routes: SpringBootRuntime['routes'] = [];
    const exceptionAdvices: SpringBootRuntime['exceptionAdvices'] = [];

    for (const cls of classes) {
      if (
        !cls.isInterface &&
        (cls.annotations.includes('RestController') ||
          cls.annotations.includes('Controller') ||
          cls.annotations.includes('RestControllerAdvice') ||
          cls.annotations.includes('ControllerAdvice'))
      ) {
        const deps = cls.constructorDeps.map((d) => beanInstances[d.typeName] ?? null);
        (ctx as Record<string, unknown>).__ctorArgs = deps;
        const instance = vm.runInContext(`new ${cls.name}(...__ctorArgs)`, ctx, { timeout: 1000 });
        for (const af of cls.autowiredFields) {
          if (beanInstances[af.typeName]) {
            (instance as Record<string, unknown>)[af.fieldName] = beanInstances[af.typeName];
          }
        }
        controllerInstances[cls.name] = instance;
        beanInstances[cls.name] = instance;

        if (cls.annotations.includes('RestControllerAdvice') || cls.annotations.includes('ControllerAdvice')) {
          if (cls.exceptionHandlers.length > 0) {
            exceptionAdvices.push({ adviceName: cls.name, handlers: cls.exceptionHandlers });
          }
        }

        for (const r of cls.routes) {
          routes.push({
            httpMethod: r.httpMethod,
            fullPath: r.fullPath,
            controllerName: cls.name,
            methodName: r.methodName,
            corsOrigin: r.corsOrigin || cls.corsOrigin,
            route: r,
          });
        }
      }
    }

    // Parse optional CORS config class or application.properties
    let globalCorsOrigin: string | undefined;
    for (const cls of classes) {
      if (cls.interfaces.includes('WebMvcConfigurer') || /allowedOrigins\s*\(\s*"([^"]+)"/.test(cls.rawSource)) {
        const m = cls.rawSource.match(/allowedOrigins\s*\(\s*"([^"]+)"/);
        if (m) globalCorsOrigin = m[1];
      }
    }
    const propsFile = files.find((f) => f.name === 'application.properties');
    const portMatch = propsFile?.content.match(/^\s*server\.port\s*=\s*(\d+)/m);
    const serverPort = portMatch ? Number(portMatch[1]) : 8080;

    const appClass = classes.find((c) => c.annotations.includes('SpringBootApplication')) || classes[0];
    const startedAt = Date.now();
    const compileTimeMs = startedAt - compileStart;

    const runtime: SpringBootRuntime = {
      workspaceKey,
      running: true,
      startedAt,
      port: serverPort,
      classes,
      routes,
      exceptionAdvices,
      globalCorsOrigin,
      vmContext: ctx,
      controllerInstances,
      sqlTables,
      virtualFiles,
      logs: [
        '  .   ____          _            __ _ _',
        ' /\\\\ / ___\'_ __ _ _(_)_ __  __ _ \\ \\ \\ \\',
        '( ( )\\___ | \'_ | \'_| | \'_ \\/ _` | \\ \\ \\ \\',
        ' \\\\/  ___)| |_)| | | | | | | (_| |  ) ) ) )',
        '  \'  |____| .__|_| |_|_| |_|\\__, | / / / /',
        ' =========|_|==============|___/=/_/_/_/',
        ' :: Spring Boot ::                (v3.3.4)',
        '',
        `INFO  --- [main] ${appClass?.name || 'Application'} : Starting ${appClass?.name || 'Application'} using Java 21`,
        `INFO  --- [main] o.s.b.w.embedded.tomcat.TomcatWebServer : Tomcat initialized with port ${serverPort} (http)`,
        `INFO  --- [main] RequestMappingHandlerMapping : Mapped ${routes.length} endpoint(s): ${routes.map((r) => `${r.httpMethod} ${r.fullPath}`).join(', ') || 'none'}`,
        `INFO  --- [main] ${appClass?.name || 'Application'} : Started ${appClass?.name || 'Application'} in ${(compileTimeMs / 1000 + 0.42).toFixed(2)} seconds`,
      ],
    };

    activeRuntimes.set(workspaceKey, runtime);

    return {
      success: true,
      stdout: runtime.logs.join('\n'),
      stderr: '',
      diagnostics: [],
      compileTimeMs,
      runTimeMs: Date.now() - startedAt,
      serverStarted: true,
      serverPort,
      endpoints: routes.map((r) => ({
        method: r.httpMethod,
        path: r.fullPath,
        handler: `${r.controllerName}.${r.methodName}()`,
      })),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      stdout: stdoutBuf.join('\n'),
      stderr: `APPLICATION FAILED TO START\n\nDescription:\n${msg}`,
      diagnostics: [
        {
          file: files.find((f) => f.language === 'java')?.name || 'Application.java',
          line: 1,
          column: 1,
          severity: 'error',
          message: msg,
          suggestion: 'Verify your Spring annotations (@RestController, @GetMapping, etc.) and constructor/field syntax.',
        },
      ],
      compileTimeMs: Date.now() - compileStart,
      runTimeMs: 0,
      serverStarted: false,
    };
  }
}

export function stopSpringBootServer(workspaceKey: string): boolean {
  const rt = activeRuntimes.get(workspaceKey);
  if (!rt) return false;
  rt.running = false;
  activeRuntimes.delete(workspaceKey);
  return true;
}

export function getSpringBootRuntime(workspaceKey: string): SpringBootRuntime | undefined {
  return activeRuntimes.get(workspaceKey);
}

function matchRoutePath(
  pattern: string,
  actualPath: string
): { matched: boolean; pathVars: Record<string, string> } {
  const pSegs = pattern.split('/').filter(Boolean);
  const aSegs = actualPath.split('/').filter(Boolean);
  if (pSegs.length !== aSegs.length) return { matched: false, pathVars: {} };
  const pathVars: Record<string, string> = {};
  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];
    const a = aSegs[i];
    if (p.startsWith('{') && p.endsWith('}')) {
      pathVars[p.slice(1, -1)] = decodeURIComponent(a);
    } else if (p !== a) {
      return { matched: false, pathVars: {} };
    }
  }
  return { matched: true, pathVars };
}

function convertArgType(raw: string | undefined, javaType: string): unknown {
  if (raw === undefined) return undefined;
  if (/\b(Long|long|Integer|int)\b/.test(javaType)) {
    const n = Number(raw);
    if (Number.isNaN(n)) throw new Error(`TypeMismatch: Cannot convert '${raw}' to ${javaType}`);
    return n;
  }
  if (/\b(Double|double|Float|float)\b/.test(javaType)) {
    const n = Number(raw);
    if (Number.isNaN(n)) throw new Error(`TypeMismatch: Cannot convert '${raw}' to ${javaType}`);
    return n;
  }
  if (/\b(Boolean|boolean)\b/.test(javaType)) {
    return raw === 'true';
  }
  return raw;
}

function validateBeanFields(
  cls: ParsedClass | undefined,
  bodyObj: Record<string, unknown>
): string[] {
  if (!cls) return [];
  const errors: string[] = [];
  for (const f of cls.fields) {
    const val = bodyObj[f.name];
    if (f.annotations.includes('NotBlank')) {
      if (val === undefined || val === null || String(val).trim() === '') {
        errors.push(`${f.name}: must not be blank`);
      }
    }
    if (f.annotations.includes('NotNull')) {
      if (val === undefined || val === null) {
        errors.push(`${f.name}: must not be null`);
      }
    }
    if (f.annotations.includes('Email') && val) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val))) {
        errors.push(`${f.name}: must be a well-formed email address`);
      }
    }
    const minMatch = cls.rawSource.match(new RegExp(`@Min\\(\\s*(\\d+)\\s*\\)[\\s\\S]{0,60}\\b${f.name}\\b`));
    if (minMatch && val !== undefined) {
      if (Number(val) < Number(minMatch[1])) {
        errors.push(`${f.name}: must be greater than or equal to ${minMatch[1]}`);
      }
    }
  }
  return errors;
}

function serializeJavaValue(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'object') return val;
  if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
    return Buffer.from(val).toString('base64');
  }
  if (Array.isArray(val)) return val.map(serializeJavaValue);
  if (typeof (val as { toJSON?: () => unknown }).toJSON === 'function') {
    return serializeJavaValue((val as { toJSON: () => unknown }).toJSON());
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (typeof v !== 'function') {
      out[k] = serializeJavaValue(v);
    }
  }
  return out;
}

export function invokeSpringBootEndpoint(
  workspaceKey: string,
  method: string,
  rawUrl: string,
  body?: unknown,
  headers: Record<string, string> = {},
  multipart?: MultipartPayload
): {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
  isBinary?: boolean;
  latencyMs: number;
  logLine: string;
} {
  const start = Date.now();
  const runtime = activeRuntimes.get(workspaceKey);

  if (!runtime || !runtime.running) {
    return {
      status: 503,
      body: {
        error: 'Connection Refused',
        message: 'Spring Boot backend is not running on port 8080. Run `mvn spring-boot:run` in the terminal.',
      },
      latencyMs: Date.now() - start,
      logLine: `${method.toUpperCase()} ${rawUrl} -> 503 (Backend stopped)`,
    };
  }

  const parsedUrl = new URL(rawUrl.startsWith('http') ? rawUrl : `http://localhost:8080${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`);
  const reqPath = parsedUrl.pathname;
  const upperMethod = method.toUpperCase();

  let matchedRoute: SpringBootRuntime['routes'][number] | undefined;
  let pathVars: Record<string, string> = {};

  for (const candidate of runtime.routes) {
    if (candidate.httpMethod !== upperMethod) continue;
    const m = matchRoutePath(candidate.fullPath, reqPath);
    if (m.matched) {
      matchedRoute = candidate;
      pathVars = m.pathVars;
      break;
    }
  }

  if (!matchedRoute) {
    // Check if path exists with a different method -> 405
    const pathExists = runtime.routes.some((r) => matchRoutePath(r.fullPath, reqPath).matched);
    const status = pathExists ? 405 : 404;
    const errBody = {
      timestamp: new Date().toISOString(),
      status,
      error: status === 405 ? 'Method Not Allowed' : 'Not Found',
      path: reqPath,
    };
    return {
      status,
      body: errBody,
      latencyMs: Date.now() - start,
      logLine: `${upperMethod} ${reqPath} -> ${status} (${Date.now() - start}ms)`,
    };
  }

  try {
    const controller = runtime.controllerInstances[matchedRoute.controllerName] as Record<
      string,
      (...args: unknown[]) => unknown
    >;
    const args: unknown[] = [];

    for (const p of matchedRoute.route.params) {
      if (p.kind === 'path') {
        args.push(convertArgType(pathVars[p.name], p.type));
      } else if (p.kind === 'file') {
        const uploaded =
          multipart?.files?.[p.name] ??
          Object.values(multipart?.files || {})[0];
        if (!uploaded && p.required) {
          return {
            status: 400,
            body: {
              status: 400,
              error: 'Bad Request',
              message: `Required multipart file '${p.name}' is not present`,
            },
            latencyMs: Date.now() - start,
            logLine: `${upperMethod} ${reqPath} -> 400 Missing MultipartFile '${p.name}'`,
          };
        }
        if (uploaded) {
          const factory = (runtime.vmContext as Record<string, unknown>).__createMultipartFile as (
            field: string,
            origName: string,
            ct: string,
            buf: Buffer
          ) => unknown;
          args.push(
            factory(
              uploaded.fieldName,
              uploaded.originalFilename,
              uploaded.contentType,
              uploaded.buffer
            )
          );
        } else {
          args.push(null);
        }
      } else if (p.kind === 'query') {
        const raw =
          parsedUrl.searchParams.get(p.name) ??
          multipart?.fields?.[p.name] ??
          p.defaultValue;
        if ((raw === null || raw === undefined) && p.required) {
          return {
            status: 400,
            body: {
              status: 400,
              error: 'Bad Request',
              message: `Required request parameter '${p.name}' is missing`,
            },
            latencyMs: Date.now() - start,
            logLine: `${upperMethod} ${reqPath} -> 400 Missing @RequestParam '${p.name}'`,
          };
        }
        args.push(raw !== null && raw !== undefined ? convertArgType(raw, p.type) : null);
      } else if (p.kind === 'body') {
        if (!body || typeof body !== 'object') {
          return {
            status: 400,
            body: { status: 400, error: 'Bad Request', message: 'Required request body is missing' },
            latencyMs: Date.now() - start,
            logLine: `${upperMethod} ${reqPath} -> 400 Missing @RequestBody`,
          };
        }
        const rawType = p.type.replace(/<[\s\S]*>$/, '').trim();
        const targetClass = runtime.classes.find((c) => c.name === rawType);
        if (p.validate) {
          const valErrors = validateBeanFields(targetClass, body as Record<string, unknown>);
          if (valErrors.length > 0) {
            return {
              status: 400,
              body: {
                status: 400,
                error: 'Validation Failed',
                errors: valErrors,
              },
              latencyMs: Date.now() - start,
              logLine: `${upperMethod} ${reqPath} -> 400 Validation failed`,
            };
          }
        }
        // Hydrate target Java class instance or HashMap if defined in sandbox
        if (/\b(?:Map|HashMap)\b/.test(rawType)) {
          const toMap = (runtime.vmContext as Record<string, unknown>).__convertToJavaMap as (
            obj: unknown
          ) => unknown;
          args.push(toMap(body));
        } else if (targetClass && (runtime.vmContext as Record<string, unknown>)[targetClass.name]) {
          (runtime.vmContext as Record<string, unknown>).__bodyInput = body;
          const instance = vm.runInContext(
            `Object.assign(new ${targetClass.name}(), __bodyInput)`,
            runtime.vmContext,
            { timeout: 1000 }
          );
          args.push(instance);
        } else {
          args.push(body);
        }
      } else if (p.kind === 'header') {
        const key = Object.keys(headers).find((h) => h.toLowerCase() === p.name.toLowerCase());
        args.push(key ? headers[key] : null);
      } else {
        args.push(null);
      }
    }

    (runtime.vmContext as Record<string, unknown>).__activeController = controller;
    (runtime.vmContext as Record<string, unknown>).__invokeArgs = args;
    const rawResult = vm.runInContext(
      `__activeController.${matchedRoute.methodName}(...__invokeArgs)`,
      runtime.vmContext,
      { timeout: 2000 }
    );

    let statusCode = matchedRoute.route.responseStatus ?? 200;
    let payload = rawResult;
    let responseHeaders: Record<string, string> | undefined;

    if (
      rawResult &&
      typeof rawResult === 'object' &&
      'statusCode' in (rawResult as Record<string, unknown>) &&
      'bodyValue' in (rawResult as Record<string, unknown>)
    ) {
      statusCode = Number((rawResult as { statusCode: number }).statusCode);
      payload = (rawResult as { bodyValue: unknown }).bodyValue;
      const h = (rawResult as { headers?: Record<string, string> }).headers;
      if (h && Object.keys(h).length > 0) {
        responseHeaders = { ...h };
      }
    }

    const effectiveCors = matchedRoute.corsOrigin || runtime.globalCorsOrigin;
    if (effectiveCors) {
      responseHeaders = {
        ...(responseHeaders || {}),
        'Access-Control-Allow-Origin': effectiveCors,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Api-Key',
      };
    }

    if (Buffer.isBuffer(payload) || payload instanceof Uint8Array) {
      const buf = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
      const latencyMs = Date.now() - start;
      return {
        status: statusCode,
        body: buf,
        headers: responseHeaders,
        isBinary: true,
        latencyMs,
        logLine: `${upperMethod} ${reqPath} -> ${statusCode} (${buf.length} bytes, ${latencyMs}ms)`,
      };
    }

    const serialized = serializeJavaValue(payload);
    const latencyMs = Date.now() - start;
    return {
      status: statusCode,
      body: serialized,
      headers: responseHeaders,
      latencyMs,
      logLine: `${upperMethod} ${reqPath} -> ${statusCode} (${latencyMs}ms)`,
    };
  } catch (err) {
    const errObj = err && typeof err === 'object' ? (err as { name?: string; message?: string }) : null;
    const errName = errObj?.name || 'Error';
    const msg = errObj?.message ?? String(err);
    const combined = `${errName}: ${msg}`;

    // Dispatch to @RestControllerAdvice / @ControllerAdvice @ExceptionHandler if registered
    for (const advice of runtime.exceptionAdvices) {
      const handler =
        advice.handlers.find((h) => h.exceptionTypes.includes(errName)) ||
        advice.handlers.find((h) => h.exceptionTypes.includes('RuntimeException')) ||
        advice.handlers.find((h) => h.exceptionTypes.includes('Exception'));

      if (handler) {
        try {
          const adviceInstance = runtime.controllerInstances[advice.adviceName];
          (runtime.vmContext as Record<string, unknown>).__activeAdvice = adviceInstance;
          (runtime.vmContext as Record<string, unknown>).__caughtErr =
            err instanceof Error ? err : new Error(msg);
          const adviceRes = vm.runInContext(
            `__activeAdvice.${handler.methodName}(__caughtErr)`,
            runtime.vmContext,
            { timeout: 1000 }
          );

          let adviceStatus =
            handler.responseStatus ??
            (/ResourceNotFoundException|NoSuchElementException/i.test(errName)
              ? 404
              : /IllegalArgumentException/i.test(errName)
              ? 400
              : 500);
          let advicePayload = adviceRes;
          let adviceHeaders: Record<string, string> | undefined;

          if (
            adviceRes &&
            typeof adviceRes === 'object' &&
            'statusCode' in (adviceRes as Record<string, unknown>) &&
            'bodyValue' in (adviceRes as Record<string, unknown>)
          ) {
            adviceStatus = Number((adviceRes as { statusCode: number }).statusCode);
            advicePayload = (adviceRes as { bodyValue: unknown }).bodyValue;
            const h = (adviceRes as { headers?: Record<string, string> }).headers;
            if (h && Object.keys(h).length > 0) adviceHeaders = { ...h };
          }

          const latencyMs = Date.now() - start;
          return {
            status: adviceStatus,
            body: serializeJavaValue(advicePayload),
            headers: adviceHeaders,
            latencyMs,
            logLine: `${upperMethod} ${reqPath} -> ${adviceStatus} (@ExceptionHandler ${handler.methodName})`,
          };
        } catch {
          // Fall through to default Spring Boot error JSON if advice handler itself fails
        }
      }
    }

    const isNotFound = /not found|NoSuchElementException|ResourceNotFoundException/i.test(combined);
    const isBadReq = /IllegalArgumentException|TypeMismatch|Validation/i.test(combined);
    const status = isNotFound ? 404 : isBadReq ? 400 : 500;
    const latencyMs = Date.now() - start;
    return {
      status,
      body: {
        timestamp: new Date().toISOString(),
        status,
        error: status === 404 ? 'Not Found' : status === 400 ? 'Bad Request' : 'Internal Server Error',
        message: msg,
        path: reqPath,
      },
      latencyMs,
      logLine: `${upperMethod} ${reqPath} -> ${status} ${msg}`,
    };
  }
}

interface SqlColumnSchema {
  name: string;
  type: string;
  nullable: boolean;
  key: string;
  autoIncrement: boolean;
}

const sqlSchemaMap = new WeakMap<
  Record<string, Record<string, unknown>[]>,
  Record<string, SqlColumnSchema[]>
>();

const workspaceSqlStores = new Map<string, Record<string, Record<string, unknown>[]>>();

function getSqlSchemaStore(
  sqlTables: Record<string, Record<string, unknown>[]>
): Record<string, SqlColumnSchema[]> {
  let schemas = sqlSchemaMap.get(sqlTables);
  if (!schemas) {
    schemas = {};
    sqlSchemaMap.set(sqlTables, schemas);
  }
  return schemas;
}

export function createDefaultSqlTables(): Record<string, Record<string, unknown>[]> {
  const tables: Record<string, Record<string, unknown>[]> = {
    students: [
      { id: 1, name: 'Elena Rostova', email: 'elena@javalab.dev', major: 'Computer Science', gpa: 3.9 },
      { id: 2, name: 'Marcus Chen', email: 'marcus@javalab.dev', major: 'Backend Systems', gpa: 3.7 },
    ],
  };
  const schemas = getSqlSchemaStore(tables);
  schemas.students = [
    { name: 'id', type: 'BIGINT', nullable: false, key: 'PRI', autoIncrement: true },
    { name: 'name', type: 'VARCHAR(120)', nullable: false, key: '', autoIncrement: false },
    { name: 'email', type: 'VARCHAR(160)', nullable: false, key: '', autoIncrement: false },
    { name: 'major', type: 'VARCHAR(100)', nullable: true, key: '', autoIncrement: false },
    { name: 'gpa', type: 'DOUBLE', nullable: true, key: '', autoIncrement: false },
  ];
  return tables;
}

export function clearWorkspaceSqlStore(workspaceKey: string): void {
  workspaceSqlStores.delete(workspaceKey);
}

export function getOrCreateWorkspaceSqlStore(
  workspaceKey: string,
  files: ProjectFile[] = []
): Record<string, Record<string, unknown>[]> {
  const existing = workspaceSqlStores.get(workspaceKey);
  if (existing) return existing;

  const tables = createDefaultSqlTables();
  // Seed schema.sql / init.sql / data.sql once for interactive terminal mysql sessions
  const seedFiles = files
    .filter((f) => f.language === 'sql' && /^(?:schema|init|data|seed)\.sql$/i.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const sf of seedFiles) {
    for (const stmt of splitSqlStatements(sf.content)) {
      executeSqlCommand(tables, stmt.sql);
    }
  }
  workspaceSqlStores.set(workspaceKey, tables);
  return tables;
}

export interface ParsedSqlStatement {
  sql: string;
  line: number;
}

export function splitSqlStatements(sqlText: string): ParsedSqlStatement[] {
  const out: ParsedSqlStatement[] = [];
  let current = '';
  let line = 1;
  let stmtStartLine = 1;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  const flush = () => {
    const cleaned = current.trim();
    if (cleaned) {
      out.push({ sql: cleaned, line: stmtStartLine });
    }
    current = '';
  };

  for (let i = 0; i < sqlText.length; i++) {
    const ch = sqlText[i];
    const next = sqlText[i + 1] ?? '';

    if (ch === '\n') {
      line++;
      if (inLineComment) {
        inLineComment = false;
        current += ' ';
        continue;
      }
      if (!inBlockComment) {
        current += inSingle || inDouble || inBacktick ? ch : ' ';
      }
      continue;
    }

    if (inLineComment) continue;

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }

    if (inSingle) {
      current += ch;
      if (ch === '\\' && next) {
        current += next;
        i++;
      } else if (ch === "'" && next === "'") {
        current += next;
        i++;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }

    if (inDouble) {
      current += ch;
      if (ch === '\\' && next) {
        current += next;
        i++;
      } else if (ch === '"' && next === '"') {
        current += next;
        i++;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (inBacktick) {
      current += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }

    // Check comments outside quotes
    if ((ch === '-' && next === '-') || ch === '#') {
      inLineComment = true;
      if (ch === '-') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }

    if (!current.trim() && !/\s/.test(ch) && ch !== ';') {
      stmtStartLine = line;
    }

    if (ch === "'") {
      inSingle = true;
      current += ch;
    } else if (ch === '"') {
      inDouble = true;
      current += ch;
    } else if (ch === '`') {
      inBacktick = true;
      current += ch;
    } else if (ch === ';') {
      flush();
      stmtStartLine = line;
    } else {
      current += /\s/.test(ch) ? ' ' : ch;
    }
  }

  flush();
  return out;
}

function normalizeSqlWhitespace(sql: string): string {
  let out = '';
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let prevSpace = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1] ?? '';
    if (inSingle) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i++;
      } else if (ch === "'") {
        if (next === "'") {
          out += next;
          i++;
        } else {
          inSingle = false;
        }
      }
      prevSpace = false;
    } else if (inDouble) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i++;
      } else if (ch === '"') {
        if (next === '"') {
          out += next;
          i++;
        } else {
          inDouble = false;
        }
      }
      prevSpace = false;
    } else if (inBacktick) {
      out += ch;
      if (ch === '`') inBacktick = false;
      prevSpace = false;
    } else {
      if (ch === "'") {
        inSingle = true;
        out += ch;
        prevSpace = false;
      } else if (ch === '"') {
        inDouble = true;
        out += ch;
        prevSpace = false;
      } else if (ch === '`') {
        inBacktick = true;
        out += ch;
        prevSpace = false;
      } else if (/\s/.test(ch)) {
        if (!prevSpace && out.length > 0) {
          out += ' ';
          prevSpace = true;
        }
      } else {
        out += ch;
        prevSpace = false;
      }
    }
  }
  return out.trim();
}

function stripIdentTicks(ident: string): string {
  return ident.trim().replace(/^`|`$/g, '');
}

function unquoteSqlLiteral(raw: string): { value: unknown; hasBacktickError?: boolean } {
  const s = raw.trim();
  if (/^`.*`$/.test(s)) {
    return { value: s, hasBacktickError: true };
  }
  if (/^NULL$/i.test(s)) return { value: null };
  if (/^TRUE$/i.test(s)) return { value: true };
  if (/^FALSE$/i.test(s)) return { value: false };
  if (/^(?:NOW\(\)|CURRENT_TIMESTAMP(?:\(\))?)$/i.test(s)) {
    return { value: new Date().toISOString().slice(0, 19).replace('T', ' ') };
  }
  if (/^(?:CURRENT_DATE(?:\(\))?)$/i.test(s)) {
    return { value: new Date().toISOString().slice(0, 10) };
  }
  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
    return { value: s.slice(1, -1).replace(/''/g, "'").replace(/\\'/g, "'") };
  }
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    return { value: s.slice(1, -1).replace(/""/g, '"').replace(/\\"/g, '"') };
  }
  if (/^-?\d+(?:\.\d+)?$/.test(s)) {
    return { value: Number(s) };
  }
  return { value: s };
}

function splitTupleValues(valuesClause: string): string[][] {
  const tuples: string[][] = [];
  let i = 0;
  while (i < valuesClause.length) {
    while (i < valuesClause.length && /[\s,]/.test(valuesClause[i])) i++;
    if (i >= valuesClause.length) break;
    if (valuesClause[i] !== '(') {
      throw new Error(`Expected '(' near '${valuesClause.slice(i, i + 20)}'`);
    }
    i++; // skip '('
    let depth = 1;
    let inSingle = false;
    let inDouble = false;
    let inBacktick = false;
    let current = '';
    const items: string[] = [];

    while (i < valuesClause.length && depth > 0) {
      const ch = valuesClause[i];
      const next = valuesClause[i + 1] ?? '';
      if (inSingle) {
        current += ch;
        if (ch === '\\' && next) {
          current += next;
          i++;
        } else if (ch === "'" && next === "'") {
          current += next;
          i++;
        } else if (ch === "'") {
          inSingle = false;
        }
      } else if (inDouble) {
        current += ch;
        if (ch === '\\' && next) {
          current += next;
          i++;
        } else if (ch === '"' && next === '"') {
          current += next;
          i++;
        } else if (ch === '"') {
          inDouble = false;
        }
      } else if (inBacktick) {
        current += ch;
        if (ch === '`') inBacktick = false;
      } else {
        if (ch === "'") {
          inSingle = true;
          current += ch;
        } else if (ch === '"') {
          inDouble = true;
          current += ch;
        } else if (ch === '`') {
          inBacktick = true;
          current += ch;
        } else if (ch === '(') {
          depth++;
          current += ch;
        } else if (ch === ')') {
          depth--;
          if (depth === 0) {
            items.push(current.trim());
            current = '';
            i++;
            break;
          }
          current += ch;
        } else if (ch === ',' && depth === 1) {
          items.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      i++;
    }
    if (depth !== 0) {
      throw new Error('Unclosed parenthesis in VALUES (...)');
    }
    tuples.push(items);
  }
  return tuples;
}

function getRowField(row: Record<string, unknown>, colRef: string): unknown {
  const clean = stripIdentTicks(colRef);
  if (clean in row) return row[clean];
  const lower = clean.toLowerCase();
  for (const k of Object.keys(row)) {
    if (k.toLowerCase() === lower) return row[k];
  }
  if (clean.includes('.')) {
    const dot = clean.indexOf('.');
    const bare = stripIdentTicks(clean.slice(dot + 1));
    if (bare in row) return row[bare];
    const bareLower = bare.toLowerCase();
    for (const k of Object.keys(row)) {
      if (k.toLowerCase() === bareLower || k.toLowerCase().endsWith(`.${bareLower}`)) {
        return row[k];
      }
    }
  } else {
    for (const k of Object.keys(row)) {
      if (k.toLowerCase().endsWith(`.${lower}`)) {
        return row[k];
      }
    }
  }
  return undefined;
}

type SqlTok =
  | { kind: 'op'; val: string }
  | { kind: 'paren'; val: '(' | ')' }
  | { kind: 'comma' }
  | { kind: 'str'; val: string }
  | { kind: 'num'; val: number }
  | { kind: 'kw'; val: string }
  | { kind: 'ident'; val: string };

function tokenizeSqlExpr(expr: string): SqlTok[] {
  const tokens: SqlTok[] = [];
  let i = 0;
  const KEYWORDS = new Set([
    'AND',
    'OR',
    'NOT',
    'IS',
    'NULL',
    'LIKE',
    'IN',
    'BETWEEN',
    'TRUE',
    'FALSE',
  ]);
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ kind: 'paren', val: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma' });
      i++;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const q = ch;
      let val = '';
      i++;
      while (i < expr.length) {
        if (expr[i] === '\\' && i + 1 < expr.length) {
          val += expr[i + 1];
          i += 2;
        } else if (expr[i] === q && expr[i + 1] === q) {
          val += q;
          i += 2;
        } else if (expr[i] === q) {
          i++;
          break;
        } else {
          val += expr[i++];
        }
      }
      tokens.push({ kind: 'str', val });
      continue;
    }
    if (ch === '`') {
      let val = '';
      i++;
      while (i < expr.length && expr[i] !== '`') {
        val += expr[i++];
      }
      if (expr[i] === '`') i++;
      tokens.push({ kind: 'ident', val });
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (two === '!=' || two === '<>' || two === '>=' || two === '<=') {
      tokens.push({ kind: 'op', val: two });
      i += 2;
      continue;
    }
    if (ch === '=' || ch === '>' || ch === '<' || ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      // Negative numeric literal
      const prevTok = tokens[tokens.length - 1];
      if (
        ch === '-' &&
        /\d/.test(expr[i + 1] ?? '') &&
        (!prevTok ||
          prevTok.kind === 'op' ||
          prevTok.kind === 'comma' ||
          (prevTok.kind === 'paren' && prevTok.val === '(') ||
          prevTok.kind === 'kw')
      ) {
        let numStr = '-';
        i++;
        while (i < expr.length && /[\d.]/.test(expr[i])) numStr += expr[i++];
        tokens.push({ kind: 'num', val: Number(numStr) });
        continue;
      }
      tokens.push({ kind: 'op', val: ch });
      i++;
      continue;
    }
    if (/\d/.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) numStr += expr[i++];
      tokens.push({ kind: 'num', val: Number(numStr) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let word = '';
      while (i < expr.length && /[a-zA-Z0-9_.*`]/.test(expr[i])) {
        word += expr[i++];
      }
      const cleanWord = word.replace(/`/g, '');
      const upper = cleanWord.toUpperCase();
      if (KEYWORDS.has(upper)) {
        tokens.push({ kind: 'kw', val: upper });
      } else {
        tokens.push({ kind: 'ident', val: cleanWord });
      }
      continue;
    }
    throw new Error(`Unexpected token '${ch}' in SQL expression`);
  }
  return tokens;
}

function evaluateWhereClause(whereExpr: string, row: Record<string, unknown>): boolean {
  const tokens = tokenizeSqlExpr(whereExpr);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  const matchKw = (kw: string) => {
    const t = peek();
    if (t?.kind === 'kw' && t.val === kw) {
      pos++;
      return true;
    }
    return false;
  };

  const resolveOperand = (tok: SqlTok | undefined): unknown => {
    if (!tok) return undefined;
    if (tok.kind === 'str' || tok.kind === 'num') return tok.val;
    if (tok.kind === 'kw') {
      if (tok.val === 'NULL') return null;
      if (tok.val === 'TRUE') return true;
      if (tok.val === 'FALSE') return false;
    }
    if (tok.kind === 'ident') {
      return getRowField(row, tok.val);
    }
    return undefined;
  };

  const parseValueExpr = (): unknown => {
    const left = resolveOperand(consume());
    const next = peek();
    if (next?.kind === 'op' && (next.val === '+' || next.val === '-' || next.val === '*' || next.val === '/')) {
      consume();
      const op = next.val;
      const right = resolveOperand(consume());
      const a = Number(left);
      const b = Number(right);
      if (op === '+') return a + b;
      if (op === '-') return a - b;
      if (op === '*') return a * b;
      return b !== 0 ? a / b : null;
    }
    return left;
  };

  const compareVals = (a: unknown, b: unknown, op: string): boolean => {
    if (a === null || a === undefined || b === null || b === undefined) {
      return false;
    }
    const na = Number(a);
    const nb = Number(b);
    const bothNumeric =
      (typeof a === 'number' || (typeof a === 'string' && a.trim() !== '' && !Number.isNaN(na))) &&
      (typeof b === 'number' || (typeof b === 'string' && b.trim() !== '' && !Number.isNaN(nb)));
    if (op === '=') {
      return bothNumeric ? na === nb : String(a).toLowerCase() === String(b).toLowerCase();
    }
    if (op === '!=' || op === '<>') {
      return bothNumeric ? na !== nb : String(a).toLowerCase() !== String(b).toLowerCase();
    }
    if (bothNumeric) {
      if (op === '>') return na > nb;
      if (op === '<') return na < nb;
      if (op === '>=') return na >= nb;
      if (op === '<=') return na <= nb;
    }
    const sa = String(a);
    const sb = String(b);
    if (op === '>') return sa > sb;
    if (op === '<') return sa < sb;
    if (op === '>=') return sa >= sb;
    if (op === '<=') return sa <= sb;
    return false;
  };

  const likeMatch = (val: unknown, patternRaw: unknown): boolean => {
    if (val === null || val === undefined || patternRaw === null || patternRaw === undefined) return false;
    const escaped = String(patternRaw)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');
    return new RegExp(`^${escaped}$`, 'i').test(String(val));
  };

  const parseOr = (): boolean => {
    let left = parseAnd();
    while (matchKw('OR')) {
      const right = parseAnd();
      left = left || right;
    }
    return left;
  };

  const parseAnd = (): boolean => {
    let left = parseNot();
    while (matchKw('AND')) {
      const right = parseNot();
      left = left && right;
    }
    return left;
  };

  const parseNot = (): boolean => {
    if (matchKw('NOT')) {
      return !parseNot();
    }
    return parsePrimary();
  };

  const parsePrimary = (): boolean => {
    const t = peek();
    if (!t) return true;
    if (t.kind === 'paren' && t.val === '(') {
      consume();
      const val = parseOr();
      const close = peek();
      if (close?.kind === 'paren' && close.val === ')') consume();
      return val;
    }

    const leftVal = parseValueExpr();

    if (matchKw('IS')) {
      const isNot = matchKw('NOT');
      if (matchKw('NULL')) {
        const isNull = leftVal === null || leftVal === undefined;
        return isNot ? !isNull : isNull;
      }
      const target = parseValueExpr();
      const eq = Boolean(leftVal) === Boolean(target);
      return isNot ? !eq : eq;
    }

    const negated = matchKw('NOT');
    if (matchKw('LIKE')) {
      const pat = parseValueExpr();
      const res = likeMatch(leftVal, pat);
      return negated ? !res : res;
    }
    if (matchKw('IN')) {
      const open = peek();
      if (open?.kind === 'paren' && open.val === '(') consume();
      const list: unknown[] = [];
      while (pos < tokens.length) {
        const next = peek();
        if (next?.kind === 'paren' && next.val === ')') {
          consume();
          break;
        }
        if (next?.kind === 'comma') {
          consume();
          continue;
        }
        list.push(parseValueExpr());
      }
      const matched = list.some((item) => compareVals(leftVal, item, '='));
      return negated ? !matched : matched;
    }
    if (matchKw('BETWEEN')) {
      const lo = parseValueExpr();
      matchKw('AND');
      const hi = parseValueExpr();
      const inRange = compareVals(leftVal, lo, '>=') && compareVals(leftVal, hi, '<=');
      return negated ? !inRange : inRange;
    }

    const opTok = peek();
    if (opTok?.kind === 'op') {
      consume();
      const rightVal = parseValueExpr();
      return compareVals(leftVal, rightVal, opTok.val);
    }

    return Boolean(leftVal);
  };

  return parseOr();
}

function findTopLevelKeyword(sql: string, keywordRegex: RegExp, startFrom = 0): { index: number; match: RegExpMatchArray } | null {
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let depth = 0;

  for (let i = startFrom; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1] ?? '';
    if (inSingle) {
      if (ch === '\\' && next) i++;
      else if (ch === "'" && next === "'") i++;
      else if (ch === "'") inSingle = false;
    } else if (inDouble) {
      if (ch === '\\' && next) i++;
      else if (ch === '"' && next === '"') i++;
      else if (ch === '"') inDouble = false;
    } else if (inBacktick) {
      if (ch === '`') inBacktick = false;
    } else {
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '`') inBacktick = true;
      else if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (depth === 0) {
        const prevCh = i === 0 ? ' ' : sql[i - 1];
        if (!/[a-zA-Z0-9_]/.test(prevCh)) {
          const m = sql.slice(i).match(keywordRegex);
          if (m) return { index: i, match: m };
        }
      }
    }
  }
  return null;
}

function evaluateScalarSelectExpr(expr: string, row: Record<string, unknown>): unknown {
  const clean = expr.trim();
  const strLit = clean.match(/^(['"])([\s\S]*)\1$/);
  if (strLit) return strLit[2];
  if (/^-?\d+(?:\.\d+)?$/.test(clean)) return Number(clean);

  const upperFn = clean.match(/^UPPER\s*\((.+)\)$/i);
  if (upperFn) return String(evaluateScalarSelectExpr(upperFn[1], row) ?? '').toUpperCase();

  const lowerFn = clean.match(/^LOWER\s*\((.+)\)$/i);
  if (lowerFn) return String(evaluateScalarSelectExpr(lowerFn[1], row) ?? '').toLowerCase();

  const lenFn = clean.match(/^(?:LENGTH|CHAR_LENGTH)\s*\((.+)\)$/i);
  if (lenFn) return String(evaluateScalarSelectExpr(lenFn[1], row) ?? '').length;

  const roundFn = clean.match(/^ROUND\s*\((.+)\)$/i);
  if (roundFn) {
    const args = splitTopLevelCommas(roundFn[1]);
    const val = Number(evaluateScalarSelectExpr(args[0], row));
    const dec = args[1] ? Number(evaluateScalarSelectExpr(args[1], row)) : 0;
    const factor = Math.pow(10, dec);
    return Math.round(val * factor) / factor;
  }

  const concatFn = clean.match(/^CONCAT\s*\((.+)\)$/i);
  if (concatFn) {
    return splitTopLevelCommas(concatFn[1])
      .map((a) => String(evaluateScalarSelectExpr(a, row) ?? ''))
      .join('');
  }

  return getRowField(row, clean);
}

function computeAggregateValue(fnName: string, argExpr: string, groupRows: Record<string, unknown>[]): unknown {
  const fn = fnName.toUpperCase();
  if (fn === 'COUNT') {
    const arg = argExpr.trim();
    if (arg === '*') return groupRows.length;
    const distinctMatch = arg.match(/^DISTINCT\s+(.+)$/i);
    if (distinctMatch) {
      const seen = new Set(
        groupRows
          .map((r) => evaluateScalarSelectExpr(distinctMatch[1], r))
          .filter((v) => v !== null && v !== undefined)
      );
      return seen.size;
    }
    return groupRows.filter((r) => {
      const v = evaluateScalarSelectExpr(arg, r);
      return v !== null && v !== undefined;
    }).length;
  }

  const nums = groupRows
    .map((r) => evaluateScalarSelectExpr(argExpr, r))
    .filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)))
    .map(Number);

  if (nums.length === 0) return null;
  if (fn === 'SUM') return Math.round(nums.reduce((a, b) => a + b, 0) * 10000) / 10000;
  if (fn === 'AVG') return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10000) / 10000;
  if (fn === 'MIN') return Math.min(...nums);
  if (fn === 'MAX') return Math.max(...nums);
  return null;
}

export function formatMySqlTable(rows: Record<string, unknown>[]): string {
  if (!rows || rows.length === 0) return 'Empty set (0.00 sec)';
  const cols: string[] = [];
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      if (!cols.includes(k)) cols.push(k);
    }
  }
  if (cols.length === 0) return 'Empty set (0.00 sec)';

  const widths = cols.map((c) => {
    let maxW = c.length;
    for (const r of rows) {
      const valStr = r[c] === null || r[c] === undefined ? 'NULL' : String(r[c]);
      if (valStr.length > maxW) maxW = valStr.length;
    }
    return Math.min(maxW, 42);
  });

  const border = `+${widths.map((w) => '-'.repeat(w + 2)).join('+')}+`;
  const pad = (text: string, w: number) => {
    const trimmed = text.length > w ? text.slice(0, Math.max(1, w - 1)) + '…' : text;
    return trimmed + ' '.repeat(Math.max(0, w - trimmed.length));
  };
  const header = `| ${cols.map((c, idx) => pad(c, widths[idx])).join(' | ')} |`;
  const body = rows.map(
    (r) =>
      `| ${cols
        .map((c, idx) => {
          const valStr = r[c] === null || r[c] === undefined ? 'NULL' : String(r[c]);
          return pad(valStr, widths[idx]);
        })
        .join(' | ')} |`
  );
  return [border, header, border, ...body, border].join('\n');
}

export function executeSqlCommand(
  sqlTables: Record<string, Record<string, unknown>[]>,
  sqlRaw: string
): { success: boolean; rows?: Record<string, unknown>[]; message: string } {
  const sql = normalizeSqlWhitespace(sqlRaw.replace(/;\s*$/, ''));
  if (!sql) return { success: false, message: 'Empty SQL query.' };

  const schemas = getSqlSchemaStore(sqlTables);

  // SHOW DATABASES
  if (/^SHOW\s+DATABASES$/i.test(sql)) {
    const rows = [{ Database: 'javalab_db' }];
    return { success: true, rows, message: '1 row in set (0.00 sec)' };
  }

  // CREATE DATABASE / USE
  if (/^CREATE\s+DATABASE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?[a-zA-Z_]\w*`?$/i.test(sql)) {
    return { success: true, message: 'Query OK, 1 row affected (0.00 sec)' };
  }
  if (/^USE\s+`?[a-zA-Z_]\w*`?$/i.test(sql)) {
    return { success: true, message: 'Database changed' };
  }

  // SHOW TABLES
  if (/^SHOW\s+TABLES$/i.test(sql)) {
    const tables = Object.keys(sqlTables).map((t) => ({
      table_name: t,
      row_count: sqlTables[t].length,
    }));
    return { success: true, rows: tables, message: `${tables.length} row(s) in set (0.00 sec)` };
  }

  // DESC / DESCRIBE / SHOW COLUMNS FROM
  const descMatch = sql.match(/^(?:DESC|DESCRIBE|SHOW\s+(?:FULL\s+)?COLUMNS\s+FROM)\s+(`?[a-zA-Z_]\w*`?)$/i);
  if (descMatch) {
    const tbl = stripIdentTicks(descMatch[1]).toLowerCase();
    const table = sqlTables[tbl];
    if (!table) {
      return { success: false, message: `ERROR 1146 (42S02): Table 'javalab_db.${tbl}' doesn't exist` };
    }
    const recordedSchema = schemas[tbl];
    if (recordedSchema && recordedSchema.length > 0) {
      const fields = recordedSchema.map((c) => ({
        Field: c.name,
        Type: c.type,
        Null: c.nullable ? 'YES' : 'NO',
        Key: c.key,
        Extra: c.autoIncrement ? 'auto_increment' : '',
      }));
      return { success: true, rows: fields, message: `${fields.length} row(s) in set (0.00 sec)` };
    }
    const sample = table[0] || {};
    const fields = Object.keys(sample).map((k) => ({
      Field: k,
      Type: typeof sample[k] === 'number' ? 'DOUBLE / BIGINT' : 'VARCHAR(255)',
      Null: 'YES',
      Key: k === 'id' ? 'PRI' : '',
      Extra: '',
    }));
    return { success: true, rows: fields, message: `${fields.length} row(s) in set (0.00 sec)` };
  }

  // DROP TABLE
  const dropMatch = sql.match(/^DROP\s+TABLE\s+(IF\s+EXISTS\s+)?(`?[a-zA-Z_]\w*`?)$/i);
  if (dropMatch) {
    const ifExists = Boolean(dropMatch[1]);
    const tbl = stripIdentTicks(dropMatch[2]).toLowerCase();
    if (!sqlTables[tbl]) {
      if (ifExists) return { success: true, message: `Query OK, 0 rows affected` };
      return { success: false, message: `ERROR 1051 (42S02): Unknown table '${tbl}'` };
    }
    delete sqlTables[tbl];
    delete schemas[tbl];
    return { success: true, message: `Query OK, 0 rows affected (table '${tbl}' dropped)` };
  }

  // TRUNCATE TABLE
  const truncMatch = sql.match(/^TRUNCATE\s+(?:TABLE\s+)?(`?[a-zA-Z_]\w*`?)$/i);
  if (truncMatch) {
    const tbl = stripIdentTicks(truncMatch[1]).toLowerCase();
    if (!sqlTables[tbl]) {
      return { success: false, message: `ERROR 1146 (42S02): Table '${tbl}' doesn't exist` };
    }
    const count = sqlTables[tbl].length;
    sqlTables[tbl] = [];
    return { success: true, message: `Query OK, ${count} row(s) affected (truncated '${tbl}')` };
  }

  // ALTER TABLE ADD / DROP COLUMN
  const alterAddMatch = sql.match(
    /^ALTER\s+TABLE\s+(`?[a-zA-Z_]\w*`?)\s+ADD\s+(?:COLUMN\s+)?(`?[a-zA-Z_]\w*`?)\s+([a-zA-Z]+(?:\([^)]*\))?.*)$/i
  );
  if (alterAddMatch) {
    const tbl = stripIdentTicks(alterAddMatch[1]).toLowerCase();
    const col = stripIdentTicks(alterAddMatch[2]);
    const typeRaw = alterAddMatch[3].trim();
    if (!sqlTables[tbl]) {
      return { success: false, message: `ERROR 1146 (42S02): Table '${tbl}' doesn't exist` };
    }
    const colType = (typeRaw.match(/^([a-zA-Z]+(?:\([^)]*\))?)/)?.[1] || 'VARCHAR(255)').toUpperCase();
    const list = schemas[tbl] ?? [];
    if (!list.some((c) => c.name.toLowerCase() === col.toLowerCase())) {
      list.push({
        name: col,
        type: colType,
        nullable: !/\bNOT\s+NULL\b/i.test(typeRaw),
        key: '',
        autoIncrement: false,
      });
      schemas[tbl] = list;
    }
    for (const r of sqlTables[tbl]) {
      if (!(col in r)) r[col] = null;
    }
    return { success: true, message: `Query OK, column '${col}' added to '${tbl}'.` };
  }

  const alterDropMatch = sql.match(
    /^ALTER\s+TABLE\s+(`?[a-zA-Z_]\w*`?)\s+DROP\s+(?:COLUMN\s+)?(`?[a-zA-Z_]\w*`?)$/i
  );
  if (alterDropMatch) {
    const tbl = stripIdentTicks(alterDropMatch[1]).toLowerCase();
    const col = stripIdentTicks(alterDropMatch[2]);
    if (!sqlTables[tbl]) {
      return { success: false, message: `ERROR 1146 (42S02): Table '${tbl}' doesn't exist` };
    }
    if (schemas[tbl]) {
      schemas[tbl] = schemas[tbl].filter((c) => c.name.toLowerCase() !== col.toLowerCase());
    }
    for (const r of sqlTables[tbl]) {
      delete r[col];
    }
    return { success: true, message: `Query OK, column '${col}' dropped from '${tbl}'.` };
  }

  // CREATE TABLE
  const createMatch = sql.match(
    /^CREATE\s+TABLE\s+(IF\s+NOT\s+EXISTS\s+)?(`?[a-zA-Z_]\w*`?)\s*(?:\(([\s\S]*)\))?$/i
  );
  if (createMatch) {
    const ifNotExists = Boolean(createMatch[1]);
    const tbl = stripIdentTicks(createMatch[2]).toLowerCase();
    const colsBody = createMatch[3] || '';
    if (sqlTables[tbl] && !ifNotExists) {
      return { success: false, message: `ERROR 1050 (42S01): Table '${tbl}' already exists` };
    }
    if (!sqlTables[tbl]) sqlTables[tbl] = [];
    if (colsBody.trim()) {
      const parsedCols: SqlColumnSchema[] = [];
      for (const def of splitTopLevelCommas(colsBody)) {
        const d = def.trim();
        if (!d || /^(?:PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|KEY|INDEX|CONSTRAINT)\b/i.test(d)) {
          const pkConstraint = d.match(/^PRIMARY\s+KEY\s*\(\s*(`?[a-zA-Z_]\w*`?)/i);
          if (pkConstraint) {
            const pkCol = stripIdentTicks(pkConstraint[1]).toLowerCase();
            const found = parsedCols.find((c) => c.name.toLowerCase() === pkCol);
            if (found) found.key = 'PRI';
          }
          continue;
        }
        const m = d.match(/^(`?[a-zA-Z_]\w*`?)\s+([a-zA-Z]+(?:\s*\([^)]+\))?)([\s\S]*)$/i);
        if (m) {
          const colName = stripIdentTicks(m[1]);
          const colType = m[2].replace(/\s+/g, '').toUpperCase();
          const rest = m[3] || '';
          const isPk = /\bPRIMARY\s+KEY\b/i.test(rest);
          parsedCols.push({
            name: colName,
            type: colType,
            nullable: !/\bNOT\s+NULL\b/i.test(rest) && !isPk,
            key: isPk ? 'PRI' : '',
            autoIncrement: /\bAUTO_INCREMENT\b/i.test(rest),
          });
        }
      }
      if (parsedCols.length > 0) {
        schemas[tbl] = parsedCols;
      }
    }
    return { success: true, message: `Query OK, 0 rows affected (table '${tbl}' ready)` };
  }

  // INSERT INTO
  const insertMatch = sql.match(
    /^INSERT\s+INTO\s+(`?[a-zA-Z_]\w*`?)(?:\s*\(([^)]+)\))?\s*VALUES\s*([\s\S]+)$/i
  );
  if (insertMatch) {
    const tbl = stripIdentTicks(insertMatch[1]).toLowerCase();
    if (!sqlTables[tbl]) {
      return { success: false, message: `ERROR 1146 (42S02): Table 'javalab_db.${tbl}' doesn't exist` };
    }
    const explicitCols = insertMatch[2]
      ? splitTopLevelCommas(insertMatch[2]).map(stripIdentTicks)
      : null;

    let tuples: string[][];
    try {
      tuples = splitTupleValues(insertMatch[3]);
    } catch (e) {
      return {
        success: false,
        message: `ERROR 1064 (42000): SQL syntax error in VALUES clause — ${e instanceof Error ? e.message : 'invalid tuple'}`,
      };
    }

    if (tuples.length === 0) {
      return { success: false, message: 'ERROR 1064 (42000): No rows provided in VALUES (...).' };
    }

    const tableSchema = schemas[tbl] || [];
    let nextId = sqlTables[tbl].reduce((m, r) => Math.max(m, Number(r.id || 0)), 0) + 1;
    let inserted = 0;

    for (const tuple of tuples) {
      let cols = explicitCols;
      if (!cols) {
        if (tableSchema.length === 0) {
          return {
            success: false,
            message: `ERROR 1136: Specify column names like INSERT INTO ${tbl} (col1, col2) VALUES (...)`,
          };
        }
        if (tuple.length === tableSchema.length) {
          cols = tableSchema.map((c) => c.name);
        } else {
          const nonAuto = tableSchema.filter((c) => !c.autoIncrement).map((c) => c.name);
          if (tuple.length === nonAuto.length) {
            cols = nonAuto;
          } else {
            return {
              success: false,
              message: `ERROR 1136 (21S01): Column count doesn't match value count (${tuple.length} values provided for '${tbl}')`,
            };
          }
        }
      } else if (tuple.length !== cols.length) {
        return {
          success: false,
          message: `ERROR 1136 (21S01): Column count (${cols.length}) doesn't match value count (${tuple.length})`,
        };
      }

      const row: Record<string, unknown> = {};
      if (tableSchema.some((c) => c.name === 'id') || !cols.includes('id')) {
        row.id = nextId;
      }

      for (let idx = 0; idx < cols.length; idx++) {
        const colName = cols[idx];
        const parsed = unquoteSqlLiteral(tuple[idx]);
        if (parsed.hasBacktickError) {
          return {
            success: false,
            message: `ERROR 1064 (42000): Found backticks (${tuple[idx]}) inside VALUES(...). In MySQL, use single quotes ('text') for strings or plain numbers (3.95) — backticks are only for table/column names.`,
          };
        }
        if (colName === 'id' && (parsed.value === null || parsed.value === undefined)) {
          row.id = nextId;
        } else {
          row[colName] = parsed.value;
        }
      }

      if (typeof row.id === 'number') {
        nextId = Math.max(nextId + 1, row.id + 1);
      } else {
        nextId++;
      }
      sqlTables[tbl].push(row);
      inserted++;
    }

    return {
      success: true,
      message: `Query OK, ${inserted} row(s) affected (last id=${nextId - 1}).`,
    };
  }

  // UPDATE
  const updateMatch = sql.match(/^UPDATE\s+(`?[a-zA-Z_]\w*`?)\s+SET\s+([\s\S]+)$/i);
  if (updateMatch) {
    const tbl = stripIdentTicks(updateMatch[1]).toLowerCase();
    const table = sqlTables[tbl];
    if (!table) {
      return { success: false, message: `ERROR 1146 (42S02): Table 'javalab_db.${tbl}' doesn't exist` };
    }
    const rest = updateMatch[2];
    const whereSplit = findTopLevelKeyword(rest, /^WHERE\b/i);
    const setPart = whereSplit ? rest.slice(0, whereSplit.index).trim() : rest.trim();
    const whereClause = whereSplit ? rest.slice(whereSplit.index + whereSplit.match[0].length).trim() : '';

    const assignParts = splitTopLevelCommas(setPart);
    const assignments: { col: string; rawExpr: string; literal?: unknown }[] = [];
    for (const part of assignParts) {
      const eq = part.indexOf('=');
      if (eq === -1) {
        return { success: false, message: `ERROR 1064 (42000): Invalid SET clause near '${part}'` };
      }
      const col = stripIdentTicks(part.slice(0, eq));
      const rawExpr = part.slice(eq + 1).trim();
      const lit = unquoteSqlLiteral(rawExpr);
      if (lit.hasBacktickError) {
        return {
          success: false,
          message: `ERROR 1064 (42000): Found backticks (${rawExpr}) in SET value. Use single quotes ('text') or plain numbers.`,
        };
      }
      assignments.push({ col, rawExpr, literal: lit.value });
    }

    let updated = 0;
    try {
      for (const row of table) {
        if (!whereClause || evaluateWhereClause(whereClause, row)) {
          for (const a of assignments) {
            const arithMatch = a.rawExpr.match(/^(`?[a-zA-Z_]\w*`?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);
            if (arithMatch) {
              const cur = Number(getRowField(row, stripIdentTicks(arithMatch[1])) ?? 0);
              const delta = Number(arithMatch[3]);
              row[a.col] =
                arithMatch[2] === '+'
                  ? cur + delta
                  : arithMatch[2] === '-'
                  ? cur - delta
                  : arithMatch[2] === '*'
                  ? cur * delta
                  : delta !== 0
                  ? cur / delta
                  : cur;
            } else {
              row[a.col] = a.literal;
            }
          }
          updated++;
        }
      }
    } catch (e) {
      return {
        success: false,
        message: `ERROR 1064 (42000): Invalid WHERE clause — ${e instanceof Error ? e.message : 'syntax error'}`,
      };
    }
    return { success: true, message: `Query OK, ${updated} row(s) affected (${updated} changed).` };
  }

  // DELETE
  const deleteMatch = sql.match(/^DELETE\s+FROM\s+(`?[a-zA-Z_]\w*`?)([\s\S]*)$/i);
  if (deleteMatch) {
    const tbl = stripIdentTicks(deleteMatch[1]).toLowerCase();
    const table = sqlTables[tbl];
    if (!table) {
      return { success: false, message: `ERROR 1146 (42S02): Table 'javalab_db.${tbl}' doesn't exist` };
    }
    const rest = deleteMatch[2].trim();
    if (!rest) {
      const count = table.length;
      sqlTables[tbl] = [];
      return { success: true, message: `Query OK, ${count} row(s) affected (deleted).` };
    }
    const whereMatch = rest.match(/^WHERE\s+([\s\S]+)$/i);
    if (!whereMatch) {
      return { success: false, message: `ERROR 1064 (42000): Syntax error near '${rest.slice(0, 30)}'` };
    }
    const before = table.length;
    try {
      sqlTables[tbl] = table.filter((r) => !evaluateWhereClause(whereMatch[1], r));
    } catch (e) {
      return {
        success: false,
        message: `ERROR 1064 (42000): Invalid WHERE clause — ${e instanceof Error ? e.message : 'syntax error'}`,
      };
    }
    return {
      success: true,
      message: `Query OK, ${before - sqlTables[tbl].length} row(s) affected (deleted).`,
    };
  }

  // SELECT
  const selectStart = sql.match(/^SELECT\s+(DISTINCT\s+)?([\s\S]+)$/i);
  if (selectStart) {
    const isDistinct = Boolean(selectStart[1]);
    const body = selectStart[2];
    const fromSplit = findTopLevelKeyword(body, /^FROM\b/i);

    // SELECT without FROM (e.g. SELECT 1 + 1, SELECT DATABASE(), SELECT VERSION())
    if (!fromSplit) {
      const exprs = splitTopLevelCommas(body);
      const row: Record<string, unknown> = {};
      for (const item of exprs) {
        const asMatch = item.match(/^([\s\S]+?)\s+AS\s+(`?[a-zA-Z_]\w*`?|'[^']+'|"[^"]+")$/i);
        const rawExpr = asMatch ? asMatch[1].trim() : item.trim();
        const alias = asMatch ? stripIdentTicks(asMatch[2]).replace(/^['"]|['"]$/g, '') : rawExpr;
        if (/^DATABASE\s*\(\s*\)$/i.test(rawExpr)) row[alias] = 'javalab_db';
        else if (/^VERSION\s*\(\s*\)$/i.test(rawExpr)) row[alias] = '8.0.36-JavaLab';
        else row[alias] = evaluateScalarSelectExpr(rawExpr, {});
      }
      return { success: true, rows: [row], message: '1 row in set (0.00 sec)' };
    }

    const colsRaw = body.slice(0, fromSplit.index).trim();
    const afterFrom = body.slice(fromSplit.index + fromSplit.match[0].length).trim();

    // Locate tail clauses: WHERE, GROUP BY, HAVING, ORDER BY, LIMIT
    const wherePos = findTopLevelKeyword(afterFrom, /^WHERE\b/i);
    const groupPos = findTopLevelKeyword(afterFrom, /^GROUP\s+BY\b/i);
    const havingPos = findTopLevelKeyword(afterFrom, /^HAVING\b/i);
    const orderPos = findTopLevelKeyword(afterFrom, /^ORDER\s+BY\b/i);
    const limitPos = findTopLevelKeyword(afterFrom, /^LIMIT\b/i);

    const cutIndices = [wherePos, groupPos, havingPos, orderPos, limitPos]
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .map((x) => x.index)
      .sort((a, b) => a - b);

    const fromEnd = cutIndices[0] ?? afterFrom.length;
    const fromClause = afterFrom.slice(0, fromEnd).trim();

    const extractClause = (posObj: NonNullable<typeof wherePos> | null) => {
      if (!posObj) return '';
      const start = posObj.index + posObj.match[0].length;
      const nextCut = cutIndices.find((c) => c > posObj.index) ?? afterFrom.length;
      return afterFrom.slice(start, nextCut).trim();
    };

    const whereClause = extractClause(wherePos);
    const groupByClause = extractClause(groupPos);
    const havingClause = extractClause(havingPos);
    const orderByClause = extractClause(orderPos);
    const limitClause = extractClause(limitPos);

    // Parse FROM table + optional JOINs
    const joinMatches = [...fromClause.matchAll(/\b((?:INNER|LEFT(?:\s+OUTER)?)\s+)?JOIN\b/gi)];
    const basePart = (joinMatches.length > 0 ? fromClause.slice(0, joinMatches[0].index) : fromClause).trim();
    const baseMatch = basePart.match(/^(`?[a-zA-Z_]\w*`?)(?:\s+(?:AS\s+)?(`?[a-zA-Z_]\w*`?))?$/i);
    if (!baseMatch) {
      return { success: false, message: `ERROR 1064 (42000): Invalid FROM clause near '${basePart}'` };
    }
    const baseTbl = stripIdentTicks(baseMatch[1]).toLowerCase();
    const baseAlias = baseMatch[2] ? stripIdentTicks(baseMatch[2]) : baseTbl;
    if (!sqlTables[baseTbl]) {
      return { success: false, message: `ERROR 1146 (42S02): Table 'javalab_db.${baseTbl}' doesn't exist` };
    }

    const prefixRow = (r: Record<string, unknown>, alias: string): Record<string, unknown> => {
      const copy: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(r)) {
        copy[k] = v;
        copy[`${alias}.${k}`] = v;
      }
      return copy;
    };

    let workingRows: Record<string, unknown>[] = sqlTables[baseTbl].map((r) => prefixRow(r, baseAlias));
    const involvedSchemaCols: { alias: string; col: string }[] = [];
    for (const c of schemas[baseTbl] || Object.keys(sqlTables[baseTbl][0] || {}).map((name) => ({ name }))) {
      involvedSchemaCols.push({ alias: baseAlias, col: c.name });
    }

    // Apply JOINs
    for (let j = 0; j < joinMatches.length; j++) {
      const jm = joinMatches[j];
      const isLeft = /LEFT/i.test(jm[0]);
      const start = (jm.index ?? 0) + jm[0].length;
      const end = j + 1 < joinMatches.length ? (joinMatches[j + 1].index ?? fromClause.length) : fromClause.length;
      const joinSegment = fromClause.slice(start, end).trim();
      const onSplit = findTopLevelKeyword(joinSegment, /^ON\b/i);
      const tblPart = (onSplit ? joinSegment.slice(0, onSplit.index) : joinSegment).trim();
      const onExpr = onSplit ? joinSegment.slice(onSplit.index + onSplit.match[0].length).trim() : '';

      const jmTbl = tblPart.match(/^(`?[a-zA-Z_]\w*`?)(?:\s+(?:AS\s+)?(`?[a-zA-Z_]\w*`?))?$/i);
      if (!jmTbl) {
        return { success: false, message: `ERROR 1064 (42000): Invalid JOIN near '${tblPart}'` };
      }
      const joinTbl = stripIdentTicks(jmTbl[1]).toLowerCase();
      const joinAlias = jmTbl[2] ? stripIdentTicks(jmTbl[2]) : joinTbl;
      if (!sqlTables[joinTbl]) {
        return { success: false, message: `ERROR 1146 (42S02): Table 'javalab_db.${joinTbl}' doesn't exist` };
      }

      const rightSchemaCols = schemas[joinTbl] || Object.keys(sqlTables[joinTbl][0] || {}).map((name) => ({ name }));
      for (const c of rightSchemaCols) {
        involvedSchemaCols.push({ alias: joinAlias, col: c.name });
      }

      const nextRows: Record<string, unknown>[] = [];
      for (const leftRow of workingRows) {
        let matchedAny = false;
        for (const rRaw of sqlTables[joinTbl]) {
          const combined: Record<string, unknown> = { ...leftRow };
          for (const [k, v] of Object.entries(rRaw)) {
            if (!(k in combined)) combined[k] = v;
            combined[`${joinAlias}.${k}`] = v;
          }
          if (!onExpr || evaluateWhereClause(onExpr, combined)) {
            nextRows.push(combined);
            matchedAny = true;
          }
        }
        if (isLeft && !matchedAny) {
          const combined: Record<string, unknown> = { ...leftRow };
          for (const c of rightSchemaCols) {
            if (!(c.name in combined)) combined[c.name] = null;
            combined[`${joinAlias}.${c.name}`] = null;
          }
          nextRows.push(combined);
        }
      }
      workingRows = nextRows;
    }

    // Apply WHERE
    if (whereClause) {
      try {
        workingRows = workingRows.filter((r) => evaluateWhereClause(whereClause, r));
      } catch (e) {
        return {
          success: false,
          message: `ERROR 1064 (42000): Invalid WHERE clause — ${e instanceof Error ? e.message : 'syntax error'}`,
        };
      }
    }

    const colItems = colsRaw === '*' ? [] : splitTopLevelCommas(colsRaw);
    const aggPattern = /^(COUNT|SUM|AVG|MIN|MAX)\s*\(([\s\S]+)\)$/i;
    const hasAggregates = colItems.some((item) => {
      const withoutAlias = item.replace(/\s+AS\s+(?:`?[a-zA-Z_]\w*`?|'[^']+'|"[^"]+")$/i, '').trim();
      return aggPattern.test(withoutAlias);
    });

    let resultRows: Record<string, unknown>[] = [];

    if (groupByClause || hasAggregates) {
      const groupKeys = groupByClause ? splitTopLevelCommas(groupByClause).map((g) => g.trim()) : [];
      const groups = new Map<string, Record<string, unknown>[]>();
      if (groupKeys.length === 0) {
        groups.set('__all__', workingRows);
      } else {
        for (const r of workingRows) {
          const keyVals = groupKeys.map((k) => String(evaluateScalarSelectExpr(k, r) ?? 'NULL'));
          const mapKey = JSON.stringify(keyVals);
          const arr = groups.get(mapKey) ?? [];
          arr.push(r);
          groups.set(mapKey, arr);
        }
      }

      for (const groupRows of groups.values()) {
        if (groupRows.length === 0 && groupKeys.length > 0) continue;
        const outRow: Record<string, unknown> = {};
        const sampleRow = groupRows[0] ?? {};
        for (const item of colItems) {
          const asMatch = item.match(/^([\s\S]+?)\s+AS\s+(`?[a-zA-Z_]\w*`?|'[^']+'|"[^"]+")$/i);
          const rawExpr = asMatch ? asMatch[1].trim() : item.trim();
          const label = asMatch
            ? stripIdentTicks(asMatch[2]).replace(/^['"]|['"]$/g, '')
            : rawExpr === 'COUNT(*)' || /^COUNT\(\s*\*\s*\)$/i.test(rawExpr)
            ? 'count'
            : rawExpr;
          const aggM = rawExpr.match(aggPattern);
          if (aggM) {
            outRow[label] = computeAggregateValue(aggM[1], aggM[2], groupRows);
          } else {
            outRow[label] = evaluateScalarSelectExpr(rawExpr, sampleRow);
          }
        }
        if (!havingClause || evaluateWhereClause(havingClause, outRow)) {
          resultRows.push(outRow);
        }
      }
    } else if (colsRaw === '*') {
      resultRows = workingRows.map((r) => {
        const clean: Record<string, unknown> = {};
        if (joinMatches.length === 0) {
          for (const [k, v] of Object.entries(r)) {
            if (!k.includes('.')) clean[k] = v;
          }
        } else {
          for (const { alias, col } of involvedSchemaCols) {
            const key = col in clean ? `${alias}.${col}` : col;
            clean[key] = `${alias}.${col}` in r ? r[`${alias}.${col}`] : r[col];
          }
          if (Object.keys(clean).length === 0) {
            for (const [k, v] of Object.entries(r)) {
              if (!k.includes('.')) clean[k] = v;
            }
          }
        }
        return clean;
      });
    } else {
      resultRows = workingRows.map((r) => {
        const proj: Record<string, unknown> = {};
        for (const item of colItems) {
          const starAliasMatch = item.trim().match(/^(`?[a-zA-Z_]\w*`?)\.\*$/);
          if (starAliasMatch) {
            const targetAlias = stripIdentTicks(starAliasMatch[1]);
            for (const [k, v] of Object.entries(r)) {
              if (k.startsWith(`${targetAlias}.`)) {
                const bare = k.slice(targetAlias.length + 1);
                proj[bare in proj ? k : bare] = v;
              }
            }
            continue;
          }
          const asMatch = item.match(/^([\s\S]+?)\s+AS\s+(`?[a-zA-Z_]\w*`?|'[^']+'|"[^"]+")$/i);
          const rawExpr = asMatch ? asMatch[1].trim() : item.trim();
          const label = asMatch
            ? stripIdentTicks(asMatch[2]).replace(/^['"]|['"]$/g, '')
            : stripIdentTicks(rawExpr.includes('.') ? rawExpr.split('.').pop() || rawExpr : rawExpr);
          proj[label] = evaluateScalarSelectExpr(rawExpr, r);
        }
        return proj;
      });
    }

    // Apply DISTINCT
    if (isDistinct) {
      const seen = new Set<string>();
      resultRows = resultRows.filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    // Apply ORDER BY (multi-column)
    if (orderByClause) {
      const specs = splitTopLevelCommas(orderByClause).map((part) => {
        const m = part.trim().match(/^([\s\S]+?)(?:\s+(ASC|DESC))?$/i);
        return {
          col: stripIdentTicks(m?.[1] || part),
          dir: (m?.[2] || 'ASC').toUpperCase(),
        };
      });
      resultRows.sort((a, b) => {
        for (const sp of specs) {
          const av = getRowField(a, sp.col);
          const bv = getRowField(b, sp.col);
          let cmp = 0;
          if (av === bv) cmp = 0;
          else if (av === null || av === undefined) cmp = -1;
          else if (bv === null || bv === undefined) cmp = 1;
          else if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv;
          else cmp = String(av).localeCompare(String(bv));
          if (cmp !== 0) return sp.dir === 'DESC' ? -cmp : cmp;
        }
        return 0;
      });
    }

    // Apply LIMIT [offset,] count [OFFSET offset]
    if (limitClause) {
      const offsetSyntax = limitClause.match(/^(\d+)\s+OFFSET\s+(\d+)$/i);
      const commaSyntax = limitClause.match(/^(\d+)\s*,\s*(\d+)$/);
      const singleSyntax = limitClause.match(/^(\d+)$/);
      if (offsetSyntax) {
        const count = Number(offsetSyntax[1]);
        const offset = Number(offsetSyntax[2]);
        resultRows = resultRows.slice(offset, offset + count);
      } else if (commaSyntax) {
        const offset = Number(commaSyntax[1]);
        const count = Number(commaSyntax[2]);
        resultRows = resultRows.slice(offset, offset + count);
      } else if (singleSyntax) {
        resultRows = resultRows.slice(0, Number(singleSyntax[1]));
      }
    }

    return {
      success: true,
      rows: resultRows,
      message: `${resultRows.length} row(s) in set (0.00 sec)`,
    };
  }

  return {
    success: false,
    message: `ERROR 1064 (42000): You have an error in your SQL syntax near '${sql.slice(0, 32)}'. Try SHOW TABLES; or SELECT * FROM students;`,
  };
}

function orderSqlFilesForExecution(files: ProjectFile[]): ProjectFile[] {
  const sqlFiles = files.filter((f) => f.language === 'sql');
  const rank = (name: string) => {
    const lower = name.toLowerCase();
    if (lower === 'schema.sql' || lower === 'init.sql') return 0;
    if (lower === 'data.sql' || lower === 'seed.sql') return 1;
    return 2;
  };
  return [...sqlFiles].sort((a, b) => rank(a.name) - rank(b.name));
}

export function runSqlWorkspace(files: ProjectFile[]): ExecutionResult {
  const start = Date.now();
  const orderedFiles = orderSqlFilesForExecution(files);
  if (orderedFiles.length === 0) {
    return {
      success: false,
      stdout: '',
      stderr: 'No .sql files found in the workspace.',
      diagnostics: [],
      compileTimeMs: 0,
      runTimeMs: Date.now() - start,
    };
  }

  const tables = createDefaultSqlTables();
  const outputSections: string[] = [];
  let executedCount = 0;

  for (const file of orderedFiles) {
    const statements = splitSqlStatements(file.content);
    for (const stmt of statements) {
      executedCount++;
      const res = executeSqlCommand(tables, stmt.sql);
      if (!res.success) {
        const diagnostic: DiagnosticItem = {
          file: file.name,
          line: stmt.line,
          column: 1,
          severity: 'error',
          message: res.message,
          suggestion: 'Check SQL keywords, table/column names, and use single quotes for strings.',
        };
        return {
          success: false,
          stdout: outputSections.join('\n\n'),
          stderr: `[${file.name}:${stmt.line}] ${res.message}`,
          diagnostics: [diagnostic],
          compileTimeMs: 0,
          runTimeMs: Date.now() - start,
          suggestions: [diagnostic.suggestion || 'Check your SQL syntax.'],
        };
      }
      // Show output for user files (or non-boilerplate statements)
      if (!file.readOnly) {
        if (res.rows) {
          outputSections.push(`${formatMySqlTable(res.rows)}\n${res.message}`);
        } else {
          outputSections.push(res.message);
        }
      }
    }
  }

  if (executedCount === 0) {
    return {
      success: false,
      stdout: '',
      stderr: 'No executable SQL statements found. Write a query like SELECT * FROM students; and click Run SQL.',
      diagnostics: [],
      compileTimeMs: 0,
      runTimeMs: Date.now() - start,
    };
  }

  return {
    success: true,
    stdout:
      outputSections.join('\n\n') ||
      `Executed ${executedCount} SQL statement(s) successfully.`,
    stderr: '',
    diagnostics: [],
    compileTimeMs: 0,
    runTimeMs: Date.now() - start,
  };
}

export function runTestSuite(
  workspaceKey: string,
  mode: 'java' | 'spring-boot' | 'http-concept' | 'sql',
  files: ProjectFile[],
  testCases: TestCaseSpec[]
): ExecutionResult {
  const start = Date.now();
  const { diagnostics, stderr } = validateJavaSyntax(files);
  if (diagnostics.length > 0) {
    return {
      success: false,
      stdout: '',
      stderr,
      diagnostics,
      compileTimeMs: Date.now() - start,
      runTimeMs: 0,
      testResults: testCases.map((tc) => ({
        id: tc.id,
        name: tc.name,
        hidden: Boolean(tc.hidden),
        passed: false,
        expected: 'Clean compilation',
        actual: 'Compilation failed',
        error: diagnostics[0]?.message,
      })),
      suggestions: diagnostics.map((d) => d.suggestion).filter(Boolean) as string[],
    };
  }

  const results: TestCaseResult[] = [];

  if (mode === 'java') {
    for (const tc of testCases) {
      const execRes = runStandaloneJava(files, tc.stdin || '');
      if (!execRes.success) {
        results.push({
          id: tc.id,
          name: tc.name,
          hidden: Boolean(tc.hidden),
          passed: false,
          expected: (tc.expectedContains || []).join(' | '),
          actual: execRes.stderr || execRes.stdout,
          error: execRes.stderr,
        });
        continue;
      }
      const out = execRes.stdout.trim();
      const missing = (tc.expectedContains || []).filter((sub) => !out.includes(sub));
      results.push({
        id: tc.id,
        name: tc.name,
        hidden: Boolean(tc.hidden),
        passed: missing.length === 0,
        expected: (tc.expectedContains || []).join(', '),
        actual: out || '(empty output)',
        error: missing.length > 0 ? `Missing expected output: ${missing.join(', ')}` : undefined,
      });
    }
  } else if (mode === 'sql') {
    const orderedSqlFiles = orderSqlFilesForExecution(files);
    const tables = createDefaultSqlTables();
    const allSelectPayloads: string[] = [];
    let lastRes: { success: boolean; rows?: Record<string, unknown>[]; message: string } = {
      success: false,
      message: 'No SQL queries found',
    };
    let failedDiagnostic: DiagnosticItem | null = null;
    const tableBlocks: string[] = [];

    for (const file of orderedSqlFiles) {
      const statements = splitSqlStatements(file.content);
      for (const stmt of statements) {
        const res = executeSqlCommand(tables, stmt.sql);
        lastRes = res;
        if (!res.success) {
          failedDiagnostic = {
            file: file.name,
            line: stmt.line,
            column: 1,
            severity: 'error',
            message: res.message,
            suggestion: 'Fix the SQL syntax error and re-run mvn test.',
          };
          break;
        }
        if (res.rows) {
          allSelectPayloads.push(JSON.stringify(res.rows));
          if (!file.readOnly) {
            tableBlocks.push(`${formatMySqlTable(res.rows)}\n${res.message}`);
          }
        }
      }
      if (failedDiagnostic) break;
    }

    if (failedDiagnostic) {
      return {
        success: false,
        stdout: tableBlocks.join('\n\n'),
        stderr: `[${failedDiagnostic.file}:${failedDiagnostic.line}] ${failedDiagnostic.message}`,
        diagnostics: [failedDiagnostic],
        compileTimeMs: 0,
        runTimeMs: Date.now() - start,
        testResults: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          hidden: Boolean(tc.hidden),
          passed: false,
          expected: (tc.expectedContains || []).join(', '),
          actual: failedDiagnostic!.message,
          error: failedDiagnostic!.message,
        })),
        suggestions: [failedDiagnostic.suggestion || 'Check your SQL syntax.'],
      };
    }

    const lastPayload = JSON.stringify(lastRes.rows ?? lastRes.message);
    const combinedSelects = allSelectPayloads.join('\n') || lastPayload;
    for (const tc of testCases) {
      const targetText =
        allSelectPayloads.length > 0 && lastRes.rows
          ? lastPayload
          : combinedSelects;
      const missing = (tc.expectedContains || []).filter((sub) => !targetText.includes(sub));
      const matchedAnywhere =
        missing.length === 0 ||
        (tc.expectedContains || []).every((sub) => combinedSelects.includes(sub));

      results.push({
        id: tc.id,
        name: tc.name,
        hidden: Boolean(tc.hidden),
        passed: lastRes.success && matchedAnywhere,
        expected: (tc.expectedContains || []).join(', '),
        actual: targetText,
        error: !lastRes.success
          ? lastRes.message
          : !matchedAnywhere
          ? `Expected result to contain: ${missing.join(', ')}`
          : undefined,
      });
    }
  } else {
    // Spring Boot test suite: spin up isolated test runtime
    const testKey = `${workspaceKey}__test`;
    const bootRes = startSpringBootServer(testKey, files);
    if (!bootRes.success) {
      return {
        ...bootRes,
        testResults: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          hidden: Boolean(tc.hidden),
          passed: false,
          expected: 'Spring Boot context loads',
          actual: 'Application failed to start',
          error: bootRes.stderr,
        })),
      };
    }

    for (const tc of testCases) {
      if (tc.type === 'http' && tc.endpoint) {
        let multipartPayload: MultipartPayload | undefined;
        if (tc.multipart) {
          const field = tc.multipart.fileField || 'file';
          const buf = Buffer.from(tc.multipart.content ?? '', 'utf8');
          multipartPayload = {
            files: {
              [field]: {
                fieldName: field,
                originalFilename: tc.multipart.fileName,
                contentType: tc.multipart.contentType || 'text/plain',
                size: buf.length,
                buffer: buf,
              },
            },
            fields: { ...(tc.multipart.fields || {}) },
          };
        }
        const res = invokeSpringBootEndpoint(
          testKey,
          tc.method || 'GET',
          tc.endpoint,
          tc.body,
          tc.headers,
          multipartPayload
        );
        const statusOk = tc.expectedStatus ? res.status === tc.expectedStatus : res.status >= 200 && res.status < 300;
        const bodyStr = Buffer.isBuffer(res.body)
          ? res.body.toString('utf8')
          : typeof res.body === 'string'
          ? res.body
          : JSON.stringify(res.body);
        const missing = (tc.expectedContains || []).filter((sub) => !bodyStr.includes(sub));

        let jsonMatchOk = true;
        if (tc.expectedJsonMatch && typeof res.body === 'object' && res.body !== null && !Buffer.isBuffer(res.body)) {
          for (const [k, v] of Object.entries(tc.expectedJsonMatch)) {
            if ((res.body as Record<string, unknown>)[k] !== v) jsonMatchOk = false;
          }
        } else if (tc.expectedJsonMatch) {
          jsonMatchOk = false;
        }

        let headersOk = true;
        if (tc.expectedHeaders) {
          const actualHeaders = res.headers || {};
          for (const [hk, hv] of Object.entries(tc.expectedHeaders)) {
            const matchKey = Object.keys(actualHeaders).find((k) => k.toLowerCase() === hk.toLowerCase());
            if (!matchKey || !actualHeaders[matchKey].includes(hv)) {
              headersOk = false;
            }
          }
        }

        const passed = statusOk && missing.length === 0 && jsonMatchOk && headersOk;
        results.push({
          id: tc.id,
          name: tc.name,
          hidden: Boolean(tc.hidden),
          passed,
          expected: `HTTP ${tc.expectedStatus ?? 200}${tc.expectedContains ? ` containing ${tc.expectedContains.join(', ')}` : ''}`,
          actual: `HTTP ${res.status} ${bodyStr.slice(0, 140)}`,
          error: !passed
            ? !statusOk
              ? `Expected status ${tc.expectedStatus ?? 200} but got ${res.status}`
              : !headersOk
              ? `Expected response headers ${JSON.stringify(tc.expectedHeaders)} did not match`
              : `Response body did not match expected output`
            : undefined,
        });
      }
    }
    stopSpringBootServer(testKey);
  }

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = passedCount === results.length && results.length > 0;
  const summaryLines = [
    '-------------------------------------------------------',
    ' T E S T S',
    '-------------------------------------------------------',
    ...results.map(
      (r) =>
        `${r.passed ? '[PASS]' : '[FAIL]'} ${r.hidden ? '[Hidden Test] ' : ''}${r.name}${r.error ? ` — ${r.error}` : ''}`
    ),
    '',
    `Tests run: ${results.length}, Passed: ${passedCount}, Failures: ${results.length - passedCount}`,
    allPassed ? 'BUILD SUCCESS' : 'BUILD FAILURE',
  ];

  return {
    success: allPassed,
    stdout: summaryLines.join('\n'),
    stderr: allPassed ? '' : 'One or more test assertions failed. Inspect test results for details.',
    diagnostics: [],
    compileTimeMs: 42,
    runTimeMs: Date.now() - start,
    testResults: results,
    suggestions: allPassed
      ? []
      : results
          .filter((r) => !r.passed && !r.hidden && r.error)
          .map((r) => r.error as string),
  };
}
