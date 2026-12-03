# IA y mentoría

TypeCraft usa la IA como un **mentor socrático**, no como un generador de soluciones. Este documento explica los proveedores, el prompt, el flujo de respaldo y los límites.

## Proveedores

| Proveedor | Clave | Modelo por defecto | Endpoint |
|---|---|---|---|
| Pollinations | No | `openai-fast` | `https://text.pollinations.ai/openai` |
| Google Gemini | Sí | `gemini-2.5-flash` | `generativelanguage.googleapis.com` |
| Groq | Sí | `llama-3.3-70b-versatile` | `https://api.groq.com/openai/v1/chat/completions` |
| Solo pistas locales | No | — | Sin red |

### Pollinations

- Proveedor por defecto.
- No necesita cuenta ni clave.
- Usa una petición compatible con la API de OpenAI.
- Puede tardar o limitar peticiones en horas punta.
- Si falla, TypeCraft guarda las pistas locales y avisa en la interfaz.

### Google Gemini

- Requiere una clave gratuita de [Google AI Studio](https://aistudio.google.com/app/apikey).
- Se envía el prompt como `systemInstruction` + `contents`.
- El modelo se puede cambiar en Ajustes.
- La clave se guarda en el equipo; consulta [`PRIVACIDAD.md`](PRIVACIDAD.md).

### Groq

- Requiere una clave gratuita de [Groq Console](https://console.groq.com/keys).
- Usa la API compatible con OpenAI.
- Pensado para respuestas rápidas con modelos abiertos.

### Solo pistas locales

- No se envía nada a internet.
- El cuaderno se construye con la base local de pistas y la documentación oficial.
- Es el modo recomendado si trabajas con código sensible o sin conexión.

## Qué se envía

Cuando pides una mentoría, el payload incluye:

- El código actual (máximo 12 000 caracteres en el prompt).
- El nombre del archivo.
- El modo estricto (`sí` o `no`).
- Los diagnósticos del compilador (código, mensaje, línea, columna).
- Las pistas locales de apoyo.

**No se envía:**

- La ruta completa del archivo.
- La carpeta de notas.
- Los ajustes del sistema.
- La clave API (viaja en la cabecera o en la URL del proveedor, no dentro del prompt).
- Historial de conversaciones: cada consulta es independiente.

## El prompt socrático

El prompt se construye en `mentor.js` con `buildPrompt()`. Sus reglas principales son:

1. Nunca dar la solución completa ni reescribir el archivo corregido.
2. Explicar el concepto detrás del error, no solo el arreglo superficial.
3. Dar pistas progresivas: de la más suave a la más concreta.
4. Usar como máximo fragmentos ilustrativos de 1–3 líneas, nunca la corrección del ejercicio.
5. Terminar con una pregunta socrática y un micro-ejercicio.
6. Si no hay errores, proponer una mejora pequeña sin reescribir el código.
7. Responder en español claro y cercano.
8. No inventar APIs ni comportamientos.
9. Agrupar errores por concepto cuando haya varios parecidos.

### Formato obligatorio

```markdown
## Qué está pasando
## El concepto
## Pistas progresivas
## Preguntas para pensar
## Micro-ejercicio
## Autochequeo
```

TypeCraft añade después:

- Una cabecera con fecha, archivo, número de errores, proveedor y modelo.
- Un anexo con los diagnósticos técnicos originales y fragmentos de código.

## Flujo de una consulta

```text
Renderer
  │ compila de nuevo para tener diagnósticos actuales
  │ notes:generate { code, diagnostics, useAI: true }
  ▼
main.js
  │ sanitiza el payload
  │ buildPrompt()
  │ consultMentor()
  ▼
Proveedor elegido
  │ respuesta de texto
  ▼
main.js
  │ cleanAIResponse()
  │ buildEnrichedNotes()
  │ writeNotesFile()  ← escritura atómica
  ▼
Renderer
  │ marked + DOMPurify
  │ pinta el cuaderno
```

## Respuesta y errores

- Tiempo máximo por petición: **45 segundos**.
- Temperatura: **0.35** (respuestas estables, poca creatividad).
- Límite de tokens de salida: 1400–1500 según el proveedor.
- La respuesta se recorta a 18 000 caracteres.
- Si el proveedor falla, se guardan las pistas locales y se devuelve `fallback: true`.
- Si no hay errores, se genera una nota de "compilador en calma" con propuestas de práctica.

## Privacidad y terceros

- Pollinations, Google y Groq tienen sus propias políticas y términos. Al usarlos, el código sale de tu equipo.
- No uses estos proveedores con código confidencial si no aceptas esa cesión.
- Para trabajo sensible, elige **Solo pistas locales** o usa los botones de IA web conscientemente.
- TypeCraft no se hace responsable de las respuestas de la IA; son sugerencias, no verdad verificada.

## Cómo obtener claves gratuitas

### Google Gemini

1. Entra en [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Crea una clave de API.
3. Pégala en **Ajustes → Proveedor de IA → Google Gemini**.
4. Guarda los ajustes.

### Groq

1. Entra en [Groq Console](https://console.groq.com/keys).
2. Crea una clave.
3. Pégala en **Ajustes → Proveedor de IA → Groq**.
4. Guarda los ajustes.

## Limites conocidos

- La IA puede inventar APIs o confundir conceptos. El prompt se lo prohíbe, pero no es infalible.
- Los proveedores gratuitos pueden cambiar modelos, límites o disponibilidad sin aviso.
- No hay streaming: la respuesta aparece cuando termina la petición.
- No hay historial ni memoria entre consultas.
- El prompt está en español; los modelos suelen responder bien, pero pueden mezclar idiomas.

## Depuración

Si una consulta falla:

1. Comprueba la conexión.
2. Prueba **Pollinations** para descartar la clave.
3. Revisa que la clave sea correcta y tenga cuota.
4. Cambia el modelo por el valor por defecto.
5. Usa **Solo pistas locales** mientras se recupera el servicio.

Los errores del proveedor se muestran en un toast y las notas locales se guardan igualmente.
