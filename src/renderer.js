'use strict';

/* TypeCraft · renderer
   Une el editor Ace, el compilador de TypeScript y el cuaderno del mentor. */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const STARTER = `// Tu lienzo de TypeScript.
// Escribe, rompe cosas y pregunta.
// No hay ruta obligatoria: solo código y pistas.

type Prioridad = 'alta' | 'media' | 'baja';

interface Tarea {
  titulo: string;
  prioridad: Prioridad;
  hecha?: boolean;
}

const tareas: Tarea[] = [
  { titulo: 'Entender los tipos', prioridad: 'alta' },
  { titulo: 'Practicar interfaces', prioridad: 'media', hecha: true }
];

function pendientes(lista: Tarea[]): Tarea[] {
  return lista.filter((tarea) => !tarea.hecha);
}

console.log(pendientes(tareas));
`;

const DEMO = `// Un ejemplo con dos desajustes de tipos.
// Compila y mira el cuaderno: hay pistas, no la solución.

type Estado = 'pendiente' | 'en-curso' | 'hecho';

interface Tarea {
  titulo: string;
  estado: Estado;
  minutos: number;
  etiquetas?: string[];
}

const tarea: Tarea = {
  titulo: 'Aprender tipos literales',
  estado: 'empezada',
  minutos: '25',
  etiquetas: ['typescript']
};

function resumen(t: Tarea): string {
  return \`\${t.titulo} · \${t.minutos} min\`;
}

console.log(resumen(tarea));
`;

const state = {
  editor: null,
  settings: { strict: true, liveCheck: true, provider: 'pollinations', model: 'openai-fast', fileName: 'mi-espacio.ts' },
  providers: [],
  notesDir: '',
  notesPath: '',
  currentFile: 'mi-espacio.ts',
  currentPath: null,
  dirty: false,
  suppressDirty: false,
  diagnostics: [],
  lastCompile: null,
  compileSeq: 0,
  compileTimer: null,
  autoNotesTimer: null,
  notesMode: 'idle',
  aiBusy: false,
  formProvider: 'pollinations',
  toastTimer: null,
  thinkingTimer: null,
  lastMarkdown: '',
  modalOpen: false
};

const THINKING_LINES = [
  'Leyendo el error y preparando preguntas…',
  'Buscando el concepto que hay detrás…',
  'Escribiendo pistas progresivas…',
  'Pensando en un micro-ejercicio para ti…'
];

function toast(message, { error = false, duration = 4200 } = {}) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = String(message || '');
  el.classList.toggle('is-error', Boolean(error));
  el.classList.add('is-visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove('is-visible'), duration);
}

function providerInfo(id) {
  return state.providers.find((provider) => provider.id === id) || {
    id: 'pollinations',
    label: 'Pollinations',
    tagline: 'IA gratuita · sin clave',
    model: 'openai-fast',
    needsKey: false,
    help: 'https://pollinations.ai'
  };
}

