import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  clearWorkspaceSqlStore,
  executeSqlCommand,
  formatMySqlTable,
  getOrCreateWorkspaceSqlStore,
  getSpringBootRuntime,
  invokeSpringBootEndpoint,
  runSqlWorkspace,
  runStandaloneJava,
  runTestSuite,
  splitSqlStatements,
  startSpringBootServer,
  stopSpringBootServer,
  validateJavaSyntax,
  type MultipartPayload,
} from './server/javaEngine.ts';
import type { ProjectFile, TestCaseSpec } from './src/types/ide.ts';

function parseMultipartFormData(rawBody: Buffer, contentType: string): MultipartPayload {
  const payload: MultipartPayload = { files: {}, fields: {} };
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) return payload;
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const crlf = Buffer.from('\r\n\r\n');

  let pos = rawBody.indexOf(boundaryBuf);
  while (pos !== -1) {
    pos += boundaryBuf.length;
    // End boundary "--"
    if (rawBody.subarray(pos, pos + 2).toString() === '--') break;
    // Skip CRLF after boundary
    if (rawBody.subarray(pos, pos + 2).toString() === '\r\n') pos += 2;

    const headerEnd = rawBody.indexOf(crlf, pos);
    if (headerEnd === -1) break;
    const headerText = rawBody.subarray(pos, headerEnd).toString('utf8');
    const contentStart = headerEnd + crlf.length;
    const nextBoundary = rawBody.indexOf(boundaryBuf, contentStart);
    if (nextBoundary === -1) break;

    // Strip trailing \r\n before next boundary
    let contentEnd = nextBoundary;
    if (contentEnd >= 2 && rawBody[contentEnd - 2] === 13 && rawBody[contentEnd - 1] === 10) {
      contentEnd -= 2;
    }
    const partBuf = rawBody.subarray(contentStart, contentEnd);

    const dispMatch = headerText.match(/Content-Disposition:\s*form-data;\s*([^\r\n]+)/i);
    const dispParams = dispMatch?.[1] || '';
    const nameMatch = dispParams.match(/\bname="([^"]+)"/i);
    const fileMatch = dispParams.match(/\bfilename="([^"]*)"/i);
    const ctMatch = headerText.match(/Content-Type:\s*([^\r\n]+)/i);

    const fieldName = nameMatch?.[1] || 'file';
    if (fileMatch) {
      payload.files[fieldName] = {
        fieldName,
        originalFilename: fileMatch[1] || 'upload.bin',
        contentType: (ctMatch?.[1] || 'application/octet-stream').trim(),
        size: partBuf.length,
        buffer: Buffer.from(partBuf),
      };
    } else {
      payload.fields[fieldName] = partBuf.toString('utf8');
    }

    pos = nextBoundary;
  }

  return payload;
}

const AI_REQ_PREFIX = '__JAVALAB_AI_REQ__';

async function resolveAiTokens(value: unknown): Promise<unknown> {
  if (typeof value === 'string' && value.startsWith(AI_REQ_PREFIX)) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in the server environment.');
    }
    const payload = JSON.parse(value.slice(AI_REQ_PREFIX.length)) as {
      model?: string;
      systemInstruction?: string;
      prompt?: string;
    };
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: payload.prompt || '',
      config: payload.systemInstruction
        ? { systemInstruction: payload.systemInstruction }
        : undefined,
    });
    return response.text ?? '';
  }
  if (Array.isArray(value)) {
    return Promise.all(value.map((item) => resolveAiTokens(item)));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = await resolveAiTokens(v);
    }
    return out;
  }
  return value;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Store user workspaces in OS temp dir so file writes never trigger Vite dev watcher/HMR
const WORKSPACE_ROOT = path.join(os.tmpdir(), 'javalab-workspaces');

if (!fs.existsSync(WORKSPACE_ROOT)) {
  fs.mkdirSync(WORKSPACE_ROOT, { recursive: true });
}

function sanitizeId(raw: unknown, fallback = 'default'): string {
  const str = typeof raw === 'string' ? raw : fallback;
  const cleaned = str.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 64) || fallback;
}

function resolveWorkspaceDir(sessionId: string, itemId: string): string {
  const safeSession = sanitizeId(sessionId, 'local');
  const safeItem = sanitizeId(itemId, 'lesson');
  const target = path.resolve(WORKSPACE_ROOT, safeSession, safeItem);
  if (!target.startsWith(WORKSPACE_ROOT + path.sep)) {
    throw new Error('Invalid workspace path');
  }
  return target;
}

