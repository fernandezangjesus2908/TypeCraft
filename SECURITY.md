# Seguridad

## Versiones soportadas

| Versión | Soporte |
|---|---|
| 1.0.x | Sí |

## Reportar una vulnerabilidad

Si encuentras un problema de seguridad, **no lo publiques en un issue abierto**. Usa la pestaña **Security → Report a vulnerability** del repositorio para enviar un aviso privado.

Incluye:

- Versión de TypeCraft y distribución.
- Pasos para reproducir.
- Impacto esperado.
- Una prueba de concepto mínima, si es posible.

No incluyas claves API reales, código confidencial ni datos personales.

## Alcance

Son relevantes:

- Escapes del sandbox del renderer.
- Fallos de validación en los canales IPC.
- Ejecución de código no deseada.
- Exposición de la clave API.
- Apertura de URLs o archivos no validados.
- Bloqueos o consumo excesivo de recursos provocados por el compilador.

No son vulnerabilidades de TypeCraft:

- Respuestas incorrectas o inventadas de un proveedor de IA.
- Contenido alojado en sitios externos.
- Problemas de seguridad del sistema operativo o de Electron no explotables en TypeCraft.
- Código del usuario que se compila pero no se ejecuta.

## Medidas actuales

- `contextIsolation: true`.
- `nodeIntegration: false`.
- `sandbox: true`.
- API mínima en `preload.js`.
- Validación de URLs externas.
- Límite de tamaño al abrir archivos.
- Clave con permisos `0600` y cifrado del sistema cuando está disponible.
- Navegación bloqueada fuera de la aplicación.

Consulta [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) y [`docs/PRIVACIDAD.md`](docs/PRIVACIDAD.md) para el detalle.

## Buenas prácticas para usuarios

- Descarga el AppImage solo desde la sección **Releases** de este repositorio.
- No ejecutes binarios de origen desconocido.
- Usa **Solo pistas locales** con código sensible.
- Rota cualquier clave que creas que se ha expuesto.
- Mantén tu sistema y Electron actualizados al compilar desde el código.
