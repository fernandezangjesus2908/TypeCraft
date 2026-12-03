# Historial de cambios

Todas las versiones relevantes de TypeCraft. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado semántico.

## [1.0.0] · 2026-12-02

Primera versión estable, distribuida como AppImage para Linux x86_64.

### Añadido

- Editor Ace con resaltado de TypeScript, numeración, tema oscuro y zoom.
- Compilación local con TypeScript 5.9.3 y diagnósticos con línea, columna y fragmento.
- Chequeo en vivo con debounce y compilación manual con `Ctrl + Enter`.
- Modo estricto/flexible configurable.
- Panel de problemas navegable y pestaña de salida JavaScript con copia.
- Cuaderno del mentor en Markdown con pistas locales automáticas.
- Mentoría con IA socrática: Pollinations sin clave, Google Gemini y Groq con clave.
- Modo **Solo pistas locales** sin conexión.
- Prompt listo para copiar y botones para Brave IA y Google IA Mode.
- Notas guardadas en `notas-mentor.md` con escritura atómica y ruta configurable.
- Apertura y guardado de archivos `.ts` con diálogos nativos.
- Ajustes de proveedor, modelo, clave, modo estricto, chequeo en vivo y carpeta de notas.
- Clave API cifrada con `safeStorage` cuando está disponible.
- Ventana sin marco con controles propios, pantalla de arranque y diseño responsive.
- Recursos locales: fuentes, Ace, marked, DOMPurify y librerías de TypeScript.
- Documentación completa, capturas, licencia MIT y avisos de terceros.
- Workflow de GitHub Actions para compilar el AppImage y publicar una Release.

### Corregido

- **Empaquetado de las librerías de TypeScript:** el primer AppImage mostraba 16 errores `TS2318` porque `electron-builder` excluye los archivos `*.d.ts` del asar. Las 99 librerías se copian ahora a `resources/tslib` con `extraResources`, y `main.js` las resuelve tanto en desarrollo como en el paquete.
- **Scroll del cuaderno:** al actualizar las notas, el panel vuelve arriba de forma fiable.
- **Modo local:** los apuntes locales se regeneran con una compilación fresca antes de mostrarse.
- **Etiqueta del botón de IA:** cambia a "Actualizar mentoría" después de una sesión con IA.
- **Ajustes en modo local:** se ocultan modelo y clave, y se muestra una explicación específica.
- **Nombre del escritorio:** se añadió `desktopName` y `syncDesktopName` para asociar la ventana con la entrada de escritorio.

### Notas de la versión

- El AppImage pesa aproximadamente 126 MB y no se versiona en Git; se adjunta a la Release.
- Probado en Linux x86_64 con Electron 45.6.0 y TypeScript 5.9.3.
- La IA es opcional; el compilador y las pistas locales funcionan sin conexión.

## [No publicado]

- Sin cambios pendientes.