function resolveWorkspaceFile(workspaceDir: string, relFilePath: string): string {
  const cleanedRel = relFilePath.replace(/^\/+/, '');
  const target = path.resolve(workspaceDir, cleanedRel);
  if (!target.startsWith(workspaceDir + path.sep)) {
    throw new Error('Invalid file path');
  }
  return target;
}

function persistFilesToDisk(sessionId: string, itemId: string, files: ProjectFile[]) {
  const dir = resolveWorkspaceDir(sessionId, itemId);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of files) {
    if (!f || typeof f.path !== 'string' || typeof f.content !== 'string') continue;
    const abs = resolveWorkspaceFile(dir, f.path);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, f.content, 'utf8');
  }
}

function inferFileLanguage(fileName: string): ProjectFile['language'] {
  if (fileName.endsWith('.xml')) return 'xml';
  if (fileName.endsWith('.properties')) return 'properties';
  if (fileName.endsWith('.sql')) return 'sql';
  if (fileName.endsWith('.json')) return 'json';
  return 'java';
}

const META_FILENAME = '.javalab-meta.json';

function readDeletedSet(dir: string): Set<string> {
  try {
    const metaPath = path.join(dir, META_FILENAME);
    if (!fs.existsSync(metaPath)) return new Set();
    const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (Array.isArray(parsed?.deleted)) {
      return new Set(parsed.deleted.filter((x: unknown) => typeof x === 'string'));
    }
  } catch {
    // ignore corrupt meta
  }
  return new Set();
}

function writeDeletedSet(dir: string, deleted: Set<string>) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, META_FILENAME),
    JSON.stringify({ deleted: [...deleted] }, null, 2),
    'utf8'
  );
}

function listAllFilesRecursively(baseDir: string, currentDir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name === META_FILENAME) continue;
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listAllFilesRecursively(baseDir, full));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return results;
}

function loadSavedFilesFromDisk(
  sessionId: string,
  itemId: string,
  starterFiles: ProjectFile[]
): ProjectFile[] {
  const dir = resolveWorkspaceDir(sessionId, itemId);
  if (!fs.existsSync(dir)) return starterFiles;

  const deletedSet = readDeletedSet(dir);
  const merged: ProjectFile[] = [];

  const readOnlyNonJavaContents = new Set(
    starterFiles
      .filter((sf) => sf.readOnly && sf.language !== 'java')
      .map((sf) => sf.content)
  );

  for (const sf of starterFiles) {
    if (deletedSet.has(sf.path)) continue;
    try {
      const abs = resolveWorkspaceFile(dir, sf.path);
      if (fs.existsSync(abs)) {
        const diskContent = fs.readFileSync(abs, 'utf8');
        // Self-heal if a prior editor transition bug wrote a readOnly config/sql file over a .java file
        if (sf.language === 'java' && readOnlyNonJavaContents.has(diskContent)) {
          merged.push(sf);
          continue;
        }
        merged.push({ ...sf, content: diskContent });
        continue;
      }
    } catch {
      // ignore invalid path and fall back to starter file
    }
    merged.push(sf);
  }

  // Also include any dynamic files created by the user
  const starterPaths = new Set(starterFiles.map((sf) => sf.path));
  const diskRelPaths = listAllFilesRecursively(dir, dir);
  for (const relPath of diskRelPaths) {
    if (starterPaths.has(relPath)) continue;
    try {
      const abs = resolveWorkspaceFile(dir, relPath);
      const name = path.basename(relPath);
      merged.push({
        path: relPath,
        name,
        language: inferFileLanguage(name),
        content: fs.readFileSync(abs, 'utf8'),
      });
    } catch {
      // ignore unreadable/invalid file
    }
  }

  return merged;
}

