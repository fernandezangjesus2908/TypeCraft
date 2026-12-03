# TypeCraft

**Laboratorio de TypeScript con un mentor que da pistas, no soluciones.**

TypeCraft es una aplicación de escritorio (AppImage) para practicar TypeScript sin seguir una ruta cerrada de lecciones. Escribes código, el compilador lo revisa en local y, cuando algo falla, el cuaderno del mentor genera apuntes en Markdown con explicaciones, pistas progresivas y preguntas para que corrijas tú.

---

## Abrir la aplicación

1. Haz doble clic en `TypeCraft-1.0.0-x86_64.AppImage`.
2. Si tu escritorio no lo abre, ejecuta:

   ```bash
   chmod +x TypeCraft-1.0.0-x86_64.AppImage
   ./TypeCraft-1.0.0-x86_64.AppImage
   ```

Si el sistema no tiene FUSE (por ejemplo, algunas instalaciones mínimas), usa:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --appimage-extract-and-run
```

No necesita instalación ni permisos de administrador.

---

## Cómo se usa

1. **Escribe o pega tu código** en el panel izquierdo. El chequeo en vivo compila mientras trabajas.
2. **Mira los problemas**: cada error muestra su código TS, la línea y una explicación directa.
3. **El cuaderno aparece solo** con el primer error: guarda un `.md` con el diagnóstico y pistas locales.
4. **Pide una segunda mirada** con `Consultar mentor` (`Ctrl + Enter`). La IA propone conceptos, preguntas y pistas progresivas; nunca el archivo corregido.
5. **Abre el `.md`** desde el botón `Abrir .md` o la carpeta de notas.

La ruta de notas por defecto es:

```
~/Documentos/TypeCraft/Notas/notas-mentor.md
```

Puedes cambiarla en **Ajustes → Carpeta de notas**.

---

## IA gratuita: varias formas

### 1. Pollinations (por defecto, sin clave)

Funciona sin cuenta ni clave. Es la opción más rápida para empezar. Si el servicio está saturado, TypeCraft guarda las pistas locales automáticamente.

### 2. Google Gemini con clave gratuita

En **Ajustes → Proveedor de IA**, elige *Google Gemini* y pega una clave gratuita de [Google AI Studio](https://aistudio.google.com/app/apikey). La clave se guarda cifrada en tu equipo (si el sistema lo permite) y solo se envía a Google al consultar.

### 3. Groq con clave gratuita

Elige *Groq* y pega una clave gratuita de [Groq Console](https://console.groq.com/keys). Es una opción rápida y con modelos abiertos.

### 4. Brave IA o Google IA Mode desde la web

Los botones **Brave IA** y **Google IA** del cuaderno copian un prompt socrático completo (código + diagnósticos) y abren la web correspondiente. Pega el prompt en el chat. Así puedes usar la IA gratuita de tu navegador sin configurar claves.

---

## Privacidad

- Compilar, detectar errores y guardar apuntes ocurre **en tu equipo**.
- Tu código solo sale de la máquina cuando pulsas `Consultar mentor` o usas los botones de IA web.
- Si eliges **Solo pistas locales**, no se envía nada a internet.
- Las notas se guardan como archivos Markdown que puedes leer, versionar o borrar.

---

## Atajos

| Atajo | Acción |
|---|---|
| `Ctrl + Enter` | Compilar y consultar al mentor |
| `Ctrl + S` | Guardar el archivo `.ts` |
| `Ctrl + O` | Abrir un archivo `.ts` |
| `Ctrl + rueda` | Zoom del editor (Ace) |

---

## Qué descargar

```
TypeCraft/
├── TypeCraft-1.0.0-x86_64.AppImage   ← la aplicación
├── typecraft.png                     ← icono para el escritorio
└── GUIA-RAPIDA.md                    ← este archivo
```

---

## Filosofía

El objetivo no es que la IA escriba tu código, sino que entiendas por qué el compilador se queja. Por eso:

- Las notas explican el **concepto** detrás del error.
- Las pistas son **progresivas**: de suaves a concretas.
- La IA termina con preguntas y un **micro-ejercicio**.
- Los prompts prohíben entregar la solución completa o reescribir el archivo.

Aprender TypeScript es aprender a conversar con el compilador. TypeCraft solo te ayuda a tener mejores conversaciones.

---

Hecho con Electron, TypeScript y Ace Editor. La IA es opcional; el compilador siempre trabaja en local.
