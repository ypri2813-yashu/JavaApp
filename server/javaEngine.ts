import vm from 'node:vm';
import crypto from 'node:crypto';
import type {
  DiagnosticItem,
  ExecutionResult,
  ProjectFile,
  TestCaseResult,
  TestCaseSpec,
} from '../src/types/ide.ts';

interface ParsedRoute {
  httpMethod: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  fullPath: string;
  methodName: string;
  params: {
    kind: 'path' | 'query' | 'body' | 'header' | 'other';
    name: string;
    type: string;
    required: boolean;
    defaultValue?: string;
    validate?: boolean;
  }[];
  responseStatus?: number;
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
  basePath: string;
  routes: ParsedRoute[];
  autowiredFields: { fieldName: string; typeName: string }[];
  constructorDeps: { paramName: string; typeName: string }[];
  fields: { name: string; type: string; annotations: string[] }[];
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
    route: ParsedRoute;
  }[];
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
        trimmed.startsWith('public class ') ||
        trimmed.startsWith('class ') ||
        trimmed.startsWith('interface ') ||
        trimmed.startsWith('public interface ') ||
        trimmed.startsWith('abstract class ') ||
        trimmed.startsWith('public abstract class ') ||
        trimmed.endsWith('{') ||
        trimmed.endsWith('}') ||
        trimmed.endsWith(';') ||
        trimmed.endsWith(',') ||
        trimmed.endsWith(':')
      ) {
        continue;
      }
      // Control structures or method headers without body on same line
      if (
        /^(if|else|for|while|switch|try|catch|finally|do)\b/.test(trimmed) ||
        /\)\s*$/.test(trimmed) &&
          /^(public|private|protected|static|void|int|long|double|boolean|String|List|Map|Set|Optional|ResponseEntity|Student|Todo|Employee|Expense|User|Product|Order|Book)\b/.test(
            trimmed
          )
      ) {
        continue;
      }
      // Check if next non-empty line starts with '{' or '.' or '+' or '?'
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
        nextTrimmed.startsWith('?') ||
        nextTrimmed.startsWith(':')
      ) {
        continue;
      }
      // Likely missing semicolon on statement (return, assignment, System.out, import, package, variable declaration, chained call)
      if (
        /^(package |import |return\b|throw |break|continue|System\.|var |int |long |double |float |boolean |char |String |List<|ArrayList<|Map<|HashMap<|Set<|HashSet<|this\.|[a-zA-Z_]\w*\s*=|[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)+\(.*\)$)/.test(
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

function parseJavaClasses(files: ProjectFile[]): ParsedClass[] {
  const classes: ParsedClass[] = [];

  for (const file of files) {
    if (file.language !== 'java') continue;
    const src = file.content;
    const pkgMatch = src.match(/^\s*package\s+([\w.]+)\s*;/m);
    const packageName = pkgMatch ? pkgMatch[1] : '';

    // Find class/interface declaration
    const classRegex =
      /((?:@[A-Za-z_]\w*(?:\([^)]*\))?\s*)*)(?:public\s+)?(?:(abstract)\s+)?(class|interface)\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?(?:\s+extends\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?)?(?:\s+implements\s+([^{]+))?\s*\{/g;

    let match: RegExpExecArray | null;
    while ((match = classRegex.exec(src)) !== null) {
      const annotationBlock = match[1] || '';
      const isAbstract = Boolean(match[2]);
      const isInterface = match[3] === 'interface';
      const name = match[4];
      const superClass = match[5];
      const interfaces = match[6]
        ? match[6].split(',').map((s) => s.trim().replace(/<.*>/, ''))
        : [];

      const annotations = [...annotationBlock.matchAll(/@([A-Za-z_]\w*)/g)].map(
        (m) => m[1]
      );
      const reqMapMatch = annotationBlock.match(
        /@RequestMapping\(\s*(?:value\s*=\s*)?"([^"]*)"\s*\)/
      );
      const basePath = reqMapMatch ? reqMapMatch[1] : '';

      // Extract class body via brace matching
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
      const autowiredFields: { fieldName: string; typeName: string }[] = [];
      const constructorDeps: { paramName: string; typeName: string }[] = [];
      const fields: { name: string; type: string; annotations: string[] }[] = [];

      // Parse fields and @Autowired
      const fieldRegex =
        /((?:@[A-Za-z_]\w*(?:\([^)]*\))?\s*)*)(?:private|protected|public)\s+(?:final\s+)?([\w<>[\],\s?]+?)\s+([a-zA-Z_]\w*)\s*(?:=[^;]+)?;/g;
      let fMatch: RegExpExecArray | null;
      while ((fMatch = fieldRegex.exec(classBody)) !== null) {
        const fAnn = fMatch[1] || '';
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
        const params = ctorMatch[1].split(',');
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

      // Parse Spring route methods
      const methodAnnRegex =
        /((?:@[A-Za-z_]\w*(?:\([^)]*\))?\s*)+)(?:public|private|protected)?\s*[\w<>[\],?\s]+\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*(?:throws\s+[\w,\s]+)?\{/g;
      let mMatch: RegExpExecArray | null;
      while ((mMatch = methodAnnRegex.exec(classBody)) !== null) {
        const anns = mMatch[1];
        const methodName = mMatch[2];
        const paramsRaw = mMatch[3];

        let httpMethod: ParsedRoute['httpMethod'] | null = null;
        let subPath = '';

        const mappingPatterns: {
          regex: RegExp;
          method: ParsedRoute['httpMethod'];
        }[] = [
          { regex: /@GetMapping(?:\(\s*(?:value\s*=\s*)?"([^"]*)"\s*\)|\(\s*\))?/, method: 'GET' },
          { regex: /@PostMapping(?:\(\s*(?:value\s*=\s*)?"([^"]*)"\s*\)|\(\s*\))?/, method: 'POST' },
          { regex: /@PutMapping(?:\(\s*(?:value\s*=\s*)?"([^"]*)"\s*\)|\(\s*\))?/, method: 'PUT' },
          { regex: /@DeleteMapping(?:\(\s*(?:value\s*=\s*)?"([^"]*)"\s*\)|\(\s*\))?/, method: 'DELETE' },
          { regex: /@PatchMapping(?:\(\s*(?:value\s*=\s*)?"([^"]*)"\s*\)|\(\s*\))?/, method: 'PATCH' },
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
            /@RequestMapping\(\s*(?:value\s*=\s*)?"([^"]*)"(?:[^)]*method\s*=\s*RequestMethod\.(\w+))?[^)]*\)/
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
            const reqParam = p.match(/@RequestParam(?:\(([^)]*)\))?/);
            const reqHeader = p.match(/@RequestHeader(?:\(\s*"([^"]+)"\s*\))?/);

            const cleaned = p
              .replace(/@[A-Za-z_]\w*(?:\([^)]*\))?\s*/g, '')
              .trim();
            const tokens = cleaned.split(/\s+/);
            const paramName = tokens[tokens.length - 1] ?? 'arg';
            const paramType = tokens.slice(0, -1).join(' ') || 'Object';

            if (isBody) {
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
              parsedParams.push({
                kind: 'header',
                name: reqHeader[1] || paramName,
                type: paramType,
                required: false,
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

        let responseStatus: number | undefined;
        if (/@ResponseStatus\(\s*HttpStatus\.CREATED\s*\)/.test(anns)) responseStatus = 201;
        if (/@ResponseStatus\(\s*HttpStatus\.NO_CONTENT\s*\)/.test(anns)) responseStatus = 204;

        routes.push({
          httpMethod,
          fullPath,
          methodName,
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
        basePath,
        routes,
        autowiredFields,
        constructorDeps,
        fields,
        rawSource: src,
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

// Convert Java source code into clean sandboxed JS classes/functions
function transpileJavaSourceToJS(javaSources: string[]): string {
  const combined = javaSources.join('\n\n');
  // Strip package and import lines
  let code = combined
    .replace(/^\s*package\s+[^;]+;/gm, '')
    .replace(/^\s*import\s+[^;]+;/gm, '');

  // Strip annotations (both with args and bare)
  code = code.replace(/@[A-Za-z_]\w*(?:\([^)]*\))?/g, '');

  // Handle interfaces -> skip interface declarations so they don't break JS syntax
  code = removeInterfaces(code);

  // Transform Java classes and methods block by block
  return transformJavaClassesToJS(code);
}

function removeInterfaces(src: string): string {
  let result = '';
  let i = 0;
  const regex = /\b(?:public\s+)?interface\s+[A-Za-z_]\w*(?:\s*<[^>]+>)?(?:\s+extends\s+[^{]+)?\s*\{/g;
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
  let out = '';
  const classHeaderRegex =
    /(?:public\s+|private\s+|protected\s+)?(?:abstract\s+|final\s+)?class\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?(?:\s+extends\s+([A-Za-z_]\w*)(?:\s*<[^>]+>)?)?(?:\s+implements\s+[^{]+)?\s*\{/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = classHeaderRegex.exec(src)) !== null) {
    out += src.slice(lastIndex, match.index);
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
    out += buildJSClass(className, superClass, classBody) + '\n';
    lastIndex = i;
    classHeaderRegex.lastIndex = i;
  }

  out += src.slice(lastIndex);
  return out;
}

function buildJSClass(
  className: string,
  superClass: string | undefined,
  body: string
): string {
  const fields: { name: string; init: string; isStatic: boolean }[] = [];
  const constructors: { params: string[]; body: string }[] = [];
  const methods: { name: string; params: string[]; body: string; isStatic: boolean }[] = [];

  let i = 0;
  while (i < body.length) {
    // Skip whitespace and comments
    while (i < body.length && /\s/.test(body[i])) i++;
    if (i >= body.length) break;

    if (body.slice(i, i + 2) === '//') {
      const nl = body.indexOf('\n', i);
      i = nl === -1 ? body.length : nl + 1;
      continue;
    }
    if (body.slice(i, i + 2) === '/*') {
      const end = body.indexOf('*/', i + 2);
      i = end === -1 ? body.length : end + 2;
      continue;
    }

    // Read until ';' or '{' at brace/paren depth 0
    let paren = 0;
    let angle = 0;
    let inStr = false;
    let start = i;
    let foundChar = '';

    while (i < body.length) {
      const ch = body[i];
      if (inStr) {
        if (ch === '\\') i += 2;
        else if (ch === '"') {
          inStr = false;
          i++;
        } else i++;
        continue;
      }
      if (ch === '"') {
        inStr = true;
        i++;
        continue;
      }
      if (ch === '(') paren++;
      else if (ch === ')') paren = Math.max(0, paren - 1);
      else if (ch === '<') angle++;
      else if (ch === '>') angle = Math.max(0, angle - 1);
      else if (paren === 0 && angle === 0 && (ch === ';' || ch === '{')) {
        foundChar = ch;
        break;
      }
      i++;
    }

    const header = body.slice(start, i).trim();

    if (foundChar === ';') {
      i++;
      if (!header) continue;
      // Field declaration
      const isStatic = /\bstatic\b/.test(header);
      const eqIdx = header.indexOf('=');
      let left = eqIdx === -1 ? header : header.slice(0, eqIdx).trim();
      let init = eqIdx === -1 ? 'null' : transformJavaExpressions(header.slice(eqIdx + 1).trim());
      if (eqIdx === -1) {
        if (/\b(int|long|double|float)\b/.test(left)) init = '0';
        else if (/\bboolean\b/.test(left)) init = 'false';
      }
      const nameMatch = left.match(/([A-Za-z_]\w*)\s*(?:\[\s*\])?$/);
      if (nameMatch) {
        fields.push({ name: nameMatch[1], init, isStatic });
      }
      continue;
    }

    if (foundChar === '{') {
      const blockStart = i + 1;
      let bDepth = 1;
      i++;
      let bInStr = false;
      while (i < body.length && bDepth > 0) {
        const ch = body[i];
        if (bInStr) {
          if (ch === '\\') i += 2;
          else if (ch === '"') {
            bInStr = false;
            i++;
          } else i++;
          continue;
        }
        if (ch === '"') bInStr = true;
        else if (ch === '{') bDepth++;
        else if (ch === '}') bDepth--;
        i++;
      }
      const blockBody = body.slice(blockStart, i - 1);

      if (!header || header === 'static') continue;

      // Parse method or constructor header
      const openP = header.indexOf('(');
      const closeP = header.lastIndexOf(')');
      if (openP !== -1 && closeP !== -1) {
        const beforeP = header.slice(0, openP).trim();
        const paramsRaw = header.slice(openP + 1, closeP).trim();
        const isStatic = /\bstatic\b/.test(beforeP);
        const tokens = beforeP
          .replace(/\b(public|private|protected|static|final|abstract|synchronized|default)\b/g, '')
          .replace(/<[^>]*>/g, '')
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const methodName = tokens[tokens.length - 1] || '';

        const paramNames: string[] = [];
        if (paramsRaw) {
          for (const rp of splitTopLevelCommas(paramsRaw)) {
            const cleaned = rp.trim().replace(/\.\.\./g, '');
            const pParts = cleaned.split(/\s+/);
            const pName = pParts[pParts.length - 1]?.replace(/\[\]/g, '');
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

  // Generate JS class
  const extendsClause = superClass ? ` extends ${superClass}` : '';
  let js = `class ${className}${extendsClause} {\n`;

  // Static fields
  for (const f of fields.filter((x) => x.isStatic)) {
    js += `  static ${f.name} = ${f.init};\n`;
  }

  // Constructor (supports overloaded constructors by argument length)
  js += `  constructor(...__args) {\n`;
  if (superClass) {
    js += `    super(...__args);\n`;
  }
  for (const f of fields.filter((x) => !x.isStatic)) {
    js += `    this.${f.name} = ${f.init};\n`;
  }
  if (constructors.length > 0) {
    constructors.forEach((ctor, idx) => {
      const cond =
        idx === 0 && constructors.length === 1
          ? 'true'
          : `__args.length === ${ctor.params.length}`;
      js += `    if (${cond}) {\n`;
      ctor.params.forEach((p, pi) => {
        js += `      let ${p} = __args[${pi}];\n`;
      });
      const ctorInstanceFields = fields.filter((f) => !f.isStatic).map((f) => f.name);
      const ctorInstanceMethods = methods.filter((m) => !m.isStatic).map((m) => m.name);
      let cBody = transformJavaBlock(ctor.body, ctorInstanceFields, ctorInstanceMethods, ctor.params);
      // Handle super(...) inside constructor body if present
      cBody = cBody.replace(/\bsuper\s*\([^)]*\)\s*;/g, '');
      js += `      ${cBody}\n`;
      js += `    }\n`;
    });
  } else {
    // Allow Spring @RequestBody / JSON hydration if object passed to constructor
    js += `    if (__args.length === 1 && __args[0] && typeof __args[0] === 'object' && !Array.isArray(__args[0])) {\n`;
    js += `      Object.assign(this, __args[0]);\n`;
    js += `    }\n`;
  }
  js += `  }\n`;

  // Group overloaded methods by name if multiple exist
  const methodGroups = new Map<string, typeof methods>();
  for (const m of methods) {
    const key = `${m.isStatic ? 'static:' : ''}${m.name}`;
    const arr = methodGroups.get(key) || [];
    arr.push(m);
    methodGroups.set(key, arr);
  }

  const instanceFieldNames = fields.filter((f) => !f.isStatic).map((f) => f.name);
  const instanceMethodNames = methods.filter((m) => !m.isStatic).map((m) => m.name);

  for (const [, group] of methodGroups) {
    const first = group[0];
    const staticKw = first.isStatic ? 'static ' : '';
    if (group.length === 1) {
      const m = first;
      const transformed = transformJavaBlock(
        m.body,
        m.isStatic ? [] : instanceFieldNames,
        m.isStatic ? [] : instanceMethodNames,
        m.params
      );
      js += `  ${staticKw}${m.name}(${m.params.join(', ')}) {\n${transformed}\n  }\n`;
    } else {
      js += `  ${staticKw}${first.name}(...__args) {\n`;
      for (const m of group) {
        const transformed = transformJavaBlock(
          m.body,
          m.isStatic ? [] : instanceFieldNames,
          m.isStatic ? [] : instanceMethodNames,
          m.params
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
  return js;
}

function transformJavaBlock(
  body: string,
  instanceFields: string[] = [],
  instanceMethods: string[] = [],
  localParams: string[] = []
): string {
  let code = body;

  // Replace System.out / Scanner / Math / Java types
  code = transformJavaExpressions(code);

  // Enhanced for-loop: for (Type item : collection) -> for (let item of collection)
  code = code.replace(
    /for\s*\(\s*(?:final\s+)?[\w<>[\]]+\s+([a-zA-Z_]\w*)\s*:\s*([^)]+)\)/g,
    'for (let $1 of $2)'
  );

  // Standard for-loop: for (int i = 0; ...) -> for (let i = 0; ...)
  code = code.replace(
    /for\s*\(\s*(?:int|long|double|var)\s+([a-zA-Z_]\w*)\s*=/g,
    'for (let $1 ='
  );

  // Catch blocks: catch (Exception e) -> catch (e)
  code = code.replace(/catch\s*\(\s*[\w.|]+\s+([a-zA-Z_]\w*)\s*\)/g, 'catch ($1)');

  // Variable declarations: Type varName = ... or Type varName;
  const javaTypes =
    '(?:var|int|long|double|float|boolean|char|short|byte|String|Integer|Long|Double|Boolean|Object|Scanner|File|FileWriter|BufferedReader|StringBuilder|LocalDate|LocalDateTime|ResponseEntity(?:<[^>]+>)?|Optional(?:<[^>]+>)?|List(?:<[^>]+>)?|ArrayList(?:<[^>]+>)?|Map(?:<[^>]+>)?|HashMap(?:<[^>]+>)?|Set(?:<[^>]+>)?|HashSet(?:<[^>]+>)?|[A-Z][A-Za-z0-9_]*(?:<[^>]+>)?)(?:\\[\\])*';

  const varDeclRegex = new RegExp(
    `((?:^|[;{}\n])\\s*)(?:final\\s+)?${javaTypes}\\s+([a-zA-Z_]\\w*)\\s*(=|;)`,
    'gm'
  );
  code = code.replace(varDeclRegex, '$1let $2 $3');

  // Array literals with type: new int[]{1, 2, 3} or new String[]{"a"}
  code = code.replace(/new\s+[\w.]+\s*\[\s*\]\s*\{([^}]*)\}/g, '[$1]');
  // new int[n]
  code = code.replace(/new\s+(?:int|long|double|float|boolean|String|Object)\s*\[([^\]]+)\]/g, 'new Array($1).fill(0)');

  // Direct Java array initializer: int[] nums = {1, 2, 3}; -> already has let nums = {1, 2, 3} -> convert {...} after =
  code = code.replace(/=\s*\{([^{};]+)\}\s*;/g, (full, inner) => {
    // Only convert if it looks like array items (no ':' key-value)
    if (!inner.includes(':')) return `= [${inner}];`;
    return full;
  });

  // Instance field implicit `this.` binding for fields not shadowed by localParams
  const declaredLocals = new Set<string>(localParams);
  for (const m of code.matchAll(/\blet\s+([a-zA-Z_]\w*)/g)) {
    declaredLocals.add(m[1]);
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

  return code;
}

function transformJavaExpressions(expr: string): string {
  let code = expr;

  // Java lambdas: (a, b) -> ... or x -> ...
  // Handle single-line block or expression lambdas carefully
  code = code.replace(/\(([^()]*)\)\s*->/g, '($1) =>');
  code = code.replace(/\b([a-zA-Z_]\w*)\s*->/g, '($1) =>');

  // Method references: Class::method -> (x) => Class.method(x) or String::toUpperCase
  code = code.replace(/\bString::toUpperCase\b/g, '(s) => s.toUpperCase()');
  code = code.replace(/\bString::toLowerCase\b/g, '(s) => s.toLowerCase()');
  code = code.replace(/\bSystem\.out::println\b/g, '(x) => System.out.println(x)');
  code = code.replace(/([A-Za-z_]\w*)::([a-zA-Z_]\w*)/g, '(x) => x.$2 ? x.$2() : $1.$2(x)');

  // Generic constructors: new ArrayList<>() -> new ArrayList(), new HashMap<String, Object>() -> new HashMap()
  code = code.replace(/new\s+([A-Za-z_]\w*)\s*<[^>]*>\s*\(/g, 'new $1(');

  // Float/Long literals: 10L -> 10, 3.14f -> 3.14
  code = code.replace(/\b(\d+)[lL]\b/g, '$1');
  code = code.replace(/\b(\d+(?:\.\d+)?)[fF]\b/g, '$1');

  // Java casts: (int) x, (double) x, (String) x
  code = code.replace(/\(\s*(?:int|long)\s*\)\s*/g, 'Math.trunc(');
  // Wait: Math.trunc( needs closing paren! Instead use helper __castInt or avoid unclosed paren:
  // Better: replace `(int) expr` safely only for simple tokens, or remove `(double)` / `(String)` casts
  code = code.replace(/Math\.trunc\(/g, '((v)=>Math.trunc(v))('); // revert if tricky? Actually cleaner:
  code = expr; // reset and do cast cleanly:

  // Re-run in exact safe order:
  code = expr;
  code = code.replace(/\(([^()]*)\)\s*->/g, '($1) =>');
  code = code.replace(/\b([a-zA-Z_]\w*)\s*->/g, '($1) =>');
  code = code.replace(/\bString::toUpperCase\b/g, '(s) => s.toUpperCase()');
  code = code.replace(/\bString::toLowerCase\b/g, '(s) => s.toLowerCase()');
  code = code.replace(/\bSystem\.out::println\b/g, '(x) => System.out.println(x)');
  code = code.replace(/([A-Za-z_]\w*)::([a-zA-Z_]\w*)/g, '(x) => (x && x.$2 ? x.$2() : $1.$2(x))');
  code = code.replace(/new\s+([A-Za-z_]\w*)\s*<[^>]*>\s*\(/g, 'new $1(');
  code = code.replace(/\b(\d+)[lL]\b/g, '$1');
  code = code.replace(/\b(\d+(?:\.\d+)?)[fF]\b/g, '$1');
  code = code.replace(/\(\s*(?:double|float|String|Object|Student|Todo|Employee|Expense|User|Product|Order|Book)\s*\)\s*/g, '');
  code = code.replace(/\(\s*(?:int|long)\s*\)\s*([a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*(?:\([^)]*\))?)?|\([^)]+\))/g, 'Math.trunc($1)');

  // Java string equality & helpers: .equals( -> .__equals(, .equalsIgnoreCase( -> .__equalsIgnoreCase(
  code = code.replace(/\.equals\s*\(/g, '.__equals(');
  code = code.replace(/\.equalsIgnoreCase\s*\(/g, '.__equalsIgnoreCase(');
  code = code.replace(/\.isEmpty\s*\(\s*\)/g, '.__isEmpty()');
  code = code.replace(/\.isBlank\s*\(\s*\)/g, '.__isBlank()');
  code = code.replace(/\.contains\s*\(/g, '.__contains(');
  code = code.replace(/\.size\s*\(\s*\)/g, '.__size()');
  code = code.replace(/\.length\s*\(\s*\)/g, '.length');
  code = code.replace(/\.toCharArray\s*\(\s*\)/g, '.split("")');

  // String.format -> __stringFormat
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

  // Polyfill helpers on String.prototype and Array.prototype inside isolated vm context ONLY
  const polyfillScript = `
    String.prototype.__equals = function(other) { return String(this) === String(other); };
    String.prototype.__equalsIgnoreCase = function(other) { return String(this).toLowerCase() === String(other).toLowerCase(); };
    String.prototype.__isEmpty = function() { return this.length === 0; };
    String.prototype.__isBlank = function() { return this.trim().length === 0; };
    String.prototype.__contains = function(sub) { return this.includes(String(sub)); };
    String.prototype.__size = function() { return this.length; };
    String.prototype.charAt = function(i) { return this[i] ?? ''; };
    Array.prototype.__size = function() { return this.length; };
    Array.prototype.__isEmpty = function() { return this.length === 0; };
    Array.prototype.__contains = function(item) { return this.includes(item); };
    Array.prototype.add = function(item) { this.push(item); return true; };
    Array.prototype.get = function(idx) {
      if (idx < 0 || idx >= this.length) throw new Error('IndexOutOfBoundsException: Index ' + idx + ' out of bounds for length ' + this.length);
      return this[idx];
    };
    Array.prototype.set = function(idx, val) {
      if (idx < 0 || idx >= this.length) throw new Error('IndexOutOfBoundsException: Index ' + idx);
      const old = this[idx]; this[idx] = val; return old;
    };
    Array.prototype.remove = function(idxOrObj) {
      if (typeof idxOrObj === 'number') { return this.splice(idxOrObj, 1)[0]; }
      const i = this.indexOf(idxOrObj);
      if (i !== -1) { this.splice(i, 1); return true; }
      return false;
    };
    Array.prototype.clear = function() { this.length = 0; };
    Array.prototype.stream = function() { return new JavaStream([...this]); };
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
    isEmpty() {
      return this.length === 0;
    }
    contains(item: unknown) {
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
    removeIf(pred: (item: unknown) => boolean) {
      const before = this.length;
      for (let i = this.length - 1; i >= 0; i--) {
        if (pred(this[i])) this.splice(i, 1);
      }
      return this.length !== before;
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

  class HashMap {
    private store = new Map<string, unknown>();
    put(k: unknown, v: unknown) {
      const key = String(k);
      const prev = this.store.get(key) ?? null;
      this.store.set(key, v);
      return prev;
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
    clear() {
      this.store.clear();
    }
    toJSON() {
      const obj: Record<string, unknown> = {};
      for (const [k, v] of this.store.entries()) obj[k] = v;
      return obj;
    }
  }

  class HashSet {
    private store = new Set<unknown>();
    add(v: unknown) {
      const had = this.store.has(v);
      this.store.add(v);
      return !had;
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
    stream() {
      return new JavaStream([...this.store.values()]);
    }
    [Symbol.iterator]() {
      return this.store.values();
    }
    toJSON() {
      return [...this.store.values()];
    }
  }

  class JavaOptional {
    constructor(private value: unknown) {}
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
  }

  class JavaStream {
    constructor(private items: unknown[]) {}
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
    collect(collector?: { type: string; delim?: string }) {
      if (collector?.type === 'joining') {
        return this.items.map(String).join(collector.delim ?? '');
      }
      return new ArrayList(this.items);
    }
    toList() {
      return new ArrayList(this.items);
    }
  }

  class JavaResponseEntity {
    constructor(
      public statusCode: number,
      public bodyValue: unknown
    ) {}
    static ok(body?: unknown) {
      return new JavaResponseEntity(200, body ?? null);
    }
    static status(codeOrHttp: number | { value: number }) {
      const code = typeof codeOrHttp === 'number' ? codeOrHttp : codeOrHttp.value;
      return {
        body: (b: unknown) => new JavaResponseEntity(code, b),
        build: () => new JavaResponseEntity(code, null),
      };
    }
    static created() {
      return {
        body: (b: unknown) => new JavaResponseEntity(201, b),
        build: () => new JavaResponseEntity(201, null),
      };
    }
    static notFound() {
      return {
        build: () => new JavaResponseEntity(404, null),
      };
    }
    static badRequest() {
      return {
        body: (b: unknown) => new JavaResponseEntity(400, b),
        build: () => new JavaResponseEntity(400, null),
      };
    }
    static noContent() {
      return {
        build: () => new JavaResponseEntity(204, null),
      };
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
    reverse() {
      this.buf = this.buf.split('').reverse().join('');
      return this;
    }
    toString() {
      return this.buf;
    }
    length() {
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
    List: {
      of: (...args: unknown[]) => new ArrayList(args),
    },
    Arrays: {
      asList: (...args: unknown[]) => new ArrayList(args),
      toString: (arr: unknown[]) => `[${(arr || []).join(', ')}]`,
      sort: (arr: unknown[]) => (arr || []).sort((a, b) => Number(a) - Number(b)),
    },
    Collections: {
      sort: (list: unknown[]) =>
        list.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)))),
      reverse: (list: unknown[]) => list.reverse(),
    },
    HashMap,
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
    Set: {
      of: (...args: unknown[]) => {
        const s = new HashSet();
        args.forEach((a) => s.add(a));
        return s;
      },
    },
    Optional: JavaOptional,
    JavaStream,
    Collectors: {
      toList: () => ({ type: 'list' }),
      toSet: () => ({ type: 'set' }),
      joining: (delim = '') => ({ type: 'joining', delim }),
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
    },
    Scanner,
    StringBuilder,
    Math,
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
    Exception: Error,
    RuntimeException: Error,
    IllegalArgumentException: class IllegalArgumentException extends Error {
      constructor(msg: string) {
        super(msg);
        this.name = 'IllegalArgumentException';
      }
    },
    ResourceNotFoundException: class ResourceNotFoundException extends Error {
      constructor(msg: string) {
        super(msg);
        this.name = 'ResourceNotFoundException';
      }
    },
    ArithmeticException: Error,
    NullPointerException: Error,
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
    classes.find((c) => /public\s+static\s+void\s+main\s*\(/.test(c.rawSource)) || classes[0];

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

    // 3. Controllers (@RestController / @Controller / @RestControllerAdvice)
    const controllerInstances: Record<string, unknown> = {};
    const routes: SpringBootRuntime['routes'] = [];

    for (const cls of classes) {
      if (
        !cls.isInterface &&
        (cls.annotations.includes('RestController') ||
          cls.annotations.includes('Controller') ||
          cls.annotations.includes('RestControllerAdvice'))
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

        for (const r of cls.routes) {
          routes.push({
            httpMethod: r.httpMethod,
            fullPath: r.fullPath,
            controllerName: cls.name,
            methodName: r.methodName,
            route: r,
          });
        }
      }
    }

    const appClass = classes.find((c) => c.annotations.includes('SpringBootApplication')) || classes[0];
    const startedAt = Date.now();
    const compileTimeMs = startedAt - compileStart;

    const runtime: SpringBootRuntime = {
      workspaceKey,
      running: true,
      startedAt,
      port: 8080,
      classes,
      routes,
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
        `INFO  --- [main] o.s.b.w.embedded.tomcat.TomcatWebServer : Tomcat initialized with port 8080 (http)`,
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
      serverPort: 8080,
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
  headers: Record<string, string> = {}
): {
  status: number;
  body: unknown;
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
      } else if (p.kind === 'query') {
        const raw = parsedUrl.searchParams.get(p.name) ?? p.defaultValue;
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
        const targetClass = runtime.classes.find((c) => c.name === p.type);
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
        // Hydrate target Java class instance if defined in sandbox
        if (targetClass && (runtime.vmContext as Record<string, unknown>)[targetClass.name]) {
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

    if (
      rawResult &&
      typeof rawResult === 'object' &&
      'statusCode' in (rawResult as Record<string, unknown>) &&
      'bodyValue' in (rawResult as Record<string, unknown>)
    ) {
      statusCode = Number((rawResult as { statusCode: number }).statusCode);
      payload = (rawResult as { bodyValue: unknown }).bodyValue;
    }

    const serialized = serializeJavaValue(payload);
    const latencyMs = Date.now() - start;
    return {
      status: statusCode,
      body: serialized,
      latencyMs,
      logLine: `${upperMethod} ${reqPath} -> ${statusCode} (${latencyMs}ms)`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isNotFound = /not found|NoSuchElementException|ResourceNotFoundException/i.test(msg);
    const isBadReq = /IllegalArgumentException|TypeMismatch|Validation/i.test(msg);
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

export function executeSqlCommand(
  sqlTables: Record<string, Record<string, unknown>[]>,
  sqlRaw: string
): { success: boolean; rows?: Record<string, unknown>[]; message: string } {
  const sql = sqlRaw.trim().replace(/;$/, '');
  if (!sql) return { success: false, message: 'Empty SQL query.' };

  if (/^SHOW\s+TABLES$/i.test(sql)) {
    const tables = Object.keys(sqlTables).map((t) => ({ table_name: t, row_count: sqlTables[t].length }));
    return { success: true, rows: tables, message: `${tables.length} table(s) found.` };
  }

  const createMatch = sql.match(/^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z_]\w*)/i);
  if (createMatch) {
    const tbl = createMatch[1].toLowerCase();
    if (!sqlTables[tbl]) sqlTables[tbl] = [];
    return { success: true, message: `Query OK, table '${tbl}' ready.` };
  }

  const selectMatch = sql.match(
    /^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z_]\w*)(?:\s+WHERE\s+([a-zA-Z_]\w*)\s*=\s*['"]?([^'"]+)['"]?)?$/i
  );
  if (selectMatch) {
    const colsRaw = selectMatch[1].trim();
    const tbl = selectMatch[2].toLowerCase();
    const whereCol = selectMatch[3];
    const whereVal = selectMatch[4];
    const table = sqlTables[tbl];
    if (!table) return { success: false, message: `ERROR 1146 (42S02): Table '${tbl}' doesn't exist` };
    let rows = [...table];
    if (whereCol) {
      rows = rows.filter((r) => String(r[whereCol]) === String(whereVal));
    }
    if (colsRaw !== '*') {
      const cols = colsRaw.split(',').map((c) => c.trim());
      rows = rows.map((r) => {
        const proj: Record<string, unknown> = {};
        cols.forEach((c) => (proj[c] = r[c]));
        return proj;
      });
    }
    return { success: true, rows, message: `${rows.length} row(s) in set.` };
  }

  const insertMatch = sql.match(
    /^INSERT\s+INTO\s+([a-zA-Z_]\w*)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)$/i
  );
  if (insertMatch) {
    const tbl = insertMatch[1].toLowerCase();
    if (!sqlTables[tbl]) sqlTables[tbl] = [];
    const cols = insertMatch[2].split(',').map((c) => c.trim());
    const vals = insertMatch[3].split(',').map((v) => v.trim().replace(/^['"]|['"]$/g, ''));
    const nextId = sqlTables[tbl].reduce((m, r) => Math.max(m, Number(r.id || 0)), 0) + 1;
    const row: Record<string, unknown> = { id: nextId };
    cols.forEach((c, idx) => {
      const raw = vals[idx] ?? '';
      row[c] = /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
    });
    sqlTables[tbl].push(row);
    return { success: true, message: `Query OK, 1 row affected (id=${nextId}).` };
  }

  const deleteMatch = sql.match(
    /^DELETE\s+FROM\s+([a-zA-Z_]\w*)(?:\s+WHERE\s+([a-zA-Z_]\w*)\s*=\s*['"]?([^'"]+)['"]?)?$/i
  );
  if (deleteMatch) {
    const tbl = deleteMatch[1].toLowerCase();
    const table = sqlTables[tbl];
    if (!table) return { success: false, message: `ERROR 1146: Table '${tbl}' doesn't exist` };
    if (!deleteMatch[2]) {
      const count = table.length;
      sqlTables[tbl] = [];
      return { success: true, message: `Query OK, ${count} row(s) deleted.` };
    }
    const before = table.length;
    sqlTables[tbl] = table.filter((r) => String(r[deleteMatch[2]]) !== String(deleteMatch[3]));
    return { success: true, message: `Query OK, ${before - sqlTables[tbl].length} row(s) deleted.` };
  }

  return {
    success: false,
    message: `You have an error in your SQL syntax near '${sql.slice(0, 28)}'. Try SELECT * FROM students; or SHOW TABLES;`,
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
    const sqlFile = files.find((f) => f.language === 'sql');
    const tables: Record<string, Record<string, unknown>[]> = {
      students: [
        { id: 1, name: 'Elena Rostova', email: 'elena@javalab.dev', major: 'Computer Science', gpa: 3.9 },
        { id: 2, name: 'Marcus Chen', email: 'marcus@javalab.dev', major: 'Backend Systems', gpa: 3.7 },
      ],
    };
    const queries = (sqlFile?.content || '')
      .split(';')
      .map((s) => s.replace(/--.*$/gm, '').trim())
      .filter(Boolean);
    let lastRes: { success: boolean; rows?: Record<string, unknown>[]; message: string } = {
      success: false,
      message: 'No SQL queries found',
    };
    for (const q of queries) {
      lastRes = executeSqlCommand(tables, q);
    }
    const serialized = JSON.stringify(lastRes.rows ?? lastRes.message);
    for (const tc of testCases) {
      const missing = (tc.expectedContains || []).filter((sub) => !serialized.includes(sub));
      results.push({
        id: tc.id,
        name: tc.name,
        hidden: Boolean(tc.hidden),
        passed: lastRes.success && missing.length === 0,
        expected: (tc.expectedContains || []).join(', '),
        actual: serialized,
        error: !lastRes.success
          ? lastRes.message
          : missing.length > 0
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
        const res = invokeSpringBootEndpoint(
          testKey,
          tc.method || 'GET',
          tc.endpoint,
          tc.body,
          tc.headers
        );
        const statusOk = tc.expectedStatus ? res.status === tc.expectedStatus : res.status >= 200 && res.status < 300;
        const bodyStr = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
        const missing = (tc.expectedContains || []).filter((sub) => !bodyStr.includes(sub));

        let jsonMatchOk = true;
        if (tc.expectedJsonMatch && typeof res.body === 'object' && res.body !== null) {
          for (const [k, v] of Object.entries(tc.expectedJsonMatch)) {
            if ((res.body as Record<string, unknown>)[k] !== v) jsonMatchOk = false;
          }
        } else if (tc.expectedJsonMatch) {
          jsonMatchOk = false;
        }

        const passed = statusOk && missing.length === 0 && jsonMatchOk;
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
