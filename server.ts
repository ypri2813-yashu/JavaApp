import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  executeSqlCommand,
  getSpringBootRuntime,
  invokeSpringBootEndpoint,
  runStandaloneJava,
  runTestSuite,
  startSpringBootServer,
  stopSpringBootServer,
  validateJavaSyntax,
} from './server/javaEngine.ts';
import type { ProjectFile, TestCaseSpec } from './src/types/ide.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '.javalab-workspaces');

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

  for (const sf of starterFiles) {
    if (deletedSet.has(sf.path)) continue;
    try {
      const abs = resolveWorkspaceFile(dir, sf.path);
      if (fs.existsSync(abs)) {
        merged.push({ ...sf, content: fs.readFileSync(abs, 'utf8') });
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
  app.post('/api/execute/terminal', (req, res) => {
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
        // Parse basic curl syntax: curl [-X METHOD] [http://localhost:8080]/path [-d 'json']
        const methodMatch = commandRaw.match(/-X\s+(GET|POST|PUT|DELETE|PATCH)/i);
        const method = (methodMatch?.[1] || (commandRaw.includes(' -d ') ? 'POST' : 'GET')).toUpperCase();
        const dataMatch = commandRaw.match(/-d\s+(['"])([\s\S]*?)\1/);
        let body: unknown = undefined;
        if (dataMatch) {
          try {
            body = JSON.parse(dataMatch[2]);
          } catch {
            return res.json({ ok: false, kind: 'stderr', output: 'curl: invalid JSON in -d payload' });
          }
        }
        const urlMatch = commandRaw.match(/(https?:\/\/[^\s'"]+|\/api[^\s'"]*)/);
        const targetUrl = urlMatch?.[1] || '/api/hello';
        const resp = invokeSpringBootEndpoint(workspaceKey, method, targetUrl, body);
        return res.json({
          ok: resp.status >= 200 && resp.status < 400,
          kind: resp.status >= 200 && resp.status < 400 ? 'http' : 'stderr',
          output: `< HTTP/1.1 ${resp.status} (${resp.latencyMs}ms)\n< Content-Type: application/json\n\n${JSON.stringify(resp.body, null, 2)}`,
        });
      }

      if (commandRaw.startsWith('sql ') || commandRaw.startsWith('mysql ')) {
        const query = commandRaw
          .replace(/^(sql|mysql(?:\s+-e)?)\s+/, '')
          .replace(/^['"]|['"]$/g, '');
        const rt = getSpringBootRuntime(workspaceKey);
        const tables = rt?.sqlTables ?? {
          students: [
            { id: 1, name: 'Elena Rostova', email: 'elena@javalab.dev', major: 'Computer Science' },
            { id: 2, name: 'Marcus Chen', email: 'marcus@javalab.dev', major: 'Backend Systems' },
          ],
        };
        const sqlRes = executeSqlCommand(tables, query);
        if (!sqlRes.success) {
          return res.json({ ok: false, kind: 'stderr', output: sqlRes.message });
        }
        const tableOut = sqlRes.rows
          ? `${JSON.stringify(sqlRes.rows, null, 2)}\n${sqlRes.message}`
          : sqlRes.message;
        return res.json({ ok: true, kind: 'success', output: tableOut });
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
  app.all('/api/sandbox/:sessionId/:itemId/*', (req, res) => {
    const sessionId = sanitizeId(req.params.sessionId, 'local');
    const itemId = sanitizeId(req.params.itemId, 'lesson');
    const workspaceKey = `${sessionId}:${itemId}`;
    const prefix = `/api/sandbox/${req.params.sessionId}/${req.params.itemId}`;
    const targetPath = req.originalUrl.slice(prefix.length) || '/';

    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers[k] = v;
    }

    const result = invokeSpringBootEndpoint(workspaceKey, req.method, targetPath, req.body, headers);
    res.setHeader('X-JavaLab-Latency-Ms', String(result.latencyMs));
    res.setHeader('X-JavaLab-Log', result.logLine);
    res.status(result.status).json(result.body);
  });

  const isProd = process.env.NODE_ENV === 'production';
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
