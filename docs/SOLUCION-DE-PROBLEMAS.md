# Solución de problemas

Problemas habituales al usar o compilar TypeCraft, con causas y soluciones.

## El AppImage no se abre

### 1. Falta el permiso de ejecución

```bash
chmod +x TypeCraft-1.0.0-x86_64.AppImage
./TypeCraft-1.0.0-x86_64.AppImage
```

### 2. Falta FUSE 2

Síntoma típico:

```text
dlopen(): error loading libfuse.so.2
AppImages require FUSE to run.
```

Soluciones:

```bash
# Opción A: ejecutar sin FUSE
./TypeCraft-1.0.0-x86_64.AppImage --appimage-extract-and-run

# Opción B: instalar FUSE 2 (Debian/Ubuntu)
sudo apt install libfuse2

# Opción C: instalar FUSE 2 (Fedora)
sudo dnf install fuse-libs
```

En distribuciones muy nuevas, el paquete puede llamarse `libfuse2t64` o similar.

### 3. El sandbox de Chromium falla

En contenedores o sistemas sin namespaces:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --no-sandbox
```

Úsalo solo si entiendes el riesgo: desactiva el sandbox de Chromium.

### 4. Wayland

TypeCraft funciona en Wayland, pero algunos compositores muestran avisos o problemas de foco. Prueba X11:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --ozone-platform=x11
```

Los avisos de Wayland sobre `libva` o `EGL` suelen ser inofensivos.

## La ventana se ve en blanco o negra

Prueba a desactivar la aceleración por hardware:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --disable-gpu
```

También puedes forzar X11:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --ozone-platform=x11
```

Si el problema empezó tras actualizar drivers, revisa la salida de la terminal con:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --enable-logging
```

## La ventana se ve borrosa o demasiado grande

Fuerza el factor de escala:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --force-device-scale-factor=1
```

En pantallas HiDPI, prueba `1.25`, `1.5` o `2`.

## El compilador muestra `TS2318: Cannot find global type`

Este error significa que las librerías estándar de TypeScript no están disponibles.

### En el AppImage

Comprueba que el paquete incluye `resources/tslib`:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --appimage-extract
ls squashfs-root/resources/tslib | wc -l
```

Debe devolver **99**. Si no, el AppImage se compiló sin `extraResources` o sin `src/vendor/tslib`.

### En desarrollo

```bash
ls src/vendor/tslib/*.d.ts | wc -l
```

Debe devolver 99. Si falta, vuelve a copiarlas:

```bash
cp node_modules/typescript/lib/lib.*.d.ts src/vendor/tslib/
```

### Al compilar desde cero

Revisa que `package.json` tenga:

```json
"extraResources": [
  {
    "from": "src/vendor/tslib",
    "to": "tslib",
    "filter": ["**/*"]
  }
]
```

Y que `main.js` use `process.resourcesPath/tslib` cuando existe.

## La IA no responde

### Pollinations

- Puede estar saturado o limitar peticiones.
- Espera unos minutos y vuelve a intentarlo.
- TypeCraft guarda las pistas locales automáticamente.
- Si el problema persiste, cambia a **Solo pistas locales**.

### Gemini o Groq

- Comprueba que la clave está pegada correctamente.
- Verifica que la clave tiene cuota gratuita disponible.
- Revisa el modelo: si escribiste uno inexistente, el proveedor devuelve error.
- Vuelve al modelo por defecto:

  ```text
  Gemini: gemini-2.5-flash
  Groq:   llama-3.3-70b-versatile
  ```

### Error de red o timeout

- La petición tiene un límite de 45 segundos.
- Comprueba la conexión y el firewall.
- Si usas un proxy, Electron puede necesitar configuración adicional del sistema.

### La respuesta llega vacía

El proveedor puede devolver un formato inesperado. Prueba otro modelo o proveedor. Si se repite, abre un issue con el mensaje de error (sin incluir tu clave).

## Las notas no se guardan

### Comprueba la carpeta

En **Ajustes → Carpeta de notas** verás la ruta actual. Asegúrate de que existe y tienes permisos de escritura.

```bash
ls -ld ~/Documentos/TypeCraft/Notas
```

Si no existe:

```bash
mkdir -p ~/Documentos/TypeCraft/Notas
```

### Cambia de carpeta

Usa **Cambiar** en los ajustes y elige una carpeta con permisos, por ejemplo `~/TypeCraft/Notas`.

### El archivo está pero la interfaz no lo muestra

Pulsa **Abrir .md** o **Carpeta**. Si el archivo se abrió en otro editor, puede estar bloqueado; ciérralo y vuelve a generar las notas.

### Las notas de IA no se actualizan solas

Es intencionado: una mentoría IA visible no se sobrescribe con apuntes locales automáticos. Pulsa **Actualizar mentoría** o cambia a **Solo pistas locales** y pide los apuntes de nuevo.

## No aparecen los diálogos de abrir/guardar

En Wayland, algunos compositores tienen problemas con los diálogos nativos. Prueba:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --ozone-platform=x11
```

Si usas un entorno remoto (SSH, VNC), el diálogo puede abrirse en otra pantalla o no tener portal disponible.

## El portapapeles no funciona

- **Copiar prompt** y **Copiar JS** usan el portapapeles del sistema.
- En sesiones remotas o sin gestor de portapapeles, puede fallar.
- Prueba a copiar manualmente el texto del panel o usa los botones de IA web en un navegador local.

## La interfaz se ve translúcida al abrir los ajustes

Es la animación de entrada. Espera medio segundo; si persiste, puede ser un problema de composición con `backdrop-filter`. Prueba:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --disable-gpu
```

## El AppImage tarda en abrir la primera vez

Es normal. El AppImage se monta o se extrae en `/tmp` la primera vez. Las siguientes aperturas suelen ser más rápidas. Si el sistema tiene poca memoria, usa `--appimage-extract-and-run`.

## Consumo de memoria alto

Electron usa varios procesos (principal, renderer, GPU). Es esperable un consumo de cientos de MB. Para reducirlo:

- Cierra otras aplicaciones Electron.
- Usa `--disable-gpu` si la GPU causa problemas.
- No mantengas varias instancias abiertas.

## La app no arranca después de actualizar

Borra la caché de Electron y vuelve a probar:

```bash
rm -rf ~/.config/TypeCraft/Cache
rm -rf ~/.config/TypeCraft/GPUCache
```

Si el problema empezó tras cambiar ajustes, renombra la configuración:

```bash
mv ~/.config/TypeCraft ~/.config/TypeCraft.bak
```

TypeCraft creará una configuración nueva. Puedes restaurar el backup después.

## Cómo recoger información para un issue

Ejecuta desde una terminal:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --enable-logging 2>&1 | tee typecraft.log
```

Incluye en el issue:

- Distribución y versión.
- Entorno: X11 o Wayland.
- Versión de TypeCraft (barra inferior).
- Pasos para reproducir.
- El log, **sin claves API ni código confidencial**.

## Desinstalar

```bash
# Aplicación
rm ~/Descargas/TypeCraft/TypeCraft-1.0.0-x86_64.AppImage

# Ajustes y clave
rm -rf ~/.config/TypeCraft

# Notas (opcional)
rm -rf ~/Documentos/TypeCraft
```

No hay paquetes del sistema ni servicios que desinstalar.
