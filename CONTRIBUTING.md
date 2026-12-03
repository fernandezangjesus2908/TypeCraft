# Contribuir

Gracias por querer mejorar TypeCraft. Este proyecto es pequeño y prioriza la claridad, la privacidad y el aprendizaje.

## Antes de empezar

- Abre un issue para cambios grandes o decisiones de diseño.
- Para errores pequeños, un pull request directo está bien.
- No incluyas claves API, rutas personales ni código confidencial en issues o capturas.

## Entorno de desarrollo

```bash
npm ci
npm start
```

Si el sandbox de Chromium falla:

```bash
npx electron . --no-sandbox
```

Para probar la interfaz con depuración remota:

```bash
npx electron . --no-sandbox --remote-debugging-port=9333
```

## Estilo

- JavaScript con comillas simples, punto y coma y `'use strict'`.
- Mantén la separación de responsabilidades: el renderer no accede a Node.js.
- Toda función privilegiada nueva debe pasar por `preload.js` y un canal IPC explícito.
- Valida y recorta los datos que llegan del renderer.
- No añadas dependencias si un recurso local ya resuelve el problema.
- Respeta el diseño: tema oscuro para el trabajo, papel cálido para el cuaderno.
- Los textos de la interfaz están en español.

## Reglas del mentor

Cualquier cambio en el prompt o en las notas debe conservar la filosofía:

- Nunca dar la solución completa.
- Pistas progresivas.
- Preguntas socráticas y micro-ejercicio.
- No reescribir el archivo del usuario.
- Advertir que la IA puede equivocarse.

## Pruebas manuales

Antes de enviar un cambio, comprueba:

- [ ] La app arranca y el código inicial compila sin errores.
- [ ] El ejemplo con error muestra dos TS2322 y abre el cuaderno local.
- [ ] Las notas se guardan en la carpeta configurada.
- [ ] El modo estricto cambia los diagnósticos.
- [ ] El chequeo en vivo se puede desactivar y reactivar.
- [ ] Los ajustes se guardan y la clave no se muestra completa.
- [ ] El AppImage compila y arranca desde una carpeta limpia.
- [ ] No hay errores en la consola del renderer.

Para probar el paquete:

```bash
npm run dist
./dist/TypeCraft-1.0.0-x86_64.AppImage --appimage-extract-and-run
```

## Commits

Mensajes claros, en presente y en español o inglés:

```text
Corrige la resolución de tslib en el AppImage
Añade el proveedor Groq
Actualiza la documentación de privacidad
```

## Pull requests

Incluye:

- Qué cambia y por qué.
- Cómo lo probaste.
- Capturas si afecta a la interfaz.
- Notas sobre compatibilidad o migración.

## Licencia

Al contribuir aceptas que tu aporte se publique bajo la licencia MIT del proyecto.
