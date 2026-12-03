'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, clipboard, safeStorage, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const ts = require('typescript');
const {
  PROVIDERS,
  buildLocalNotes,
  buildEnrichedNotes,
  buildPrompt,
  consultMentor,
  formatWhen
} = require('./mentor');

app.setName('TypeCraft');
nativeTheme.themeSource = 'dark';

const DEFAULT_FILE = 'mi-espacio.ts';
const DEFAULT_MODEL = 'openai-fast';
const PACKAGED_LIB_DIR = path.join(process.resourcesPath, 'tslib');
const LIB_DIR = fs.existsSync(PACKAGED_LIB_DIR) ? PACKAGED_LIB_DIR : path.join(__dirname, 'src', 'vendor', 'tslib');
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');
const SECRET_FILE = () => path.join(app.getPath('userData'), 'secret.bin');
const NOTES_FILE = 'notas-mentor.md';

let mainWindow = null;
let settings = null;
let settingsLoaded = false;
let notesQueue = Promise.resolve();

function defaultNotesDir() {
  try {
    return path.join(app.getPath('documents'), 'TypeCraft', 'Notas');
  } catch (error) {
    return path.join(app.getPath('userData'), 'Notas');
  }
}

function defaultSettings() {
  return {
    provider: 'pollinations',
    model: DEFAULT_MODEL,
    strict: true,
    liveCheck: true,
    notesDir: defaultNotesDir(),
    fileName: DEFAULT_FILE
  };
}

function loadSecret() {
  try {
    const raw = fs.readFileSync(SECRET_FILE());
    const text = raw.toString('utf8');
    if (text.startsWith('enc:')) {
      if (!safeStorage.isEncryptionAvailable()) return '';
      return safeStorage.decryptString(Buffer.from(text.slice(4), 'base64'));
    }
    if (text.startsWith('b64:')) return Buffer.from(text.slice(4), 'base64').toString('utf8');
    return '';
  } catch (error) {
    return '';
  }
}

function saveSecret(apiKey) {
  try {
    if (!apiKey) {
      try { fs.unlinkSync(SECRET_FILE()); } catch (error) { /* no existía */ }
      return;
    }
    let value;
    if (safeStorage.isEncryptionAvailable()) {
      value = 'enc:' + safeStorage.encryptString(apiKey).toString('base64');
    } else {
      value = 'b64:' + Buffer.from(apiKey, 'utf8').toString('base64');
    }
    fs.mkdirSync(path.dirname(SECRET_FILE()), { recursive: true });
    fs.writeFileSync(SECRET_FILE(), value, { mode: 0o600 });
  } catch (error) {
    console.error('No se pudo guardar la clave:', error.message);
  }
}

function loadSettings() {
  const base = defaultSettings();
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(SETTINGS_FILE(), 'utf8'));
  } catch (error) {
    saved = {};
  }
  const merged = {
    ...base,
    ...(saved && typeof saved === 'object' ? saved : {})
  };
  if (!PROVIDERS[merged.provider]) merged.provider = base.provider;
  merged.model = typeof merged.model === 'string' ? merged.model.slice(0, 100) : base.model;
  merged.strict = Boolean(merged.strict);
  merged.liveCheck = Boolean(merged.liveCheck);
  merged.notesDir = typeof merged.notesDir === 'string' && merged.notesDir.trim() ? merged.notesDir : base.notesDir;
  merged.fileName = typeof merged.fileName === 'string' && merged.fileName.trim() ? path.basename(merged.fileName) : base.fileName;
  merged.apiKey = loadSecret();
  settings = merged;
  settingsLoaded = true;
  return settings;
}

async function persistSettings(next) {
  const provider = PROVIDERS[next.provider] ? next.provider : 'pollinations';
  const providerInfo = PROVIDERS[provider];
  const notesDir = String(next.notesDir || defaultNotesDir()).trim() || defaultNotesDir();
  const safe = {
    provider,
    model: String(next.model || providerInfo.model || (provider === 'local' ? '' : DEFAULT_MODEL)).trim().slice(0, 100),
    strict: Boolean(next.strict),
    liveCheck: Boolean(next.liveCheck),
    notesDir,
    fileName: path.basename(String(next.fileName || DEFAULT_FILE).trim() || DEFAULT_FILE)
  };
  await fsp.mkdir(notesDir, { recursive: true }).catch(() => {});
  await fsp.mkdir(app.getPath('userData'), { recursive: true });
  await fsp.writeFile(SETTINGS_FILE(), JSON.stringify(safe, null, 2), 'utf8');
  const incomingKey = typeof next.apiKey === 'string' ? next.apiKey.trim() : settings.apiKey;
  saveSecret(incomingKey);
  settings = { ...safe, apiKey: incomingKey };
  return getSettingsPayload();
}

