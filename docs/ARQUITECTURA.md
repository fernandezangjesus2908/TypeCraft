# Arquitectura de TypeCraft

Este documento explica cómo está construido TypeCraft, qué hace cada proceso y por qué se tomaron ciertas decisiones. Está pensado para quien quiera mantener, auditar o extender la aplicación.

## Vista general

TypeCraft es una aplicación **Electron** con tres capas:

```text
┌──────────────────────────────────────────────────────────────┐
│ Renderer (src/index.html + renderer.js + styles.css)         │
│ - Editor Ace                                                 │
│ - Panel de problemas y salida JavaScript                     │
│ - Cuaderno del mentor (Markdown)                             │
│ - Ajustes y controles de ventana                             │
│ Contexto aislado, sin Node.js                                │
└───────────────────────────┬──────────────────────────────────┘
                            │ window.api (preload.js)
                            │ IPC con nombres explícitos
┌───────────────────────────▼──────────────────────────────────┐
│ Proceso principal (main.js)                                  │
│ - Ventana frameless                                          │
│ - Compilador TypeScript                                      │
│ - Lectura/escritura de archivos y notas                      │
│ - Ajustes y secretos                                         │
│ - Diálogos nativos, portapapeles, enlaces externos           │
└───────────────────────────┬──────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────┐
│ Motor de mentoría (mentor.js)                                │
│ - Base de pistas locales por código TS                       │
│ - Generación de notas Markdown                               │
│ - Prompt socrático                                           │
│ - Clientes HTTP de Pollinations, Gemini y Groq               │
└──────────────────────────────────────────────────────────────┘
```

La regla de oro: **el renderer no tiene acceso a Node.js ni al sistema de archivos**. Todo lo privilegiado pasa por el proceso principal a través de `preload.js`.

## Procesos y responsabilidades

### `main.js` · proceso principal

- Crea la `BrowserWindow` sin marco, con `contextIsolation: true`, `nodeIntegration: false` y `sandbox: true`.
- Carga `src/index.html` desde disco.
- Registra los handlers IPC.
- Compila el código TypeScript y devuelve diagnósticos y JavaScript.
- Gestiona los ajustes (`settings.json`) y la clave API (`secret.bin`).
- Escribe las notas Markdown de forma atómica.
- Abre diálogos nativos para archivos y carpetas.
- Abre enlaces externos solo si son `http://` o `https://`.
- Bloquea la navegación fuera de la aplicación.

### `preload.js` · puente seguro

Expone un objeto `window.api` con funciones concretas:

| Método | Canal IPC | Uso |
|---|---|---|
| `compile(payload)` | `ts:compile` | Compilar y obtener diagnósticos + JS |
| `saveDraftNotes(payload)` | `notes:draft` | Guardar apuntes locales automáticos |
| `generateNotes(payload)` | `notes:generate` | Generar apuntes locales o con IA |
| `getPrompt(payload)` | `notes:prompt` | Obtener el prompt socrático |
| `openNotes()` | `notes:open` | Abrir el `.md` con la app del sistema |
| `openNotesFolder()` | `notes:folder` | Abrir la carpeta de notas |
| `chooseNotesFolder()` | `notes:choose` | Elegir otra carpeta |
| `getSettings()` | `settings:get` | Leer ajustes y proveedores |
| `saveSettings(payload)` | `settings:save` | Guardar ajustes y clave |
| `openFile()` | `file:open` | Diálogo para abrir `.ts` |
| `saveFile(payload)` | `file:save` | Diálogo para guardar `.ts` |
| `copy(text)` | `clipboard:write` | Copiar prompt o JavaScript |
| `openExternal(url)` | `open-external` | Abrir un enlace validado |
| `window.*` | `window:*` | Minimizar, maximizar, cerrar |

El renderer nunca recibe objetos de Node ni funciones del sistema. Solo datos serializables, incluida la ruta de las notas o del archivo que el usuario elige.

### `src/renderer.js` · interfaz