function shortPath(value) {
  const text = String(value || '');
  return text.replace(/^\/home\/[^/]+\//, '~/');
}

function errorCount(diagnostics = state.diagnostics) {
  return diagnostics.filter((item) => item.category !== 'warning').length;
}

function warningCount(diagnostics = state.diagnostics) {
  return diagnostics.filter((item) => item.category === 'warning').length;
}

function updateWindowTitle() {
  document.title = `${state.dirty ? '• ' : ''}${state.currentFile} · TypeCraft`;
}

function setDirty(value) {
  state.dirty = Boolean(value);
  $('#dirtyDot').hidden = !state.dirty;
  updateWindowTitle();
}

function updateFileName(name) {
  state.currentFile = name || 'mi-espacio.ts';
  $('#fileName').textContent = state.currentFile;
  updateWindowTitle();
}

/* ————————————————— editor ————————————————— */

function setupEditor() {
  ace.config.set('basePath', 'vendor/ace');
  ace.config.set('modePath', 'vendor/ace');
  ace.config.set('themePath', 'vendor/ace');

  const editor = ace.edit('editor');
  state.editor = editor;
  editor.setTheme('ace/theme/one_dark');
  editor.session.setMode('ace/mode/typescript');
  editor.session.setUseWorker(false);
  editor.setOptions({
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: '14px',
    showPrintMargin: false,
    showGutter: true,
    highlightActiveLine: true,
    highlightSelectedWord: true,
    displayIndentGuides: true,
    fadeFoldWidgets: true,
    fixedWidthGutter: true,
    scrollPastEnd: 0.35,
    tabSize: 2,
    useSoftTabs: true,
    behavioursEnabled: true,
    wrap: false,
    indentedSoftWrap: false,
    placeholder: ''
  });
  editor.renderer.setPadding(16);
  editor.renderer.setScrollMargin(12, 90, 0, 0);
  editor.session.setValue(STARTER, -1);

  editor.session.on('change', () => {
    if (!state.suppressDirty) setDirty(true);
    if (!state.settings.liveCheck) return;
    clearTimeout(state.compileTimer);
    state.compileTimer = setTimeout(() => {
      runCompile({ reason: 'live' });
    }, 440);
  });

  editor.selection.on('changeCursor', updateCursor);
  updateCursor();
}

function setEditorContent(code, { position = -1 } = {}) {
  state.suppressDirty = true;
  state.editor.session.setValue(code, position);
  state.suppressDirty = false;
  setDirty(false);
}

function updateCursor() {
  const cursor = state.editor.getCursorPosition();
  $('#cursorPos').textContent = `Ln ${cursor.row + 1}, Col ${cursor.column + 1}`;
}

/* ————————————————— compiler ————————————————— */

function setCompileStatus(text, tone = '') {
  const el = $('#compileStatus');
  el.textContent = text;
  el.classList.toggle('is-error', tone === 'error');
  el.classList.toggle('is-ok', tone === 'ok');
}

function renderDiagnostics(result) {
  const diagnostics = result?.diagnostics || [];
  const errors = errorCount(diagnostics);
  const warnings = warningCount(diagnostics);
  const count = $('#problemCount');
  count.textContent = String(errors || warnings);
  count.classList.toggle('has-errors', errors > 0);
  count.classList.toggle('is-clean', errors === 0 && warnings === 0);

  const meta = $('#problemsMeta');
  if (!result) {
    meta.textContent = 'TypeScript está despierto';
  } else if (errors) {
    meta.textContent = `${errors} ${errors === 1 ? 'error' : 'errores'}${warnings ? ` · ${warnings} aviso${warnings === 1 ? '' : 's'}` : ''} · ${result.elapsedMs} ms`;
  } else if (warnings) {
    meta.textContent = `${warnings} aviso${warnings === 1 ? '' : 's'} · ${result.elapsedMs} ms`;
  } else {
    meta.textContent = `Sin errores · ${result.elapsedMs} ms`;
  }

  const body = $('#problemsBody');
  body.innerHTML = '';
  if (!diagnostics.length) {
    const clean = document.createElement('div');
    clean.className = 'clean-state';
    clean.innerHTML = '<span class="clean-dot"></span><span>Sin errores de tipos. Sigue explorando.</span>';
    body.appendChild(clean);
    setCompileStatus(`Sin errores · ${result?.elapsedMs ?? 0} ms`, 'ok');
    return;
  }

  diagnostics.forEach((diagnostic) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `problem-row${diagnostic.category === 'warning' ? ' is-warning' : ''}`;
    row.title = 'Ir a la línea';

    const tag = document.createElement('span');
    tag.className = 'problem-tag';
    tag.textContent = `TS${diagnostic.code}`;

    const message = document.createElement('span');
    message.className = 'problem-message';
    message.textContent = diagnostic.message;

    const loc = document.createElement('span');
    loc.className = 'problem-loc';
    loc.textContent = diagnostic.line ? `Ln ${diagnostic.line}:${diagnostic.column}` : '—';

    row.append(tag, message, loc);
    row.addEventListener('click', () => {
      if (!diagnostic.line) return;
      state.editor.gotoLine(diagnostic.line, Math.max(0, (diagnostic.column || 1) - 1), true);
      state.editor.focus();
    });
    body.appendChild(row);
  });

  setCompileStatus(
    errors
      ? `${errors} ${errors === 1 ? 'error' : 'errores'} · ${result.elapsedMs} ms`
      : `Sin errores · ${result.elapsedMs} ms`,
    errors ? 'error' : 'ok'
  );
}