function getSettingsPayload() {
  const provider = PROVIDERS[settings.provider] || PROVIDERS.pollinations;
  const { apiKey, ...publicSettings } = settings;
  return {
    settings: { ...publicSettings, hasApiKey: Boolean(apiKey) },
    providers: Object.values(PROVIDERS).map((item) => ({
      id: item.id,
      label: item.label,
      tagline: item.tagline,
      model: item.model,
      needsKey: item.needsKey,
      help: item.help
    })),
    notesPath: path.join(settings.notesDir, NOTES_FILE),
    notesDir: settings.notesDir,
    typescriptVersion: ts.version,
    appVersion: app.getVersion()
  };
}

function ensureNotesDir() {
  try {
    fs.mkdirSync(settings.notesDir, { recursive: true });
    fs.accessSync(settings.notesDir, fs.constants.W_OK);
    return settings.notesDir;
  } catch (error) {
    const fallback = path.join(app.getPath('userData'), 'Notas');
    fs.mkdirSync(fallback, { recursive: true });
    settings.notesDir = fallback;
    return fallback;
  }
}

function writeNotesFile(markdown) {
  ensureNotesDir();
  const target = path.join(settings.notesDir, NOTES_FILE);
  const temp = path.join(settings.notesDir, `.${NOTES_FILE}.tmp`);
  notesQueue = notesQueue.then(async () => {
    await fsp.writeFile(temp, markdown, 'utf8');
    await fsp.rename(temp, target);
  }).catch(async (error) => {
    console.error('No se pudieron guardar las notas:', error.message);
    await fsp.writeFile(target, markdown, 'utf8').catch(() => {});
  });
  return notesQueue.then(() => target);
}

function sanitizeDiagnostics(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 50).filter((item) => item && typeof item === 'object').map((item) => ({
    code: Number(item.code) || 0,
    message: String(item.message || '').slice(0, 900),
    line: Number(item.line) || null,
    column: Number(item.column) || null,
    sourceLine: String(item.sourceLine || '').slice(0, 400),
    category: item.category === 'warning' ? 'warning' : 'error'
  }));
}

function sanitizeNotesPayload(payload = {}) {
  return {
    code: String(payload.code || '').slice(0, 120000),
    diagnostics: sanitizeDiagnostics(payload.diagnostics),
    fileName: path.basename(String(payload.fileName || settings.fileName || DEFAULT_FILE)).slice(0, 160),
    strict: payload.strict === undefined ? settings.strict : Boolean(payload.strict)
  };
}

function buildSuccessNote(payload) {
  const when = formatWhen();
  return [
    '# Cuaderno del mentor · TypeCraft',
    '',
    `> ${when} · \`${payload.fileName}\` · sin errores`,
    '',
    '## El compilador está en calma',
    '',
    'El código compila con la configuración actual. Eso no significa que esté terminado: significa que los tipos son coherentes.',
    '',
    '## Para seguir aprendiendo',
    '',
    '- Explica en una frase qué garantiza cada tipo que has declarado.',
    '- Prueba a añadir un caso límite: un valor vacío, un array sin elementos o un dato opcional.',
    '- Si quieres, cambia una firma y observa qué errores aparecen. Romper código a propósito es una gran forma de aprender.',
    '',
    '---',
    '',
    '*Notas generadas localmente por TypeCraft.*',
    ''
  ].join('\n');
}

function formatDiagnostic(diagnostic) {
  const category = diagnostic.category === ts.DiagnosticCategory.Warning ? 'warning' : 'error';
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ');
  const result = {
    code: diagnostic.code,
    category,
    message: message.slice(0, 1200),
    line: null,
    column: null,
    sourceLine: '',
    length: 0
  };
  if (diagnostic.file && typeof diagnostic.start === 'number') {
    const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
    result.line = position.line + 1;
    result.column = position.character + 1;
    result.length = diagnostic.length || 0;
    const sourceLine = diagnostic.file.text.split(/\r?\n/)[position.line] || '';
    result.sourceLine = sourceLine.slice(0, 400);
  }
  return result;
}

