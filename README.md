<<<<<<< HEAD
# TypeCraft
=======
<div align="center">

<img src="build/icon.png" width="104" alt="Icono de TypeCraft">

# TypeCraft

**Laboratorio de TypeScript con un mentor que da pistas, no soluciones.**

[![Electron](https://img.shields.io/badge/Electron-45.6.0-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-2f7d5b)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Linux%20x86__64-1f2933)](#requisitos)

</div>

![Vista principal de TypeCraft](screenshots/01-inicio.png)

## Qué es TypeCraft

TypeCraft es una aplicación de escritorio para practicar TypeScript sin una ruta cerrada de lecciones. Escribes código en un editor real, el compilador oficial lo revisa **en tu equipo** y, cuando algo falla, aparece un cuaderno en Markdown con explicaciones, pistas progresivas y preguntas para que corrijas tú.

La IA es opcional. Cuando la usas, actúa como un mentor socrático: explica el concepto, propone pistas y te hace pensar. **Nunca escribe la solución completa ni reescribe tu archivo.**

| TypeCraft sí es | TypeCraft no es |
|---|---|
| Un laboratorio para escribir y romper TypeScript | Un curso con lecciones obligatorias |
| Un compilador local con errores explicados | Un servicio que ejecuta tu código en la nube |
| Un cuaderno de pistas que se guarda en `.md` | Un generador de soluciones |
| Un puente opcional hacia IA gratuita | Un sustituto de la documentación oficial |

## La idea

El objetivo no es que la IA escriba tu código, sino que entiendas por qué el compilador se queja.

- Las notas explican el **concepto** detrás del error.
- Las pistas son **progresivas**: de suaves a concretas.
- La mentoría termina con preguntas y un **micro-ejercicio**.
- El prompt prohíbe entregar la solución completa o reescribir el archivo.

Aprender TypeScript es aprender a conversar con el compilador. TypeCraft solo te ayuda a tener mejores conversaciones.

## Funciones

- **Compilación local** con TypeScript 5.9.3, sin enviar el código a ningún servidor.
- **Diagnósticos claros** con código TS, línea, columna y fragmento señalado.
- **Chequeo en vivo** y modo **estricto/flexible** configurables.
- **Cuaderno del mentor** que aparece con el primer error y se guarda como `notas-mentor.md`.
- **Pistas locales** para los errores más comunes, incluso sin internet.
- **Mentoría con IA gratuita** mediante Pollinations, Google Gemini o Groq.
- **Modo Solo pistas locales** para no enviar nada a internet.
- **Prompt socrático** listo para copiar en Brave IA o Google IA Mode.
- **Editor Ace** con resaltado de TypeScript, numeración y zoom.
- **Salida JavaScript** generada por el compilador, con botón para copiarla.
- **Abrir y guardar archivos** `.ts`, y carpeta de notas configurable.
- **Interfaz propia**: ventana sin marco, tema oscuro de trabajo y papel cálido para el cuaderno.

## Capturas

### El compilador detecta el error y el cuaderno toma nota

![Errores y apuntes locales](screenshots/02-errores.png)

### La IA profundiza en el concepto con pistas, preguntas y un micro-ejercicio

![Mentoría con IA](screenshots/03-mentor-ia.png)

### Proveedor, modelo, modo estricto y carpeta de notas

![Ajustes de TypeCraft](screenshots/04-ajustes.png)

## Empieza en un minuto

### Opción A · AppImage (recomendada)

> **El AppImage no se guarda en este repositorio.** Pesa unos 126 MB y GitHub limita los archivos a 100 MB. Se adjunta a la sección **Releases** del repositorio. Las instrucciones para publicarlo están en [`docs/SUBIR-A-GITHUB.md`](docs/SUBIR-A-GITHUB.md).

1. Descarga `TypeCraft-1.0.0-x86_64.AppImage` desde **Releases**.
2. Dale permisos de ejecución y ábrelo:

   ```bash
   chmod +x TypeCraft-1.0.0-x86_64.AppImage
   ./TypeCraft-1.0.0-x86_64.AppImage
   ```

3. Si tu sistema no tiene FUSE:

   ```bash
   ./TypeCraft-1.0.0-x86_64.AppImage --appimage-extract-and-run
   ```

No necesita instalación ni permisos de administrador.

### Opción B · Desde el código

Requisitos: **Node.js 22 LTS o superior**, npm y Linux x86_64.

```bash
npm ci
npm start
```

Para generar el AppImage:

```bash
npm run dist
# Resultado: dist/TypeCraft-1.0.0-x86_64.AppImage
```

Más detalles en [`docs/COMPILAR.md`](docs/COMPILAR.md).

## Cómo se usa

1. **Escribe o pega tu código** en el panel izquierdo. El chequeo en vivo compila mientras trabajas.
2. **Revisa los problemas**: cada fila muestra el código TS, la línea, la columna y una explicación.
3. **El cuaderno aparece solo** con el primer error y guarda un `.md` con el diagnóstico y pistas locales.
4. **Pide una segunda mirada** con `Consultar mentor` (`Ctrl + Enter`). La IA propone conceptos, preguntas y pistas progresivas; nunca el archivo corregido.
5. **Abre el `.md`** con `Abrir .md` o entra en la carpeta con `Carpeta`.

La ruta de notas por defecto es:

```text
~/Documentos/TypeCraft/Notas/notas-mentor.md
```

Puedes cambiarla en **Ajustes → Carpeta de notas**. Si el sistema no tiene una carpeta de documentos estándar, TypeCraft usa una carpeta dentro de sus datos de usuario.

### Atajos

| Atajo | Acción |
|---|---|
| `Ctrl + Enter` | Compilar y consultar al mentor |
| `Ctrl + S` | Guardar el archivo `.ts` |
| `Ctrl + O` | Abrir un archivo `.ts` |
| `Ctrl + rueda` | Zoom del editor |
| `Esc` | Cerrar los ajustes |

## IA gratuita: opciones

| Proveedor | Clave | Modelo por defecto | Cuándo usarlo |
|---|---|---|---|
| **Pollinations** | No | `openai-fast` | Empezar sin configurar nada |
| **Google Gemini** | Sí, gratuita | `gemini-2.5-flash` | Más calidad y contexto |
| **Groq** | Sí, gratuita | `llama-3.3-70b-versatile` | Respuestas rápidas |
| **Solo pistas locales** | No | — | Sin internet ni IA |

### Pollinations

Funciona sin cuenta ni clave. Si el servicio está saturado, TypeCraft guarda las pistas locales automáticamente y te avisa.

### Google Gemini

En **Ajustes → Proveedor de IA**, elige *Google Gemini* y pega una clave gratuita de [Google AI Studio](https://aistudio.google.com/app/apikey). La clave se guarda cifrada en tu equipo cuando el sistema lo permite y solo se envía a Google al consultar.

### Groq

Elige *Groq* y pega una clave gratuita de [Groq Console](https://console.groq.com/keys). El modelo se puede cambiar en el campo **Modelo**.

### Brave IA o Google IA Mode

Los botones **Brave IA** y **Google IA** del cuaderno copian un prompt socrático completo (código + diagnósticos) y abren la web correspondiente. Pega el prompt en el chat. Así puedes usar la IA gratuita de tu navegador sin configurar claves.

## Privacidad

- Compilar, detectar errores y guardar apuntes ocurre **en tu equipo**.
- Tu código solo sale de la máquina cuando pulsas `Consultar mentor` o usas los botones de IA web.
- Si eliges **Solo pistas locales**, no se envía nada a internet.
- Las notas se guardan como archivos Markdown que puedes leer, versionar o borrar.
- No hay telemetría ni cuentas de TypeCraft.

Lee [`docs/PRIVACIDAD.md`](docs/PRIVACIDAD.md) para el detalle completo.

## Estructura del proyecto

```text
TypeCraft-Repositorio/
├── main.js                 # Proceso principal: ventana, compilador, IPC, archivos
├── mentor.js               # Pistas locales, notas Markdown y clientes de IA
├── preload.js              # Puente seguro entre la interfaz y Electron
├── src/
│   ├── index.html          # Estructura de la interfaz
│   ├── styles.css          # Diseño visual completo
│   ├── renderer.js         # Editor, compilación, notas y ajustes
│   └── vendor/             # Ace, fuentes, marked, DOMPurify y librerías de TS
├── build/icon.png          # Icono de la aplicación
├── screenshots/            # Capturas para la documentación
├── docs/                   # Arquitectura, uso, compilación, IA, privacidad...
├── .github/workflows/      # Compilación del AppImage en GitHub Actions
├── package.json
└── package-lock.json
```

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/GUIA-RAPIDA.md`](docs/GUIA-RAPIDA.md) | Guía breve para quien solo quiere usar la app |
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Cómo funciona por dentro y por qué |
| [`docs/USO.md`](docs/USO.md) | Uso detallado, atajos y flujo de notas |
| [`docs/IA.md`](docs/IA.md) | Proveedores, prompt socrático y fallback |
| [`docs/PRIVACIDAD.md`](docs/PRIVACIDAD.md) | Qué se envía, cuándo y dónde se guarda |
| [`docs/COMPILAR.md`](docs/COMPILAR.md) | Desarrollo, build y publicación |
| [`docs/SUBIR-A-GITHUB.md`](docs/SUBIR-A-GITHUB.md) | Pasos para publicar este repositorio y el AppImage |
| [`docs/SOLUCION-DE-PROBLEMAS.md`](docs/SOLUCION-DE-PROBLEMAS.md) | Fallos habituales y soluciones |
| [`CHANGELOG.md`](CHANGELOG.md) | Historial de versiones |
| [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) | Licencias de las dependencias |

## Requisitos

- **Para usar el AppImage:** Linux x86_64 con FUSE 2 (o `--appimage-extract-and-run`).
- **Para compilar:** Node.js 22 LTS o superior, npm y las herramientas habituales de Electron en Linux.
- **Para la IA:** conexión a internet y, en Gemini/Groq, una clave gratuita.

Probado en Linux x86_64 con Electron 45.6.0 y TypeScript 5.9.3, en X11 y Wayland.

## Limitaciones conocidas

- Se compila **un archivo a la vez**. Los imports relativos no apuntan a archivos reales y los paquetes externos no están instalados.
- TypeCraft **no ejecuta** el JavaScript generado: lo muestra para que lo inspecciones.
- La IA puede equivocarse. Las notas lo advierten y siempre debes contrastarlas con la documentación.
- La interfaz está pensada para `.ts`; el selector permite abrir `.tsx`, pero el laboratorio no está especializado en JSX.
- No hay actualización automática: las versiones nuevas se publican como Releases.

## Desarrollo

```bash
npm ci          # instala dependencias
npm start       # abre la app en modo desarrollo
npm run dist    # genera el AppImage en dist/
```

El proyecto usa JavaScript en el proceso principal y en la interfaz, HTML/CSS para el diseño y el compilador oficial de TypeScript para el contenido de aprendizaje. La arquitectura completa está en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Licencia

El código de TypeCraft se publica bajo la licencia **MIT**. Consulta [`LICENSE`](LICENSE).

Las dependencias y recursos de terceros conservan sus propias licencias. Consulta [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

---

Hecho con Electron, TypeScript y Ace Editor. La IA es opcional; el compilador siempre trabaja en local.
>>>>>>> ca5cbcd (TypeCraft 1.0.0: laboratorio de TypeScript con mentor socrático)