- Configura Ace con el modo TypeScript y el tema One Dark.
- Escucha los cambios del editor y programa una compilación con debounce cuando el chequeo en vivo está activo.
- Pinta los diagnósticos, permite saltar a la línea del error y muestra el JavaScript generado.
- Decide cuándo mostrar el cuaderno local y cuándo pedir la mentoría IA.
- Conserva las notas de IA: una compilación posterior no las sobrescribe automáticamente.
- Gestiona ajustes, atajos, toasts y controles de ventana.

## El compilador

TypeCraft usa el paquete oficial `typescript` (5.9.3) desde el proceso principal. No hay un servidor ni un `tsc` externo: se llama a la API del compilador.

### Pipeline

1. Se sanea el payload: código máximo de 120 000 caracteres, nombre de archivo normalizado, `strict` booleano.
2. Se crea un `SourceFile` en memoria con `ts.createSourceFile`.
3. Se construyen las opciones:

   ```js
   {
     target: ts.ScriptTarget.ES2022,
     module: ts.ModuleKind.ESNext,
     moduleResolution: ts.ModuleResolutionKind.Bundler,
     lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
     libReplacement: false,
     strict,
     noEmitOnError: false,
     skipLibCheck: true,
     // ...
   }
   ```

4. Se crea un `CompilerHost` y se interceptan `getSourceFile`, `readFile` y `fileExists` para que el archivo del usuario viva en memoria, sin escribirlo a disco.
5. Se fuerza la ubicación de las librerías estándar con `host.getDefaultLibLocation()` y `host.getDefaultLibFileName()`.
6. `ts.getPreEmitDiagnostics(program)` devuelve los errores. Se filtran para mostrar solo los del archivo del usuario.
7. `program.emit()` genera el JavaScript. Si el emit no produce nada, se usa `ts.transpileModule` como respaldo.
8. Cada diagnóstico se convierte a un objeto con código, mensaje, línea, columna, longitud y la línea de código afectada.

### Por qué las librerías `tslib` están fuera del asar

Electron empaqueta el código en `app.asar`. Por defecto, `electron-builder` excluye los archivos `*.d.ts` del asar. Sin las librerías estándar de TypeScript (`lib.es2022.d.ts`, `lib.dom.d.ts`, etc.), el compilador falla con errores como:

```text
TS2318: Cannot find global type 'Array'.
```

Para evitarlo:

- Las 99 librerías se copian a `src/vendor/tslib/` durante el desarrollo.
- `package.json` las publica como `extraResources` en `resources/tslib/`.
- `main.js` elige `process.resourcesPath/tslib` cuando existe (app empaquetada) y `src/vendor/tslib` en desarrollo.

Esta fue una corrección importante de la versión 1.0.0: el primer AppImage compilaba con 16 errores TS2318 porque las librerías no llegaban al paquete.

### Limitaciones del compilador

- Se compila **un solo archivo**. Los imports relativos no se resuelven contra archivos reales.
- No se instalan paquetes de npm en el entorno del usuario.
- No se ejecuta el JavaScript generado; solo se muestra.
- El objetivo es aprender tipos, no construir una aplicación completa.

## Flujo de notas

### Apuntes locales automáticos

1. El renderer detecta el primer error de una compilación.
2. Llama a `notes:draft` con código y diagnósticos.
3. `main.js` genera Markdown con `buildLocalNotes()`.
4. `writeNotesFile()` escribe primero un archivo temporal y luego hace `rename` para evitar archivos a medias. Las escrituras se serializan con una cola (`notesQueue`).
5. El renderer pinta el Markdown con `marked` y lo sanea con `DOMPurify`.

Las notas locales incluyen:

- Diagnóstico del compilador con ubicación y fragmento.
- Conceptos a revisar.
- Ruta de tres pasos.
- Micro-ejercicio.
- Preguntas de autochequeo.
- Enlaces a la documentación oficial.

### Mentoría con IA

