# Guía de uso

Esta guía cubre el flujo completo de TypeCraft: escribir código, leer los errores, usar el cuaderno, consultar al mentor y configurar la aplicación.

## 1. Primer arranque

Al abrir TypeCraft verás:

- Un **editor** con un archivo de ejemplo llamado `mi-espacio.ts`.
- Un **panel de problemas** en la parte inferior.
- Un **cuaderno del mentor** a la derecha, con una bienvenida.
- La barra superior con el nombre del archivo, los botones de archivo, **Ajustes** y **Consultar mentor**.

El ejemplo inicial compila sin errores. Puedes borrarlo y escribir tu propio código.

## 2. Escribir y compilar

### Chequeo en vivo

Con **Chequeo en vivo** activado, TypeCraft compila mientras escribes. El estado aparece abajo a la izquierda:

- `Sin errores · 420 ms`
- `1 error · 380 ms`
- `Chequeo en vivo desactivado`

La compilación es local y no bloquea la interfaz.

### Compilación manual

Pulsa `Ctrl + Enter` o el botón **Consultar mentor**. TypeCraft compila el código actual y, si hay errores, abre el cuaderno con las pistas.

### Modo estricto

El interruptor **Modo estricto** de los ajustes activa `strict: true` en TypeScript. Es lo recomendado para aprender:

- Detecta `any` implícitos.
- Obliga a inicializar variables antes de usarlas.
- Revisa `null` y `undefined` con más cuidado.

En modo flexible, algunos errores desaparecen y el código es más permisivo. La insignia de la barra inferior indica el modo activo: `estricto` o `flexible`.

### Salida JavaScript

Pulsa la pestaña **JS salida** para ver el JavaScript que genera el compilador. El botón de copiar copia todo el resultado.

TypeCraft **no ejecuta** ese JavaScript. Solo lo muestra para que puedas comparar el TypeScript con su salida.

## 3. Leer los problemas

Cada fila del panel de problemas muestra:

- El código del error (`TS2322`, `TS7006`, etc.).
- El mensaje del compilador.
- La línea y la columna.

Haz clic en una fila para saltar a esa línea del editor. El error también queda marcado en el margen del editor.

Si el panel está colapsado, usa la flecha del encabezado **Problemas** para expandirlo.

## 4. El cuaderno del mentor

### Apuntes locales automáticos

Cuando aparece el primer error, TypeCraft genera un cuaderno local con:

- **Lo que ha detectado el compilador**: tabla de errores con ubicación y mensaje.
- **Conceptos que conviene revisar**: explicación del tipo de error.
- **Ruta de tres pasos**: cómo abordarlo.
- **Micro-ejercicio**: una práctica pequeña.
- **Antes de pedir la respuesta**: preguntas de autochequeo.
- **Recursos oficiales**: enlaces a la documentación de TypeScript.

El cuaderno se guarda como `notas-mentor.md` en la carpeta configurada. La barra inferior muestra la ruta.

### Mentoría con IA

Pulsa **Profundizar con IA** (o **Consultar mentor** en la barra superior). La IA recibe:

- Tu código actual.
- Los diagnósticos del compilador.
- El modo estricto.
- Pistas locales de apoyo.

Y devuelve un Markdown con:

1. **Qué está pasando**.
2. **El concepto**.
3. **Pistas progresivas**.
4. **Preguntas para pensar**.
5. **Micro-ejercicio**.
6. **Autochequeo**.
7. **Anexo técnico** con los mensajes originales.

La IA **no recibe instrucciones para darte la solución** y el prompt prohíbe reescribir el archivo. Aun así, puede equivocarse: contrasta siempre con la documentación.

### Conservar las notas de IA

Si ya hay una mentoría IA en pantalla, una compilación automática posterior no la sobrescribe. Para volver a las pistas locales, cambia el proveedor a **Solo pistas locales** y pulsa **Actualizar apuntes locales**.

### Abrir y ubicar el archivo

- **Abrir .md**: abre `notas-mentor.md` con la aplicación asociada del sistema.
- **Carpeta**: abre la carpeta de notas en el explorador.
- **Copiar prompt**: copia el prompt socrático para usarlo en otra IA.