function setAnnotations(diagnostics) {
  state.editor.session.setAnnotations(
    (diagnostics || []).map((diagnostic) => ({
      row: Math.max(0, (diagnostic.line || 1) - 1),
      column: Math.max(0, (diagnostic.column || 1) - 1),
      text: `TS${diagnostic.code}: ${diagnostic.message}`,
      type: diagnostic.category === 'warning' ? 'warning' : 'error'
    }))
  );
}

async function runCompile({ reason = 'manual', navigate = false } = {}) {
  const seq = ++state.compileSeq;
  const code = state.editor.getValue();
  const fileName = state.currentFile;
  setCompileStatus('Compilando…');
  let result;
  try {
    result = await window.api.compile({ code, fileName, strict: Boolean(state.settings.strict) });
  } catch (error) {
    setCompileStatus('El compilador no respondió', 'error');
    toast(`No se pudo compilar: ${error.message}`, { error: true });
    return null;
  }
  if (seq !== state.compileSeq) return null;

  state.lastCompile = result;
  state.diagnostics = result.diagnostics || [];
  renderDiagnostics(result);
  setAnnotations(state.diagnostics);
  $('#output').textContent = result.js || '// La salida aparecerá aquí cuando compile.';
  if (navigate && state.diagnostics.length) {
    const first = state.diagnostics.find((item) => item.line);
    if (first) state.editor.gotoLine(first.line, Math.max(0, (first.column || 1) - 1), true);
  }
  if (reason === 'live') maybeRevealLocalNotes();
  return result;
}

function currentPayload(result = state.lastCompile) {
  return {
    code: state.editor.getValue(),
    diagnostics: result?.diagnostics || state.diagnostics,
    fileName: state.currentFile,
    strict: Boolean(state.settings.strict)
  };
}

/* ————————————————— notes ————————————————— */

function renderNotes(markdown) {
  if (!markdown) return;
  const html = marked.parse(markdown, { gfm: true, breaks: false });
  const safe = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target']
  });
  const view = $('#notesView');
  view.innerHTML = safe;
  view.querySelectorAll('a[href]').forEach((anchor) => {
    const href = anchor.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href)) {
      anchor.removeAttribute('target');
      return;
    }
    anchor.setAttribute('rel', 'noreferrer noopener');
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      window.api.openExternal(href);
    });
  });
  view.hidden = false;
  $('#mentorState').hidden = true;
  $('#aiThinking').hidden = true;
  resetNotesScroll();
  state.lastMarkdown = markdown;
}

function resetNotesScroll() {
  const scroller = $('#mentorScroll');
  const previous = scroller.style.scrollBehavior;
  scroller.style.scrollBehavior = 'auto';
  scroller.scrollTop = 0;
  requestAnimationFrame(() => {
    scroller.scrollTop = 0;
    requestAnimationFrame(() => {
      scroller.scrollTop = 0;
      scroller.style.scrollBehavior = previous;
    });
  });
}

function setNotesLabel(text) {
  $('#notesLabel').textContent = text;
}

function setNotesPath(pathValue) {
  if (!pathValue) return;
  state.notesPath = pathValue;
  $('#notesPath').textContent = shortPath(pathValue);
}

function setNotesMode(mode) {
  state.notesMode = mode;
}

function showThinking() {
  $('#mentorState').hidden = true;
  $('#notesView').hidden = true;
  const thinking = $('#aiThinking');
  thinking.hidden = false;
  let index = 0;
  $('#thinkingText').textContent = THINKING_LINES[0];
  clearInterval(state.thinkingTimer);
  state.thinkingTimer = setInterval(() => {
    index = (index + 1) % THINKING_LINES.length;
    $('#thinkingText').textContent = THINKING_LINES[index];
  }, 2600);
}