1. El usuario pulsa `Consultar mentor` o `Profundizar con IA`.
2. El renderer compila de nuevo para asegurar que los diagnósticos son actuales.
3. Se llama a `notes:generate` con `useAI: true`.
4. `main.js` construye el prompt con `buildPrompt()` y llama al proveedor configurado.
5. Si la IA responde, se envuelve el texto con cabecera y anexo técnico (`buildEnrichedNotes`).
6. Si falla, se guardan las pistas locales y se devuelve `fallback: true` para que la interfaz avise.

### Protección de las notas de IA

El renderer distingue entre modo `idle`, `local` y `ai`. Si ya hay una mentoría IA visible, una compilación automática posterior **no la sobrescribe**. Para volver a las pistas locales hay que pedirlo explícitamente.

## Ajustes y secretos

- Los ajustes se guardan en `app.getPath('userData')/settings.json`.
- La clave API se guarda en `secret.bin`, con permisos `0600`.
- Si `safeStorage.isEncryptionAvailable()` es verdadero, se cifra con el llavero del sistema y se prefija con `enc:`.
- Si no hay cifrado disponible, se guarda en base64 con el prefijo `b64:`. **Base64 no es cifrado**: es una medida de compatibilidad, no de seguridad. Está documentado en [`PRIVACIDAD.md`](PRIVACIDAD.md).
- La clave nunca se envía al renderer; la interfaz solo sabe si hay una clave guardada.

## Seguridad

| Medida | Implementación |
|---|---|
| Aislamiento del renderer | `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` |
| API mínima | `preload.js` expone solo funciones necesarias |
| Navegación | `will-navigate` bloquea cambios de URL; los enlaces externos se abren con `shell.openExternal` |
| Ventanas nuevas | `setWindowOpenHandler` deniega y delega en el navegador |
| Enlaces | Solo se aceptan `http://` y `https://` |
| Archivos | Límite de 2 MB al abrir; nombre de archivo saneado |
| Diagnósticos | Se limitan a 50 elementos y se recortan los mensajes |
| Notas | Escritura atómica y cola para evitar carreras |
| Secretos | Cifrado del sistema cuando está disponible; permisos `0600` |

## Empaquetado

- `electron-builder` genera un AppImage x64.
- El nombre final es `TypeCraft-1.0.0-x86_64.AppImage`.
- `asar: true` agrupa el código.
- `extraResources` copia `tslib` fuera del asar.
- El icono vive en `build/icon.png`.
- `desktopName` y `syncDesktopName` asocian la ventana con la entrada de escritorio.
- El AppImage no se versiona en Git: supera el límite de 100 MB por archivo de GitHub. Se adjunta a una Release.

## Decisiones de diseño

### ¿Por qué Electron?

Permite una interfaz web rica (Ace, Markdown, tipografías) y acceso controlado al sistema desde el proceso principal. El coste es un binario grande; el AppImage resultante pesa unos 126 MB.

### ¿Por qué compilar en el proceso principal?

El renderer está aislado y no tiene Node.js. Además, el compilador necesita acceso a las librerías estándar del disco. Mantenerlo en el proceso principal simplifica la seguridad y evita duplicar el compilador en la interfaz.

### ¿Por qué notas en Markdown?

Son legibles, portables, versionables y fáciles de abrir con cualquier editor. También permiten que el usuario las borre o las guarde en su propio flujo.

### ¿Por qué un prompt socrático?

Porque el objetivo es aprender. El prompt prohíbe la solución completa, pide pistas progresivas y termina con preguntas y un micro-ejercicio. La IA es un apoyo, no un generador de respuestas.

## Archivos principales

| Archivo | Papel |
|---|---|
| `main.js` | Ventana, compilador, IPC, archivos, ajustes, notas |
| `mentor.js` | Pistas, Markdown, prompt y clientes de IA |
| `preload.js` | Puente `window.api` |
| `src/index.html` | Estructura y plantillas de la interfaz |
| `src/styles.css` | Diseño visual y responsive |
| `src/renderer.js` | Lógica de la interfaz |
| `src/vendor/` | Ace, fuentes, marked, DOMPurify y `tslib` |
| `package.json` | Dependencias y configuración de electron-builder |
| `.github/workflows/build.yml` | Build del AppImage en GitHub Actions |