async function createServer() {
  const app = express();
  app.use('/api/sandbox/:sessionId/:itemId/*', express.raw({ type: 'multipart/form-data', limit: '10mb' }));
  app.use(express.json({ limit: '2mb' }));

  // Load workspace files (persisted overrides + user-created files merged with starter files)
  app.post('/api/workspace/load', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const starterFiles = Array.isArray(req.body?.starterFiles)
        ? (req.body.starterFiles as ProjectFile[])
        : [];
      const files = loadSavedFilesFromDisk(sessionId, itemId, starterFiles);
      res.json({ ok: true, files });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to load files' });
    }
  });

  // Save workspace files
  app.post('/api/workspace/save', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const files = Array.isArray(req.body?.files) ? (req.body.files as ProjectFile[]) : [];
      persistFilesToDisk(sessionId, itemId, files);
      const dir = resolveWorkspaceDir(sessionId, itemId);
      const deletedSet = readDeletedSet(dir);
      let metaChanged = false;
      for (const f of files) {
        if (f?.path && deletedSet.has(f.path)) {
          deletedSet.delete(f.path);
          metaChanged = true;
        }
      }
      if (metaChanged) writeDeletedSet(dir, deletedSet);
      res.json({ ok: true, savedAt: new Date().toISOString() });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Save failed' });
    }
  });

  // Delete a file in workspace
  app.post('/api/workspace/delete-file', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const filePath = typeof req.body?.filePath === 'string' ? req.body.filePath : '';
      if (!filePath) return res.status(400).json({ ok: false, error: 'Missing filePath' });
      const dir = resolveWorkspaceDir(sessionId, itemId);
      const abs = resolveWorkspaceFile(dir, filePath);
      if (fs.existsSync(abs)) {
        fs.unlinkSync(abs);
      }
      const deletedSet = readDeletedSet(dir);
      deletedSet.add(filePath);
      writeDeletedSet(dir, deletedSet);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Delete failed' });
    }
  });

  // Rename a file in workspace
  app.post('/api/workspace/rename-file', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const oldPath = typeof req.body?.oldPath === 'string' ? req.body.oldPath : '';
      const newPath = typeof req.body?.newPath === 'string' ? req.body.newPath : '';
      if (!oldPath || !newPath) return res.status(400).json({ ok: false, error: 'Missing paths' });
      const dir = resolveWorkspaceDir(sessionId, itemId);
      const absOld = resolveWorkspaceFile(dir, oldPath);
      const absNew = resolveWorkspaceFile(dir, newPath);
      if (fs.existsSync(absOld)) {
        fs.mkdirSync(path.dirname(absNew), { recursive: true });
        fs.renameSync(absOld, absNew);
      }
      const deletedSet = readDeletedSet(dir);
      deletedSet.add(oldPath);
      deletedSet.delete(newPath);
      writeDeletedSet(dir, deletedSet);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Rename failed' });
    }
  });

  // Reset workspace files to starter code
  app.post('/api/workspace/reset', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const dir = resolveWorkspaceDir(sessionId, itemId);
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
      const key = `${sessionId}:${itemId}`;
      stopSpringBootServer(key);
      clearWorkspaceSqlStore(key);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Reset failed' });
    }
  });

  // Standalone Java compile & run
  app.post('/api/execute/java', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const files = Array.isArray(req.body?.files) ? (req.body.files as ProjectFile[]) : [];
      const stdin = typeof req.body?.stdin === 'string' ? req.body.stdin : '';
      persistFilesToDisk(sessionId, itemId, files);
      const result = runStandaloneJava(files, stdin);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        success: false,
        stdout: '',
        stderr: err instanceof Error ? err.message : 'Execution error',
        diagnostics: [],
        compileTimeMs: 0,
        runTimeMs: 0,
      });
    }
  });

  // Start Spring Boot server in isolated runtime
  app.post('/api/execute/spring/start', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const files = Array.isArray(req.body?.files) ? (req.body.files as ProjectFile[]) : [];
      persistFilesToDisk(sessionId, itemId, files);
      const workspaceKey = `${sessionId}:${itemId}`;
      const result = startSpringBootServer(workspaceKey, files);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        success: false,
        stdout: '',
        stderr: err instanceof Error ? err.message : 'Failed to start Spring Boot',
        diagnostics: [],
        compileTimeMs: 0,
        runTimeMs: 0,
        serverStarted: false,
      });
    }
  });

  // Stop Spring Boot server
  app.post('/api/execute/spring/stop', (req, res) => {
    const sessionId = sanitizeId(req.body?.sessionId, 'local');
    const itemId = sanitizeId(req.body?.itemId, 'lesson');
    const stopped = stopSpringBootServer(`${sessionId}:${itemId}`);
    res.json({ ok: true, stopped });
  });

  // Get Spring Boot server status
  app.get('/api/execute/spring/status', (req, res) => {
    const sessionId = sanitizeId(req.query.sessionId, 'local');
    const itemId = sanitizeId(req.query.itemId, 'lesson');
    const rt = getSpringBootRuntime(`${sessionId}:${itemId}`);
    res.json({
      running: Boolean(rt?.running),
      port: rt?.port ?? 8080,
      endpoints:
        rt?.routes.map((r) => ({
          method: r.httpMethod,
          path: r.fullPath,
          handler: `${r.controllerName}.${r.methodName}()`,
        })) ?? [],
    });
  });

  // Direct SQL / MySQL workspace execution
  app.post('/api/execute/sql', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const files = Array.isArray(req.body?.files) ? (req.body.files as ProjectFile[]) : [];
      persistFilesToDisk(sessionId, itemId, files);
      const result = runSqlWorkspace(files);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        success: false,
        stdout: '',
        stderr: err instanceof Error ? err.message : 'SQL execution error',
        diagnostics: [],
        compileTimeMs: 0,
        runTimeMs: 0,
      });
    }
  });

  // Automated test suite execution (mvn test)
  app.post('/api/execute/test', (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const mode =
        req.body?.mode === 'spring-boot' || req.body?.mode === 'sql' || req.body?.mode === 'http-concept'
          ? req.body.mode
          : 'java';
      const files = Array.isArray(req.body?.files) ? (req.body.files as ProjectFile[]) : [];
      const testCases = Array.isArray(req.body?.testCases) ? (req.body.testCases as TestCaseSpec[]) : [];
      persistFilesToDisk(sessionId, itemId, files);
      const workspaceKey = `${sessionId}:${itemId}`;
      const result = runTestSuite(workspaceKey, mode, files, testCases);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        success: false,
        stdout: '',
        stderr: err instanceof Error ? err.message : 'Test runner error',
        diagnostics: [],
        compileTimeMs: 0,
        runTimeMs: 0,
      });
    }
  });

  // Real interactive terminal command execution against the isolated workspace
  app.post('/api/execute/terminal', async (req, res) => {
    try {
      const sessionId = sanitizeId(req.body?.sessionId, 'local');
      const itemId = sanitizeId(req.body?.itemId, 'lesson');
      const commandRaw = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
      const mode =
        req.body?.mode === 'spring-boot' || req.body?.mode === 'sql' || req.body?.mode === 'http-concept'
          ? req.body.mode
          : 'java';
      const files = Array.isArray(req.body?.files) ? (req.body.files as ProjectFile[]) : [];
      const testCases = Array.isArray(req.body?.testCases) ? (req.body.testCases as TestCaseSpec[]) : [];
      const stdin = typeof req.body?.stdin === 'string' ? req.body.stdin : '';

      persistFilesToDisk(sessionId, itemId, files);
      const workspaceKey = `${sessionId}:${itemId}`;

      if (!commandRaw) {
        return res.json({ ok: true, output: '', kind: 'stdout' });
      }

      if (commandRaw === 'help') {
        return res.json({
          ok: true,
          kind: 'info',
          output: [
            'Available commands in JAVA LAB sandbox:',
            '  java Main.java                  Compile and run Java file',
            '  javac Main.java                 Syntax-check & compile Java source',
            '  mvn spring-boot:run             Start Spring Boot backend on :8080',
            '  mvn spring-boot:stop            Stop running Spring Boot backend',
            '  mvn test                        Run automated JUnit & API tests',
            '  curl http://localhost:8080/...  Send HTTP request to running backend',
            '  sql "SELECT * FROM students"    Run SQL query on sandbox DB',
            '  ls / cat <file> / pwd / clear   Inspect workspace files',
          ].join('\n'),
        });
      }

      if (commandRaw === 'pwd') {
        return res.json({ ok: true, kind: 'stdout', output: `/workspace/${itemId}` });
      }

      if (commandRaw === 'whoami') {
        return res.json({ ok: true, kind: 'stdout', output: 'javalab' });
      }

      if (commandRaw.startsWith('echo ')) {
        return res.json({ ok: true, kind: 'stdout', output: commandRaw.slice(5).replace(/^['"]|['"]$/g, '') });
      }

      if (commandRaw === 'ls' || commandRaw === 'ls -la' || commandRaw === 'ls -l' || commandRaw === 'dir') {
        const list = files.map((f) => `${f.readOnly ? 'r--' : 'rw-'}  ${f.path}`).join('\n');
        return res.json({ ok: true, kind: 'stdout', output: list || '(empty workspace)' });
      }

      if (commandRaw.startsWith('cat ')) {
        const target = commandRaw.slice(4).trim();
        const found = files.find((f) => f.name === target || f.path === target || f.path.endsWith(`/${target}`));
        if (!found) {
          return res.json({ ok: false, kind: 'stderr', output: `cat: ${target}: No such file in workspace` });
        }
        return res.json({ ok: true, kind: 'stdout', output: found.content });
      }

      if (commandRaw === 'javac' || commandRaw.startsWith('javac ')) {
        const { diagnostics, stderr } = validateJavaSyntax(files);
        if (diagnostics.length > 0) {
          return res.json({ ok: false, kind: 'stderr', output: stderr, diagnostics });
        }
        return res.json({
          ok: true,
          kind: 'success',
          output: `Compiled ${files.filter((f) => f.language === 'java').length} Java source file(s) with 0 errors.`,
          diagnostics: [],
        });
      }

      if (commandRaw === 'java' || commandRaw.startsWith('java ')) {
        const result = runStandaloneJava(files, stdin);
        return res.json({
          ok: result.success,
          kind: result.success ? 'stdout' : 'stderr',
          output: result.success ? result.stdout || '(program exited with code 0, no output)' : result.stderr,
          diagnostics: result.diagnostics,
          executionResult: result,
        });
      }

      if (
        commandRaw === 'mvn spring-boot:run' ||
        commandRaw === 'mvn clean spring-boot:run' ||
        commandRaw === './mvnw spring-boot:run'
      ) {
        const result = startSpringBootServer(workspaceKey, files);
        return res.json({
          ok: result.success,
          kind: result.success ? 'success' : 'stderr',
          output: result.success ? result.stdout : result.stderr,
          diagnostics: result.diagnostics,
          serverStarted: result.serverStarted,
          endpoints: result.endpoints,
          executionResult: result,
        });
      }

      if (commandRaw === 'mvn spring-boot:stop' || commandRaw === './mvnw spring-boot:stop') {
        const stopped = stopSpringBootServer(workspaceKey);
        return res.json({
          ok: true,
          kind: 'info',
          output: stopped
            ? 'Tomcat server on port 8080 stopped gracefully.'
            : 'No Spring Boot server is currently running.',
          serverStopped: true,
        });
      }

      if (commandRaw === 'mvn test' || commandRaw === 'mvn clean test' || commandRaw === './mvnw test') {
        const result = runTestSuite(workspaceKey, mode, files, testCases);
        return res.json({
          ok: result.success,
          kind: result.success ? 'success' : 'stderr',
          output: result.success ? result.stdout : `${result.stdout}\n${result.stderr}`.trim(),
          diagnostics: result.diagnostics,
          executionResult: result,
        });
      }

      if (commandRaw.startsWith('curl ')) {
        // Parse curl syntax including -X, -H headers, -d JSON, and -F multipart fields/files
        const methodMatch = commandRaw.match(/-X\s+(GET|POST|PUT|DELETE|PATCH)/i);
        const formMatches = [...commandRaw.matchAll(/-F\s+(['"]?)([^'"\s]+)\1/g)];
        const headerMatches = [...commandRaw.matchAll(/(?:-H|--header)\s+(['"])([\s\S]*?)\1/g)];
        const reqHeaders: Record<string, string> = {};
        for (const hm of headerMatches) {
          const colon = hm[2].indexOf(':');
          if (colon !== -1) {
            const hName = hm[2].slice(0, colon).trim();
            const hVal = hm[2].slice(colon + 1).trim();
            if (hName) reqHeaders[hName] = hVal;
          }
        }
        const method = (
          methodMatch?.[1] ||
          (commandRaw.includes(' -d ') || formMatches.length > 0 ? 'POST' : 'GET')
        ).toUpperCase();
        const dataMatch = commandRaw.match(/-d\s+(['"])([\s\S]*?)\1/);
        let body: unknown = undefined;
        let multipartPayload: MultipartPayload | undefined;

        if (formMatches.length > 0) {
          multipartPayload = { files: {}, fields: {} };
          for (const fm of formMatches) {
            const pair = fm[2];
            const eq = pair.indexOf('=');
            if (eq === -1) continue;
            const k = pair.slice(0, eq);
            const v = pair.slice(eq + 1);
            if (v.startsWith('@')) {
              const fname = path.basename(v.slice(1)) || 'upload.txt';
              const matchingFile = files.find((f) => f.name === fname || f.path.endsWith(fname));
              const contentStr = matchingFile?.content ?? `Sample uploaded content for ${fname}`;
              const buf = Buffer.from(contentStr, 'utf8');
              multipartPayload.files[k] = {
                fieldName: k,
                originalFilename: fname,
                contentType: fname.endsWith('.json') ? 'application/json' : 'text/plain',
                size: buf.length,
                buffer: buf,
              };
            } else {
              multipartPayload.fields[k] = v;
            }
          }
        } else if (dataMatch) {
          try {
            body = JSON.parse(dataMatch[2]);
          } catch {
            return res.json({ ok: false, kind: 'stderr', output: 'curl: invalid JSON in -d payload' });
          }
        }

        const urlMatch = commandRaw.match(/(https?:\/\/[^\s'"]+|\/api[^\s'"]*)/);
        const targetUrl = urlMatch?.[1] || '/api/hello';
        const resp = invokeSpringBootEndpoint(workspaceKey, method, targetUrl, body, reqHeaders, multipartPayload);
        let finalStatus = resp.status;
        const extraHeaderLines = resp.headers
          ? Object.entries(resp.headers).map(([hk, hv]) => `< ${hk}: ${hv}`)
          : [];

        if (resp.isBinary && Buffer.isBuffer(resp.body)) {
          const ct = resp.headers?.['Content-Type'] || 'application/octet-stream';
          const preview = resp.body.toString('utf8').slice(0, 400);
          return res.json({
            ok: finalStatus >= 200 && finalStatus < 400,
            kind: finalStatus >= 200 && finalStatus < 400 ? 'http' : 'stderr',
            output: [`< HTTP/1.1 ${finalStatus} (${resp.latencyMs}ms)`, `< Content-Type: ${ct}`, `< Content-Length: ${resp.body.length}`, ...extraHeaderLines.filter((l) => !l.startsWith('< Content-Type:')), '', preview].join('\n'),
          });
        }

        let resolvedBody = resp.body;
        try {
          resolvedBody = await resolveAiTokens(resp.body);
        } catch (aiErr) {
          finalStatus = 502;
          resolvedBody = {
            error: aiErr instanceof Error ? aiErr.message : 'Gemini API request failed',
          };
        }
        return res.json({
          ok: finalStatus >= 200 && finalStatus < 400,
          kind: finalStatus >= 200 && finalStatus < 400 ? 'http' : 'stderr',
          output: [`< HTTP/1.1 ${finalStatus} (${resp.latencyMs}ms)`, `< Content-Type: application/json`, ...extraHeaderLines, '', JSON.stringify(resolvedBody, null, 2)].join('\n'),
        });
      }

      if (
        commandRaw === 'sql' ||
        commandRaw === 'mysql' ||
        commandRaw.startsWith('sql ') ||
        commandRaw.startsWith('mysql ')
      ) {
        const rt = getSpringBootRuntime(workspaceKey);
        const tables = rt?.sqlTables ?? getOrCreateWorkspaceSqlStore(workspaceKey, files);
        let queryText = commandRaw
          .replace(/^(?:sql|mysql)\b/, '')
          .trim();

        // Handle flags like `mysql -e "..."` or `mysql -u root -p -e "..."`
        const execFlagMatch = queryText.match(/(?:^|\s)-e\s+([\s\S]+)$/);
        if (execFlagMatch) {
          queryText = execFlagMatch[1].trim();
        }

        // Unwrap matching outer quotes if user wrapped the full query string
        if (
          (queryText.startsWith('"') && queryText.endsWith('"') && queryText.length >= 2) ||
          (queryText.startsWith("'") && queryText.endsWith("'") && queryText.length >= 2)
        ) {
          queryText = queryText.slice(1, -1).trim();
        }

        if (!queryText) {
          const showRes = executeSqlCommand(tables, 'SHOW TABLES');
          const tblOut = showRes.rows ? formatMySqlTable(showRes.rows) : '';
          return res.json({
            ok: true,
            kind: 'info',
            output: [
              'MySQL 8.0 Sandbox CLI (javalab_db)',
              'Usage:',
              '  sql "SELECT * FROM students;"',
              '  mysql -e "SHOW TABLES;"',
              '  mysql < queries.sql',
              '',
              tblOut,
            ].join('\n'),
          });
        }

        // Support `mysql < file.sql` or `sql file.sql`
        const fileRedirectMatch = queryText.match(/^(?:<\s*)?([^\s]+\.sql)$/i);
        if (fileRedirectMatch) {
          const target = fileRedirectMatch[1];
          const foundFile = files.find(
            (f) => f.name === target || f.path === target || f.path.endsWith(`/${target}`)
          );
          if (!foundFile) {
            return res.json({
              ok: false,
              kind: 'stderr',
              output: `mysql: ${target}: No such .sql file in workspace`,
            });
          }
          queryText = foundFile.content;
        }

        const stmts = splitSqlStatements(queryText);
        if (stmts.length === 0) {
          return res.json({ ok: false, kind: 'stderr', output: 'Empty SQL command.' });
        }

        const outputs: string[] = [];
        for (const stmt of stmts) {
          const sqlRes = executeSqlCommand(tables, stmt.sql);
          if (!sqlRes.success) {
            return res.json({
              ok: false,
              kind: 'stderr',
              output: outputs.length > 0 ? `${outputs.join('\n\n')}\n\n${sqlRes.message}` : sqlRes.message,
            });
          }
          if (sqlRes.rows) {
            outputs.push(`${formatMySqlTable(sqlRes.rows)}\n${sqlRes.message}`);
          } else {
            outputs.push(sqlRes.message);
          }
        }
        return res.json({ ok: true, kind: 'success', output: outputs.join('\n\n') });
      }

      return res.json({
        ok: false,
        kind: 'stderr',
        output: `zsh: command not found: ${commandRaw.split(/\s+/)[0]}. Type 'help' to see supported commands.`,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        kind: 'stderr',
        output: err instanceof Error ? err.message : 'Terminal execution error',
      });
    }
  });

  // Live Frontend Preview & API Tester real proxy to user's sandboxed Spring Boot backend
  app.all('/api/sandbox/:sessionId/:itemId/*', async (req, res) => {
    const sessionId = sanitizeId(req.params.sessionId, 'local');
    const itemId = sanitizeId(req.params.itemId, 'lesson');
    const workspaceKey = `${sessionId}:${itemId}`;
    const prefix = `/api/sandbox/${req.params.sessionId}/${req.params.itemId}`;
    const targetPath = req.originalUrl.slice(prefix.length) || '/';

    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers[k] = v;
    }

    const ctHeader = String(req.headers['content-type'] || '');
    let multipartPayload: MultipartPayload | undefined;
    let bodyPayload: unknown = req.body;
    if (ctHeader.toLowerCase().includes('multipart/form-data') && Buffer.isBuffer(req.body)) {
      multipartPayload = parseMultipartFormData(req.body, ctHeader);
      bodyPayload = undefined;
    }

    const result = invokeSpringBootEndpoint(
      workspaceKey,
      req.method,
      targetPath,
      bodyPayload,
      headers,
      multipartPayload
    );

    res.setHeader('X-JavaLab-Latency-Ms', String(result.latencyMs));
    res.setHeader('X-JavaLab-Log', result.logLine);

    if (result.headers) {
      for (const [hk, hv] of Object.entries(result.headers)) {
        res.setHeader(hk, hv);
      }
    }

    if (result.isBinary && Buffer.isBuffer(result.body)) {
      if (!result.headers?.['Content-Type']) {
        res.setHeader('Content-Type', 'application/octet-stream');
      }
      return res.status(result.status).send(result.body);
    }

    let body = result.body;
    let status = result.status;
    try {
      body = await resolveAiTokens(result.body);
    } catch (aiErr) {
      status = 502;
      body = {
        error: aiErr instanceof Error ? aiErr.message : 'Gemini API request failed',
      };
    }
    const explicitCt =
      result.headers?.['Content-Type'] || result.headers?.['content-type'] || '';
    if (
      typeof body === 'string' &&
      explicitCt &&
      !explicitCt.toLowerCase().includes('application/json')
    ) {
      return res.status(status).send(body);
    }
    return res.status(status).json(body);
  });

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE);
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JAVA LAB server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start JAVA LAB server:', err);
  process.exit(1);
});