function hideThinking() {
  clearInterval(state.thinkingTimer);
  state.thinkingTimer = null;
  $('#aiThinking').hidden = true;
}

async function revealLocalNotes(result, { auto = false } = {}) {
  if (!result) return;
  if (auto && state.notesMode !== 'idle') return;
  const fresh = await runCompile({ reason: 'notes' });
  if (!fresh) return;
  if (auto && !errorCount(fresh.diagnostics)) return;
  if (state.notesMode === 'ai') return;
  const payload = currentPayload(fresh);
  payload.useAI = false;
  try {
    const response = await window.api.generateNotes(payload);
    if (!response?.markdown) return;
    setNotesMode('local');
    renderNotes(response.markdown);
    setNotesPath(response.path);
    setNotesLabel(auto ? 'Apuntes locales · el mentor tomó nota' : 'Apuntes locales guardados');
    if (response.success) {
      setNotesLabel('Compilación limpia · sin errores');
    }
  } catch (error) {
    if (!auto) toast(`No se pudieron crear las notas: ${error.message}`, { error: true });
  }
}

function maybeRevealLocalNotes() {
  if (state.notesMode !== 'idle') return;
  clearTimeout(state.autoNotesTimer);
  if (!errorCount(state.diagnostics)) return;
  state.autoNotesTimer = setTimeout(async () => {
    if (state.notesMode !== 'idle') return;
    if (!state.lastCompile || state.lastCompile.ok) return;
    await revealLocalNotes(state.lastCompile, { auto: true });
  }, 1200);
}

function providerLabel(provider) {
  if (!provider) return 'IA';
  if (provider.id === 'pollinations') return `${provider.label} · gratis`;
  if (provider.id === 'local') return 'Solo pistas locales';
  return `${provider.label}${state.settings.hasApiKey ? '' : ' · falta clave'}`;
}

function updateProviderChip() {
  const provider = providerInfo(state.settings.provider);
  const chip = $('#aiChip');
  chip.classList.toggle('is-local', provider.id === 'local');
  $('#aiChipText').textContent = providerLabel(provider);
}

function updateAiLabels() {
  const local = state.settings.provider === 'local';
  $('#aiBtnLabel').textContent = idleAiLabel();
  $('#consultBtn span').textContent = local ? 'Consultar pistas' : 'Consultar mentor';
}

function idleAiLabel() {
  if (state.settings.provider === 'local') return 'Actualizar apuntes locales';
  if (state.notesMode === 'ai') return 'Actualizar mentoría';
  return 'Profundizar con IA';
}

function setAiBusy(busy) {
  state.aiBusy = busy;
  $('#askAiBtn').disabled = busy;
  $('#consultBtn').disabled = busy;
  $('#aiBtnLabel').textContent = busy ? 'El mentor está pensando…' : idleAiLabel();
}

async function askMentor() {
  if (state.aiBusy) return;
  if (state.modalOpen) return;

  const result = await runCompile({ reason: 'manual' });
  if (!result) return;

  const provider = providerInfo(state.settings.provider);
  if (provider.needsKey && !state.settings.hasApiKey) {
    toast('Ese proveedor necesita una clave. Abre Ajustes o usa Pollinations.', { error: true });
    openSettings();
    return;
  }

  setAiBusy(true);
  showThinking();
  try {
    const payload = currentPayload(result);
    payload.useAI = true;
    const response = await window.api.generateNotes(payload);
    if (!response?.markdown) throw new Error('La respuesta llegó vacía.');

    setNotesMode(response.ai ? 'ai' : 'local');
    renderNotes(response.markdown);
    setNotesPath(response.path);

    if (response.success) {
      setNotesLabel('Compilación limpia · siguiente paso');
    } else if (response.ai) {
      setNotesLabel(`Mentoría IA · ${provider.label}`);
      toast('Cuaderno actualizado. Lee las pistas antes de tocar el código.');
    } else if (response.fallback) {
      setNotesLabel('Pistas locales · IA no disponible');
      toast(`No se pudo consultar la IA. Guardé las pistas locales. ${response.error || ''}`.trim(), {
        error: true,
        duration: 6200
      });
    } else {
      setNotesLabel('Apuntes locales guardados');
      if (response.message) toast(response.message);
    }
  } catch (error) {
    toast(`No se pudo generar el cuaderno: ${error.message}`, { error: true, duration: 6000 });
    if (state.lastMarkdown) {
      renderNotes(state.lastMarkdown);
    } else {
      $('#mentorState').hidden = false;
    }
  } finally {
    hideThinking();
    setAiBusy(false);
  }
}

