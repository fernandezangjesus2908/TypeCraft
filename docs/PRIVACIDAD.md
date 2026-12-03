# Privacidad

TypeCraft está diseñado para que el trabajo habitual ocurra en tu equipo. Esta página describe exactamente qué se guarda, qué se envía y cuándo.

## Resumen

| Acción | ¿Sale de tu equipo? |
|---|---|
| Escribir código | No |
| Compilar y detectar errores | No |
| Guardar apuntes locales | No |
| Abrir/guardar archivos `.ts` | No |
| Consultar con Pollinations, Gemini o Groq | Sí: código y diagnósticos |
| Copiar prompt para Brave/Google | No hasta que lo pegues en la web |
| Abrir enlaces externos | Sí: se abre la web en tu navegador |

No hay cuentas de TypeCraft, telemetría ni analítica.

## Qué se guarda en tu equipo

### Ajustes

Ruta en Linux:

```text
~/.config/TypeCraft/settings.json
```

Contiene:

- Proveedor elegido.
- Modelo.
- Modo estricto.
- Chequeo en vivo.
- Carpeta de notas.
- Nombre de archivo actual.

### Clave API

Ruta:

```text
~/.config/TypeCraft/secret.bin
```

- Se crea con permisos `0600`.
- Si el sistema ofrece `safeStorage`, se cifra con el llavero del sistema y se prefija con `enc:`.
- Si `safeStorage` no está disponible, se guarda en **base64** con el prefijo `b64:`. Base64 **no es cifrado**; solo evita que la clave se vea a simple vista. Es una limitación de compatibilidad.
- La clave nunca se envía al renderer. La interfaz solo sabe si existe.

### Notas

Ruta por defecto:

```text
~/Documentos/TypeCraft/Notas/notas-mentor.md
```

Si el sistema no tiene una carpeta de documentos estándar, se usa una carpeta dentro de los datos de usuario.

Las notas son Markdown plano. Pueden contener:

- Tu código.
- Mensajes del compilador.
- Pistas locales.
- Texto generado por la IA (si la usaste).

Puedes abrirlas, editarlas, versionarlas o borrarlas con cualquier herramienta.

### Archivos `.ts`

Se abren y guardan con diálogos nativos. TypeCraft solo lee el archivo que eliges y escribe en la ruta que confirmas. No escanea carpetas ni indexa tu disco.

## Qué se envía a la IA

Solo cuando pulsas **Consultar mentor** o **Profundizar con IA** con un proveedor de red activo. El payload incluye:

- Código actual (recortado a 12 000 caracteres en el prompt).
- Nombre del archivo.
- Diagnósticos: código, mensaje, línea, columna.
- Modo estricto.
- Pistas locales de apoyo.

No se envía:

- La ruta completa del archivo.
- La carpeta de notas.
- Ajustes del sistema.
- La clave dentro del prompt.
- Historial de conversaciones.

### Proveedores

| Proveedor | Destino | Política |
|---|---|---|
| Pollinations | `text.pollinations.ai` | Consulta sus términos en [pollinations.ai](https://pollinations.ai) |
| Google Gemini | `generativelanguage.googleapis.com` | Consulta la política de Google |
| Groq | `api.groq.com` | Consulta la política de Groq |

Cada proveedor puede registrar peticiones según sus propias políticas. TypeCraft no controla esos registros.

### Modo local

Si eliges **Solo pistas locales**:

- No se hace ninguna petición de red para la mentoría.
- El cuaderno se construye con la base local y la documentación oficial.
- Es la opción recomendada para código sensible o entornos sin internet.

## Portapapeles

- **Copiar prompt** copia el prompt socrático completo.
- **Copiar JS** copia la salida JavaScript.
- **Brave IA / Google IA** copian el prompt y abren la web.

El portapapeles es compartido por el sistema. Cualquier aplicación con acceso puede leerlo. Tenlo en cuenta si copias código sensible.

## Enlaces externos

Los enlaces `http://` y `https://` se abren en el navegador del sistema mediante `shell.openExternal`. TypeCraft no carga páginas web dentro de la aplicación ni inyecta contenido remoto.

La navegación interna está bloqueada: un enlace no puede cambiar la página de la app.

## Seguridad de la aplicación

- `contextIsolation: true`.
- `nodeIntegration: false`.
- `sandbox: true`.
- API mínima en `preload.js`.
- Validación de URLs antes de abrirlas.
- Límite de 2 MB al abrir archivos.
- Diagnósticos y textos recortados antes de procesarlos.
- Escritura atómica de notas.
- Clave con permisos `0600`.

## Qué no hace TypeCraft

- No crea cuentas.
- No envía telemetría.
- No se actualiza solo.
- No ejecuta tu código.
- No instala paquetes de npm.
- No accede a tu disco fuera de los archivos y carpetas que eliges.
- No incluye publicidad.

## Borrar tus datos

```bash
# Ajustes y clave
rm -rf ~/.config/TypeCraft

# Notas (ruta por defecto)
rm -rf ~/Documentos/TypeCraft
```

Si cambiaste la carpeta de notas, bórrala en la ruta que hayas elegido.

## Contacto y cambios

Esta política describe la versión 1.0.0. Si el proyecto añade nuevos proveedores o funciones, la documentación se actualizará en el repositorio.
