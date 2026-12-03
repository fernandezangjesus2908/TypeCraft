# Licencias de terceros

TypeCraft incluye y distribuye componentes de terceros. Este documento resume las licencias y enlaza los textos completos incluidos en [`licenses/`](licenses/).

El código propio de TypeCraft se publica bajo la licencia MIT. Consulta [`LICENSE`](LICENSE).

## Componentes incluidos

| Componente | Versión | Licencia | Uso en TypeCraft | Texto |
|---|---|---|---|---|
| Electron | 45.6.0 | MIT | Entorno de escritorio | [`licenses/electron-LICENSE.txt`](licenses/electron-LICENSE.txt) |
| TypeScript | 5.9.3 | Apache-2.0 | Compilador y librerías estándar | [`licenses/typescript-LICENSE.txt`](licenses/typescript-LICENSE.txt) |
| Ace Editor | 1.45.2 | BSD-3-Clause | Editor de código | [`licenses/ace-BSD-3-Clause.txt`](licenses/ace-BSD-3-Clause.txt) |
| marked | 18.4.0 | MIT | Renderizado de Markdown | [`licenses/marked-LICENSE.md`](licenses/marked-LICENSE.md) |
| DOMPurify | 3.5.1 | Apache-2.0 / MPL-2.0 | Saneamiento del HTML del cuaderno | [`licenses/dompurify-LICENSE.txt`](licenses/dompurify-LICENSE.txt) |
| Fraunces | variable | SIL OFL 1.1 | Tipografía del cuaderno | [`licenses/fonts-OFL-1.1.txt`](licenses/fonts-OFL-1.1.txt) |
| Manrope | variable | SIL OFL 1.1 | Tipografía de la interfaz | [`licenses/fonts-OFL-1.1.txt`](licenses/fonts-OFL-1.1.txt) |
| JetBrains Mono | variable | SIL OFL 1.1 | Tipografía del editor | [`licenses/fonts-OFL-1.1.txt`](licenses/fonts-OFL-1.1.txt) |

## Recursos derivados

- Las 99 librerías `lib.*.d.ts` de `src/vendor/tslib/` provienen de TypeScript y conservan su licencia Apache-2.0.
- Los archivos de Ace en `src/vendor/ace/` provienen de `ace-builds` y conservan su licencia BSD-3-Clause.
- Las fuentes en `src/vendor/fonts/` provienen de los paquetes `@fontsource-variable` y conservan la SIL OFL 1.1.

## Servicios externos

TypeCraft puede conectarse, solo cuando el usuario lo pide, a:

- **Pollinations** (`text.pollinations.ai`).
- **Google Gemini** (`generativelanguage.googleapis.com`).
- **Groq** (`api.groq.com`).

Estos servicios **no se distribuyen** con la aplicación. Su uso se rige por sus propios términos y políticas. TypeCraft no está afiliado a ellos.

## Marcas

TypeScript, Electron, Google Gemini, Groq, Pollinations, Ace y los nombres de las fuentes son marcas o nombres de sus respectivos titulares. Se usan solo para describir compatibilidad o procedencia.

## Cómo cumplir al redistribuir

Si publicas un AppImage o una copia modificada:

1. Conserva `LICENSE` y `THIRD_PARTY_NOTICES.md`.
2. Conserva la carpeta `licenses/` o incluye los textos equivalentes.
3. No elimines los avisos de copyright de los archivos de terceros.
4. Si modificas un componente con licencia Apache-2.0, indica los cambios.
5. Las fuentes OFL no pueden venderse por separado; el software puede distribuirse con ellas.

## Nota

Este documento es un resumen práctico, no asesoramiento legal. Si tienes dudas sobre una redistribución comercial, revisa los textos completos y consulta a un profesional.