async function loadDemo({ withNotes = true } = {}) {
  setEditorContent(DEMO);
  clearTimeout(state.autoNotesTimer);
  setNotesMode('idle');
  const result = await runCompile({ reason: 'demo', navigate: true });
  if (result && withNotes) await revealLocalNotes(result);
}

/* ————————————————— prompt + external AI ————————————————— */

async function copyPrompt({ open = null } = {}) {
  const result = await runCompile({ reason: 'prompt' });
  if (!result) return;
  try {
    const response = await window.api.getPrompt(currentPayload(result));
    await window.api.copy(response.prompt);
    if (open === 'brave') {
      await window.api.openExternal('https://search.brave.com/');
      toast('Prompt copiado. Pégalo en el chat de Brave Leo.');
    } else if (open === 'google') {
      await window.api.openExternal('https://www.google.com/search?udm=50');
      toast('Prompt copiado. Pégalo en el modo IA de Google.');
    } else {
      toast('Prompt socrático copiado. Puedes pegarlo en la IA que prefieras.');
    }
  } catch (error) {
    toast(`No se pudo copiar el prompt: ${error.message}`, { error: true });
  }
}

/* ————————————————— files ————————————————— */

async function openFile() {
  if (state.dirty && !window.confirm('Hay cambios sin guardar. ¿Quieres abrirlos igualmente y descartar los cambios?')) return;
  try {
    const response = await window.api.openFile();
    if (!response || response.canceled) return;
    setEditorContent(response.content);
    updateFileName(response.name);
    state.currentPath = response.path;
    clearTimeout(state.autoNotesTimer);
    setNotesMode('idle');
    await runCompile({ reason: 'open' });
    toast(`Abierto ${response.name}`);
  } catch (error) {
    toast(`No se pudo abrir el archivo: ${error.message}`, { error: true });
  }
}

async function saveFile() {
  try {
    const response = await window.api.saveFile({
      name: state.currentFile,
      content: state.editor.getValue()
    });
    if (!response || response.canceled) return;
    state.currentPath = response.path;
    updateFileName(response.name);
    setDirty(false);
    toast(`Guardado en ${shortPath(response.path)}`);
  } catch (error) {
    toast(`No se pudo guardar: ${error.message}`, { error: true });
  }
}

/* ————————————————— tabs + panels ————————————————— */

function setTab(tab) {
  const isOutput = tab === 'output';
  $('#tabCode').classList.toggle('is-active', !isOutput);
  $('#tabOutput').classList.toggle('is-active', isOutput);
  $('#tabCode').setAttribute('aria-selected', String(!isOutput));
  $('#tabOutput').setAttribute('aria-selected', String(isOutput));
  $('#outputPane').hidden = !isOutput;
  if (!isOutput) state.editor.resize(true);
}

function toggleProblems(force) {
  const panel = $('#problemsPanel');
  const collapsed = typeof force === 'boolean' ? !force : !panel.classList.contains('collapsed');
  panel.classList.toggle('collapsed', collapsed);
  $('#problemsToggle').setAttribute('aria-expanded', String(!collapsed));
  $('#problemsToggle').setAttribute('aria-label', collapsed ? 'Expandir problemas' : 'Contraer problemas');
}

/* ————————————————— settings ————————————————— */