function compileTypeScript(payload = {}) {
  const code = String(payload.code || '').slice(0, 120000);
  const baseName = path.basename(String(payload.fileName || DEFAULT_FILE));
  const fileName = /\.(ts|tsx)$/i.test(baseName) ? baseName : `${baseName}.ts`;
  const strict = payload.strict === undefined ? settings.strict : Boolean(payload.strict);
  const started = Date.now();

  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    libReplacement: false,
    strict,
    noEmitOnError: false,
    skipLibCheck: true,
    esModuleInterop: true,
    allowSyntheticDefaultImports: true,
    forceConsistentCasingInFileNames: true,
    moduleDetection: ts.ModuleDetectionKind.Force,
    types: []
  };

  let diagnostics = [];
  let js = '';
  let version = ts.version;

  try {
    const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
    const host = ts.createCompilerHost(options, true);
    const originalGetSourceFile = host.getSourceFile.bind(host);
    const originalReadFile = host.readFile.bind(host);
    const originalFileExists = host.fileExists.bind(host);

    host.getSourceFile = (name, languageVersion, onError, shouldCreateNewSourceFile) => {
      if (path.basename(name) === fileName) return source;
      return originalGetSourceFile(name, languageVersion, onError, shouldCreateNewSourceFile);
    };
    host.readFile = (name) => (path.basename(name) === fileName ? code : originalReadFile(name));
    host.fileExists = (name) => (path.basename(name) === fileName ? true : originalFileExists(name));
    host.writeFile = () => {};
    host.getDefaultLibLocation = () => LIB_DIR;
    host.getDefaultLibFileName = () => path.join(LIB_DIR, 'lib.es2022.full.d.ts');

    const program = ts.createProgram({ rootNames: [fileName], options, host });
    const raw = ts.getPreEmitDiagnostics(program)
      .filter((diagnostic) => !diagnostic.file || path.basename(diagnostic.file.fileName) === fileName)
      .map(formatDiagnostic)
      .sort((a, b) => (a.line || 0) - (b.line || 0) || (a.column || 0) - (b.column || 0));

    program.emit(undefined, (outputName, text) => {
      if (/\.js$/i.test(outputName)) js = text;
    });

    diagnostics = raw;
    if (!js) {
      try {
        js = ts.transpileModule(code, { compilerOptions: options }).outputText;
      } catch (error) {
        js = '';
      }
    }
  } catch (error) {
    diagnostics = [{
      code: 0,
      category: 'error',
      message: `No se pudo iniciar el compilador: ${error.message}`,
      line: null,
      column: null,
      sourceLine: '',
      length: 0
    }];
  }

  return {
    ok: diagnostics.filter((item) => item.category === 'error').length === 0,
    diagnostics,
    total: diagnostics.length,
    js,
    strict,
    version,
    target: 'ES2022',
    elapsedMs: Date.now() - started,
    timestamp: new Date().toISOString()
  };
}

async function saveDraftNotes(rawPayload) {
  const payload = sanitizeNotesPayload(rawPayload);
  if (!payload.diagnostics.length) return { markdown: '', path: null, saved: false };
  const markdown = buildLocalNotes(payload);
  const filePath = await writeNotesFile(markdown);
  return { markdown, path: filePath, saved: true, ai: false, timestamp: new Date().toISOString() };
}

async function generateNotes(rawPayload) {
  const payload = sanitizeNotesPayload(rawPayload);
  const useAI = Boolean(rawPayload?.useAI);
  if (!payload.diagnostics.length) {
    const markdown = buildSuccessNote(payload);
    const filePath = await writeNotesFile(markdown);
    return { markdown, path: filePath, saved: true, ai: false, success: true };
  }

  const localMarkdown = buildLocalNotes(payload);
  if (!useAI || settings.provider === 'local') {
    const filePath = await writeNotesFile(localMarkdown);
    return {
      markdown: localMarkdown,
      path: filePath,
      saved: true,
      ai: false,
      local: true,
      message: settings.provider === 'local' ? 'Modo local: estas son las pistas del compilador.' : null
    };
  }

  try {
    const answer = await consultMentor(settings, payload);
    const markdown = buildEnrichedNotes({
      aiText: answer.text,
      payload: {
        ...payload,
        providerLabel: answer.providerLabel,
        model: answer.model
      }
    });
    const filePath = await writeNotesFile(markdown);
    return {
      markdown,
      path: filePath,
      saved: true,
      ai: true,
      provider: answer.provider,
      model: answer.model
    };
  } catch (error) {
    const filePath = await writeNotesFile(localMarkdown);
    return {
      markdown: localMarkdown,
      path: filePath,
      saved: true,
      ai: false,
      fallback: true,
      error: error.message || 'No se pudo consultar a la IA.',
      local: true
    };
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 930,
    minWidth: 1040,
    minHeight: 680,
    frame: false,
    show: false,
    backgroundColor: '#0b0e11',
    title: 'TypeCraft',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('maximize', () => mainWindow.webContents.send('window:maximized', true));
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('window:maximized', false));
  mainWindow.on('closed', () => { mainWindow = null; });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const current = mainWindow.webContents.getURL();
    if (url !== current) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });
}

