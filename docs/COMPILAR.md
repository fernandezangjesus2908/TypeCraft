# Compilar y publicar

Esta guía explica cómo ejecutar TypeCraft en desarrollo, generar el AppImage y publicarlo en GitHub.

## Requisitos

- Linux x86_64 (probado en X11 y Wayland).
- **Node.js 22 LTS o superior** y npm.
- Espacio libre: unos 500 MB para `node_modules` y el build.
- Para ejecutar el AppImage: FUSE 2, o el modo `--appimage-extract-and-run`.

Comprueba las versiones:

```bash
node -v
npm -v
```

## Instalar dependencias

Desde la raíz del repositorio:

```bash
npm ci
```

Si no existe `package-lock.json` o quieres actualizarlo:

```bash
npm install
```

`npm ci` instala Electron, TypeScript, electron-builder y las dependencias de desarrollo. Los recursos de la interfaz (Ace, fuentes, marked, DOMPurify y las librerías de TypeScript) ya están versionados en `src/vendor/`, así que la app no descarga nada en tiempo de ejecución.

## Desarrollo

```bash
npm start
```

Si el entorno no permite el sandbox de Chromium (por ejemplo, un contenedor):

```bash
npx electron . --no-sandbox
```

La ventana se abre a 1440 × 930. Los cambios en `src/` se ven al recargar; para cambios en `main.js` o `mentor.js`, reinicia Electron.

### Depuración de la interfaz

Puedes abrir el puerto de depuración remota:

```bash
npx electron . --no-sandbox --remote-debugging-port=9333
```

Y conectar cualquier cliente CDP o el inspector de Chrome en `http://127.0.0.1:9333`.

## Generar el AppImage

```bash
npm run dist
```

El comando ejecuta:

```bash
electron-builder --linux AppImage --x64
```

Resultado:

```text
dist/TypeCraft-1.0.0-x86_64.AppImage
```

Tamaño aproximado: **126 MB**.

### Qué hace electron-builder

1. Copia el código a `dist/linux-unpacked/`.
2. Empaqueta `main.js`, `mentor.js`, `preload.js`, `src/` y `package.json` en `app.asar`.
3. Copia `src/vendor/tslib/` a `resources/tslib/` mediante `extraResources`.
4. Genera el AppImage con el icono `build/icon.png`.
5. Añade la entrada de escritorio y el nombre de aplicación.

### Verificar el paquete

```bash
# Debe haber 99 archivos .d.ts
ls dist/linux-unpacked/resources/tslib/*.d.ts | wc -l

# Abrir la versión desempaquetada
./dist/linux-unpacked/typecraft --no-sandbox
```

Si el compilador muestra errores `TS2318: Cannot find global type 'Array'`, las librerías no llegaron al paquete. Revisa que `extraResources` siga en `package.json` y que `src/vendor/tslib/` exista.

### Probar el AppImage

```bash
chmod +x dist/TypeCraft-1.0.0-x86_64.AppImage
./dist/TypeCraft-1.0.0-x86_64.AppImage
```

Sin FUSE:

```bash
./dist/TypeCraft-1.0.0-x86_64.AppImage --appimage-extract-and-run
```

## Build limpio

Si cambias el icono, las librerías o la configuración:

```bash
rm -rf dist
npm run dist
```

No borres `src/vendor/`: es parte del código fuente.

## GitHub Actions

El repositorio incluye `.github/workflows/build.yml`. Se puede lanzar manualmente desde **Actions → Build AppImage → Run workflow** y también se ejecuta al empujar un tag `v*`.

El workflow:

1. Instala Node 22.
2. Ejecuta `npm ci`.
3. Genera el AppImage con `--publish never`.
4. Sube el AppImage como artefacto.
5. Si el evento es un tag, crea una Release con `gh release create` y adjunta el AppImage.

Para que el paso de Release funcione, el workflow necesita `permissions: contents: write`, que ya está configurado.

## Publicar una versión

1. Actualiza la versión en `package.json`.
2. Actualiza `CHANGELOG.md`.
3. Haz commit.
4. Crea y empuja un tag:

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

5. El workflow compila y crea la Release.
6. Si prefieres hacerlo a mano, adjunta el AppImage a la Release desde la web de GitHub.

> **Importante:** el AppImage pesa unos 126 MB y GitHub rechaza archivos de más de 100 MB en el repositorio. No lo añadas con `git add`. Va como **asset de una Release**, donde el límite es mucho mayor.

## Estructura del build

```text
dist/
├── TypeCraft-1.0.0-x86_64.AppImage   ← entregable
├── linux-unpacked/                   ← versión desempaquetada
│   ├── typecraft
│   └── resources/
│       ├── app.asar
│       └── tslib/                    ← librerías estándar de TypeScript
└── builder-effective-config.yaml
```

## Problemas frecuentes de build

### `Electron failed to install correctly`

Vuelve a instalar el binario:

```bash
node node_modules/electron/install.js
```

O borra `node_modules` y ejecuta `npm ci` de nuevo.

### `Cannot find module 'typescript'`

```bash
npm ci
```

### `TS2318` en el AppImage

Falta `resources/tslib`. Comprueba:

```bash
ls dist/linux-unpacked/resources/tslib | wc -l
```

Debe devolver 99. Si no, revisa `extraResources` y vuelve a compilar.

### El AppImage no arranca

```bash
chmod +x TypeCraft-1.0.0-x86_64.AppImage
./TypeCraft-1.0.0-x86_64.AppImage --appimage-extract-and-run
```

Si el problema es el sandbox:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --no-sandbox
```

### La ventana se ve borrosa

Fuerza el factor de escala:

```bash
./TypeCraft-1.0.0-x86_64.AppImage --force-device-scale-factor=1
```

## Limpiar artefactos

```bash
rm -rf dist
```

No borres `package-lock.json`: es necesario para builds reproducibles y para `npm ci` en CI.

## Licencias al distribuir

Si publicas un AppImage, incluye o enlaza [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md). Las licencias de Electron, TypeScript, Ace, marked, DOMPurify y las fuentes deben conservarse.