function buildProviderGrid() {
  const grid = $('#providerGrid');
  grid.innerHTML = '';
  state.providers.forEach((provider) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'provider-card';
    card.dataset.provider = provider.id;
    card.setAttribute('aria-pressed', 'false');

    const radio = document.createElement('span');
    radio.className = 'provider-radio';

    const copy = document.createElement('span');
    copy.className = 'provider-copy';
    const strong = document.createElement('strong');
    strong.textContent = provider.label;
    if (!provider.needsKey) {
      const badge = document.createElement('span');
      badge.className = 'provider-badge';
      badge.textContent = provider.id === 'local' ? 'offline' : 'sin clave';
      strong.appendChild(badge);
    }
    const small = document.createElement('small');
    small.textContent = provider.tagline;
    copy.append(strong, small);
    card.append(radio, copy);

    card.addEventListener('click', () => selectProvider(provider.id));
    grid.appendChild(card);
  });
}

function providerNoteText(provider) {
  if (provider.id === 'pollinations') {
    return 'Servicio gratuito sin registro. Puede tardar o limitar peticiones en horas punta. Si falla, TypeCraft guarda las pistas locales.';
  }
  if (provider.id === 'gemini') {
    return 'Clave gratuita de Google AI Studio. Se guarda cifrada en este equipo y solo se envía a Google al consultar.';
  }
  if (provider.id === 'groq') {
    return 'Clave gratuita de Groq. Respuestas rápidas con modelos abiertos. Se guarda cifrada en este equipo.';
  }
  return 'No se envía nada a internet. El cuaderno se construye con la base local de pistas y la documentación oficial.';
}

function selectProvider(id) {
  const provider = providerInfo(id);
  state.formProvider = id;
  $$('.provider-card').forEach((card) => {
    const active = card.dataset.provider === id;
    card.classList.toggle('is-active', active);
    card.setAttribute('aria-pressed', String(active));
  });
  $('#modelInput').value = provider.model || '';
  $('#providerNote').textContent = providerNoteText(provider);
  const local = provider.id === 'local';
  $('#connectionFields').hidden = local;
  $('#connectionLocal').hidden = !local;
  const keyField = $('#keyField');
  keyField.hidden = !provider.needsKey;
  const help = $('#providerHelpLink');
  help.hidden = local || !provider.help;
  if (provider.help) help.dataset.url = provider.help;
  $('#providerHelpText').textContent = provider.needsKey ? 'Cómo conseguir una clave' : 'Más sobre el proveedor';
  if (provider.needsKey) {
    const stored = state.settings.provider === id && state.settings.hasApiKey;
    $('#keyInput').placeholder = stored ? 'Clave guardada · escribe otra para reemplazarla' : 'Pega tu clave aquí';
    $('#keyInput').value = '';
    $('#keyHint').textContent = stored ? 'guardada' : 'necesaria';
  }
}

function fillSettingsForm() {
  const provider = providerInfo(state.settings.provider);
  selectProvider(provider.id);
  $('#strictToggle').checked = Boolean(state.settings.strict);
  $('#notesDirLabel').textContent = shortPath(state.notesDir || state.settings.notesDir || '—');
  $('#settingsVersion').textContent = `TypeCraft ${state.appVersion || '1.0.0'} · TypeScript ${state.typescriptVersion || '5.9'}`;
  $('#notesDirLabel').title = state.notesDir || state.settings.notesDir || '';
}

function openSettings() {
  if (!state.providers.length) return;
  fillSettingsForm();
  const modal = $('#settingsModal');
  modal.hidden = false;
  state.modalOpen = true;
  setTimeout(() => {
    const active = document.querySelector('.provider-card.is-active');
    if (active) active.focus();
  }, 80);
}

function closeSettings() {
  $('#settingsModal').hidden = true;
  state.modalOpen = false;
  state.editor.focus();
}