## 5. Archivos `.ts`

### Abrir

Pulsa `Ctrl + O` o el icono de carpeta de la barra superior. TypeCraft acepta archivos `.ts` y `.tsx` de hasta 2 MB.

Si hay cambios sin guardar, te pedirá confirmación antes de descartarlos.

### Guardar

Pulsa `Ctrl + S` o el icono de guardar. Se abre un diálogo nativo con el nombre actual como propuesta.

Al guardar:

- El nombre del archivo se actualiza en la barra superior.
- El indicador de cambios sin guardar desaparece.
- La ruta se conserva para la sesión.

## 6. Ajustes

Abre **Ajustes** con el botón de la barra superior o el engranaje del cuaderno.

### Proveedor de IA

| Opción | Clave | Notas |
|---|---|---|
| Pollinations | No | Proveedor por defecto; gratuito y sin registro |
| Google Gemini | Sí | Clave gratuita de AI Studio |
| Groq | Sí | Clave gratuita de Groq Console |
| Solo pistas locales | No | No se envía nada a internet |

Al elegir Gemini o Groq aparece el campo de clave. La clave se guarda en el equipo y no se muestra de nuevo completa.

### Modelo

Puedes cambiar el modelo por defecto. Por ejemplo:

- Pollinations: `openai-fast`.
- Gemini: `gemini-2.5-flash`.
- Groq: `llama-3.3-70b-versatile`.

Si dejas el campo vacío, se usa el modelo por defecto del proveedor.

### Modo estricto

Activa o desactiva `strict` para todas las compilaciones.

### Carpeta de notas

Muestra la carpeta actual y permite cambiarla con **Cambiar**. TypeCraft crea la carpeta si no existe.

### Privacidad

El texto de ayuda resume la política: compilar y guardar notas ocurre en local; el código solo se envía al proveedor elegido cuando pides mentoría.

## 7. IA web: Brave y Google

Los botones **Brave IA** y **Google IA** hacen dos cosas:

1. Copian un prompt socrático completo al portapapeles.
2. Abren la web correspondiente.

Pega el prompt en el chat de la IA. Es una forma de usar la IA gratuita del navegador sin configurar claves en TypeCraft.

El prompt incluye el código y los diagnósticos. **No lo uses con código que no quieras compartir con ese servicio.**

## 8. Atajos

| Atajo | Acción |
|---|---|
| `Ctrl + Enter` | Compilar y consultar al mentor |
| `Ctrl + S` | Guardar el archivo |
| `Ctrl + O` | Abrir un archivo |
| `Ctrl + rueda` | Zoom del editor |
| `Esc` | Cerrar los ajustes |

## 9. Flujo recomendado para aprender

1. Escribe el código sin miedo y compila.
2. Lee el mensaje del compilador y la línea señalada.
3. Abre el cuaderno local y sigue la ruta de tres pasos.
4. Intenta corregir sin mirar una solución.
5. Si sigues atascado, pide la mentoría IA.
6. Lee las pistas **de una en una**.
7. Haz el micro-ejercicio.
8. Vuelve a compilar y explica en voz alta qué cambió.

## 10. Qué hacer si algo no funciona

Consulta [`SOLUCION-DE-PROBLEMAS.md`](SOLUCION-DE-PROBLEMAS.md). Los casos más comunes:

- El AppImage no se abre por falta de FUSE.
- La IA gratuita está saturada.
- La carpeta de notas no tiene permisos.
- La ventana se ve borrosa en Wayland o con escalado fraccionario.

## 11. Desinstalar

TypeCraft no tiene instalador. Para eliminarlo:

1. Borra el AppImage.
2. Borra la carpeta de datos de usuario si quieres eliminar ajustes y claves:

   ```bash
   # Linux
   rm -rf ~/.config/TypeCraft
   ```

3. Borra las notas si ya no las necesitas:

   ```bash
   rm -rf ~/Documentos/TypeCraft
   ```

Ajusta las rutas si cambiaste la carpeta de notas.