function windowFromEvent(event) {
  return BrowserWindow.fromWebContents(event.sender);
}

function registerIpc() {
  ipcMain.handle('ts:compile', (event, payload) => compileTypeScript(payload));

  ipcMain.handle('notes:draft', (event, payload) => saveDraftNotes(payload));
  ipcMain.handle('notes:generate', (event, payload) => generateNotes(payload));
  ipcMain.handle('notes:prompt', (event, payload) => {
    const sanitized = sanitizeNotesPayload(payload);
    const { system, user } = buildPrompt(sanitized);
    return {
      prompt: `${system}\n\n---\n\n${user}`,
      diagnostics: sanitized.diagnostics.length
    };
  });
  ipcMain.handle('notes:open', async () => {
    ensureNotesDir();
    const target = path.join(settings.notesDir, NOTES_FILE);
    if (!fs.existsSync(target)) {
      await shell.openPath(settings.notesDir);
      return { opened: false, folder: settings.notesDir };
    }
    const error = await shell.openPath(target);
    return { opened: !error, path: target, error };
  });
  ipcMain.handle('notes:folder', async () => {
    ensureNotesDir();
    const error = await shell.openPath(settings.notesDir);
    return { path: settings.notesDir, opened: !error, error };
  });
  ipcMain.handle('notes:choose', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Elige la carpeta de notas',
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    settings.notesDir = result.filePaths[0];
    await persistSettings({ ...settings, apiKey: settings.apiKey });
    return { canceled: false, notesDir: settings.notesDir, notesPath: path.join(settings.notesDir, NOTES_FILE) };
  });

  ipcMain.handle('settings:get', () => getSettingsPayload());
  ipcMain.handle('settings:save', async (event, next) => persistSettings(next || {}));

  ipcMain.handle('file:open', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Abrir un archivo TypeScript',
      properties: ['openFile'],
      filters: [
        { name: 'TypeScript', extensions: ['ts', 'tsx'] },
        { name: 'Todos los archivos', extensions: ['*'] }
      ]
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    const filePath = result.filePaths[0];
    const stat = await fsp.stat(filePath);
    if (stat.size > 2 * 1024 * 1024) throw new Error('El archivo es demasiado grande para el laboratorio (máx. 2 MB).');
    const content = await fsp.readFile(filePath, 'utf8');
    return { canceled: false, path: filePath, name: path.basename(filePath), content };
  });

  ipcMain.handle('file:save', async (event, payload = {}) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Guardar tu espacio TypeScript',
      defaultPath: path.join(app.getPath('documents'), String(payload.name || settings.fileName || DEFAULT_FILE)),
      filters: [{ name: 'TypeScript', extensions: ['ts'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    await fsp.writeFile(result.filePath, String(payload.content || ''), 'utf8');
    return { canceled: false, path: result.filePath, name: path.basename(result.filePath) };
  });

  ipcMain.handle('clipboard:write', (event, text) => {
    clipboard.writeText(String(text || '').slice(0, 20000));
    return { ok: true };
  });

  ipcMain.handle('open-external', async (event, url) => {
    if (!/^https?:\/\//i.test(String(url))) return { ok: false };
    await shell.openExternal(String(url));
    return { ok: true };
  });

  ipcMain.handle('window:minimize', (event) => {
    windowFromEvent(event)?.minimize();
    return true;
  });
  ipcMain.handle('window:maximize', (event) => {
    const win = windowFromEvent(event);
    if (!win) return false;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
    return win.isMaximized();
  });
  ipcMain.handle('window:close', (event) => {
    windowFromEvent(event)?.close();
    return true;
  });
  ipcMain.handle('window:is-maximized', (event) => Boolean(windowFromEvent(event)?.isMaximized()));
}

const hasLock = app.requestSingleInstanceLock();
if (!hasLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    loadSettings();
    ensureNotesDir();
    registerIpc();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