async function saveSettings() {
  const provider = providerInfo(state.formProvider);
  const typedKey = $('#keyInput').value.trim();
  if (provider.needsKey && !typedKey && !(state.settings.provider === provider.id && state.settings.hasApiKey)) {
    toast(`Añade una clave para ${provider.label} o elige Pollinations.`, { error: true });
    $('#keyInput').focus();
    return;
  }
  const payload = {
    provider: provider.id,
    model: provider.id === 'local' ? '' : ($('#modelInput').value.trim() || provider.model),
    strict: $('#strictToggle').checked,
    liveCheck: Boolean(state.settings.liveCheck),
    notesDir: state.notesDir || state.settings.notesDir,
    fileName: state.currentFile
  };
  if (typedKey) payload.apiKey = typedKey;

  const button = $('#saveSettingsBtn');
  button.disabled = true;
  button.textContent = 'Guardando…';
  try {
    const response = await window.api.saveSettings(payload);
    state.settings = response.settings;
    state.providers = response.providers || state.providers;
    state.notesDir = response.notesDir;
    state.appVersion = response.appVersion;
    state.typescriptVersion = response.typescriptVersion;
    setNotesPath(response.notesPath);
    $('#notesDirLabel').textContent = shortPath(response.notesDir);
    updateProviderChip();
    updateAiLabels();
    $('#strictBadge').textContent = state.settings.strict ? 'estricto' : 'flexible';
    $('#liveToggle').checked = Boolean(state.settings.liveCheck);
    $('#tsVersion').textContent = state.typescriptVersion || '5.9';
    $('#settingsVersion').textContent = `TypeCraft ${state.appVersion} · TypeScript ${state.typescriptVersion}`;
    closeSettings();
    toast('Ajustes guardados.');
    await runCompile({ reason: 'settings' });
  } catch (error) {
    toast(`No se pudieron guardar los ajustes: ${error.message}`, { error: true });
  } finally {
    button.disabled = false;
    button.textContent = 'Guardar ajustes';
  }
}

async function chooseNotesFolder() {
  try {
    const response = await window.api.chooseNotesFolder();
    if (!response || response.canceled) return;
    state.notesDir = response.notesDir;
    state.notesPath = response.notesPath;
    state.settings.notesDir = response.notesDir;
    $('#notesDirLabel').textContent = shortPath(response.notesDir);
    $('#notesDirLabel').title = response.notesDir;
    setNotesPath(response.notesPath);
    toast('Carpeta de notas actualizada.');
  } catch (error) {
    toast(`No se pudo elegir la carpeta: ${error.message}`, { error: true });
  }
}

/* ————————————————— boot + bindings ————————————————— */

async function loadInitialSettings() {
  try {
    const response = await window.api.getSettings();
    state.settings = response.settings;
    state.providers = response.providers || [];
    state.notesDir = response.notesDir;
    state.notesPath = response.notesPath;
    state.appVersion = response.appVersion;
    state.typescriptVersion = response.typescriptVersion;
    state.currentFile = state.settings.fileName || 'mi-espacio.ts';
    updateFileName(state.currentFile);
    setNotesPath(response.notesPath);
    $('#tsVersion').textContent = response.typescriptVersion || '5.9';
    $('#strictBadge').textContent = state.settings.strict ? 'estricto' : 'flexible';
    $('#liveToggle').checked = Boolean(state.settings.liveCheck);
    $('#settingsVersion').textContent = `TypeCraft ${response.appVersion} · TypeScript ${response.typescriptVersion}`;
    buildProviderGrid();
    updateProviderChip();
    updateAiLabels();
  } catch (error) {
    toast(`No se pudo cargar la configuración: ${error.message}`, { error: true });
  }
}

function bindWindowControls() {
  $('#winMin').addEventListener('click', () => window.api.window.minimize());
  $('#winMax').addEventListener('click', () => window.api.window.maximize());
  $('#winClose').addEventListener('click', () => window.api.window.close());
  const applyMaximized = (maximized) => {
    const use = $('#winMax use');
    use.setAttribute('href', maximized ? '#i-restore' : '#i-maximize');
    $('#winMax').setAttribute('aria-label', maximized ? 'Restaurar' : 'Maximizar');
    $('#winMax').title = maximized ? 'Restaurar' : 'Maximizar';
  };
  window.api.onMaximizedChange(applyMaximized);
  window.api.window.isMaximized().then(applyMaximized).catch(() => {});
}

function bindActions() {
  $('#fileChip').addEventListener('click', openFile);
  $('#openFileBtn').addEventListener('click', openFile);
  $('#saveFileBtn').addEventListener('click', saveFile);
  $('#settingsBtn').addEventListener('click', openSettings);
  $('#mentorSettingsBtn').addEventListener('click', openSettings);
  $('#consultBtn').addEventListener('click', askMentor);
  $('#askAiBtn').addEventListener('click', askMentor);
  $('#demoBtn').addEventListener('click', () => loadDemo());
  $('#welcomeDemoBtn').addEventListener('click', () => loadDemo());
  $('#tabCode').addEventListener('click', () => setTab('code'));
  $('#tabOutput').addEventListener('click', () => setTab('output'));
  $('#copyJsBtn').addEventListener('click', async () => {
    await window.api.copy($('#output').textContent || '');
    toast('JavaScript copiado.');
  });
  $('#problemsToggle').addEventListener('click', () => toggleProblems());
  $('#strictBadge').addEventListener('click', openSettings);
  $('#openNotesBtn').addEventListener('click', async () => {
    const response = await window.api.openNotes();
    if (!response?.opened) {
      if (response?.error) toast(`No se pudo abrir el archivo: ${response.error}`, { error: true });
      else toast('Todavía no hay notas. Compila con un error para crear el cuaderno.');
    }
  });
  $('#notesFolderBtn').addEventListener('click', async () => {
    const response = await window.api.openNotesFolder();
    if (response?.error) toast(`No se pudo abrir la carpeta: ${response.error}`, { error: true });
  });
  $('#copyPromptBtn').addEventListener('click', () => copyPrompt());
  $('#braveBtn').addEventListener('click', () => copyPrompt({ open: 'brave' }));
  $('#googleBtn').addEventListener('click', () => copyPrompt({ open: 'google' }));
  $('#liveToggle').addEventListener('change', async (event) => {
    state.settings.liveCheck = event.target.checked;
    if (state.settings.liveCheck) {
      runCompile({ reason: 'live-toggle' });
    } else {
      clearTimeout(state.compileTimer);
      setCompileStatus('Chequeo en vivo desactivado');
    }
    try {
      const response = await window.api.saveSettings({ ...state.settings, liveCheck: state.settings.liveCheck });
      state.settings = response.settings;
    } catch (error) {
      /* persistir el toggle es secundario */
    }
  });

  $$('[data-close-settings]').forEach((element) => {
    element.addEventListener('click', closeSettings);
  });
  $('#saveSettingsBtn').addEventListener('click', saveSettings);
  $('#chooseNotesBtn').addEventListener('click', chooseNotesFolder);
  $('#toggleKeyBtn').addEventListener('click', () => {
    const input = $('#keyInput');
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    $('#toggleKeyBtn').innerHTML = `<svg class="icon"><use href="#${visible ? 'i-eye' : 'i-eye-off'}"/></svg>`;
  });
  $('#providerHelpLink').addEventListener('click', () => {
    const url = $('#providerHelpLink').dataset.url;
    if (url) window.api.openExternal(url);
  });

  window.addEventListener('keydown', (event) => {
    const mod = event.ctrlKey || event.metaKey;
    if (event.key === 'Escape' && state.modalOpen) {
      event.preventDefault();
      closeSettings();
      return;
    }
    if (!mod) return;
    const key = event.key.toLowerCase();
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (state.modalOpen) saveSettings();
      else askMentor();
    } else if (key === 's') {
      event.preventDefault();
      saveFile();
    } else if (key === 'o') {
      event.preventDefault();
      openFile();
    }
  }, true);
}

async function boot() {
  setupEditor();
  bindWindowControls();
  bindActions();
  await loadInitialSettings();
  await runCompile({ reason: 'init' });
  setTimeout(() => {
    const bootEl = $('#boot');
    bootEl.classList.add('is-done');
    setTimeout(() => bootEl.remove(), 600);
  }, 280);
}

boot().catch((error) => {
  const bootEl = $('#boot');
  if (bootEl) {
    bootEl.innerHTML = `<div class="boot-name">No se pudo iniciar TypeCraft</div><div class="boot-track"><span></span></div>`;
  }
  console.error(error);
  toast(`Error al iniciar: ${error.message}`, { error: true, duration: 9000 });
});
