# Subir TypeCraft a GitHub

La carpeta `TypeCraft-Repositorio` ya está preparada: contiene el código, la documentación, las capturas, la licencia y el workflow de build. Solo falta crear el repositorio remoto y subirla.

> **Antes de empezar:** el AppImage **no** está dentro de la carpeta del repositorio. Pesa unos 126 MB y GitHub no acepta archivos de más de 100 MB en el código. Se adjunta a una **Release**. El `.gitignore` ya lo excluye.

## Opción A · Git por terminal (recomendada)

### 1. Entra en la carpeta

```bash
cd ~/Documentos/TypeCraft-Repositorio
```

### 2. Comprueba que no hay basura

```bash
git status
```

Si aún no es un repositorio, este comando fallará; es normal. Comprueba también que no existan `node_modules/` ni `dist/`:

```bash
ls
```

No deben aparecer. Si aparecen, no los añadas: el `.gitignore` los excluye.

### 3. Inicializa el repositorio

```bash
git init
git add .
git status
```

Revisa que no se vaya a subir ningún AppImage, `node_modules` ni logs.

### 4. Haz el primer commit

```bash
git commit -m "TypeCraft 1.0.0: laboratorio de TypeScript con mentor socrático"
```

### 5. Crea el repositorio en GitHub

Puedes hacerlo desde la web:

1. Entra en [github.com/new](https://github.com/new).
2. Nombre: `typecraft`.
3. Visibilidad: pública o privada.
4. **No** marques "Add a README", "Add .gitignore" ni "Choose a license": ya están en la carpeta.
5. Pulsa **Create repository**.

O con GitHub CLI, si lo tienes instalado:

```bash
gh repo create typecraft --public --source=. --remote=origin --push
```

Si usas `gh repo create` con `--push`, puedes saltarte los pasos 6 y 7.

### 6. Conecta el remoto

Sustituye `TU-USUARIO` por tu usuario real:

```bash
git branch -M main
git remote add origin https://github.com/TU-USUARIO/typecraft.git
```

### 7. Sube el código

```bash
git push -u origin main
```

Si GitHub te pide contraseña, no uses tu contraseña normal: crea un **Personal Access Token** con permiso `repo` y úsalo como contraseña, o autentícate con:

```bash
gh auth login
```

## Opción B · GitHub Desktop

Si prefieres una interfaz gráfica:

1. Abre GitHub Desktop.
2. **File → Add local repository**.
3. Selecciona `~/Documentos/TypeCraft-Repositorio`.
4. Si dice que no es un repositorio, acepta **create a repository**.
5. Escribe el resumen del commit y pulsa **Commit to main**.
6. Pulsa **Publish repository**.
7. Elige nombre, visibilidad y desmarca la opción de mantener el código privado si quieres que sea público.

## Opción C · Subida web

La web de GitHub permite arrastrar archivos, pero es menos cómoda para una carpeta con muchos archivos (incluye 99 librerías `.d.ts`). Si la usas:

1. Crea el repositorio vacío.
2. Pulsa **uploading an existing file**.
3. Arrastra el contenido de la carpeta (no la carpeta entera; entra en ella y selecciona los archivos y subcarpetas).
4. GitHub puede limitar la subida a 100 archivos por vez; hazlo en varias tandas.
5. Escribe el mensaje de commit y confirma.

La opción A o B es más fiable.

## Publicar el AppImage en Releases

El AppImage está en:

```text
~/Descargas/TypeCraft/TypeCraft-1.0.0-x86_64.AppImage
```

### Desde la web

1. Entra en tu repositorio.
2. Pulsa **Releases → Draft a new release**.
3. Tag: `v1.0.0`.
4. Título: `TypeCraft 1.0.0`.
5. Describe los cambios (puedes copiar `CHANGELOG.md`).
6. Adjunta `TypeCraft-1.0.0-x86_64.AppImage` en **Attach binaries**.
7. Publica la release.

### Con GitHub CLI

```bash
gh release create v1.0.0 \
  ~/Descargas/TypeCraft/TypeCraft-1.0.0-x86_64.AppImage \
  --title "TypeCraft 1.0.0" \
  --notes-file CHANGELOG.md
```

### Con el workflow

El repositorio incluye `.github/workflows/build.yml`. Si empujas un tag, el workflow compila el AppImage y crea la release automáticamente:

```bash
git tag v1.0.0
git push origin v1.0.0
```

El workflow necesita `contents: write`, ya configurado. Puedes ver el progreso en **Actions**.

> Si ya creaste la release a mano, el workflow intentará crearla de nuevo. En ese caso, usa `workflow_dispatch` solo para generar el artefacto, o borra la release antes de empujar el tag.

## Revisa el resultado

Cuando termine la subida:

- [ ] El README se ve con las capturas.
- [ ] Los enlaces a `docs/` funcionan.
- [ ] `LICENSE` y `THIRD_PARTY_NOTICES.md` están presentes.
- [ ] No aparece `node_modules/`, `dist/` ni ningún `.AppImage` en el código.
- [ ] La release tiene el AppImage adjunto.
- [ ] La descripción del repositorio dice algo como: *Laboratorio de TypeScript con un mentor que da pistas, no soluciones.*

### Descripción y temas sugeridos

Descripción:

```text
Laboratorio de TypeScript con compilador local, notas Markdown y mentor IA socrático.
```

Temas:

```text
typescript, electron, education, learning, ai, appimage, ace-editor, socratic
```

## Actualizar el repositorio más adelante

```bash
cd ~/Documentos/TypeCraft-Repositorio
git add .
git commit -m "Describe el cambio"
git push
```

Para una nueva versión:

1. Cambia `version` en `package.json`.
2. Actualiza `CHANGELOG.md`.
3. Commit y push.
4. Crea el tag `v1.1.0` y empújalo.
5. El workflow genera el AppImage y la release.

## Si algo falla

### `remote origin already exists`

```bash
git remote set-url origin https://github.com/TU-USUARIO/typecraft.git
```

### `failed to push some refs`

Actualiza primero:

```bash
git pull --rebase origin main
git push
```

### GitHub rechaza un archivo grande

Comprueba que no hayas añadido el AppImage:

```bash
git ls-files | grep -i appimage
```

Si aparece, quítalo del índice:

```bash
git rm --cached RUTA_DEL_APPIMAGE
git commit -m "Quitar AppImage del repositorio"
git push
```

Si ya está en el historial, necesitarás reescribirlo con `git filter-repo` o crear un repositorio nuevo. Para evitarlo, mantén el `.gitignore` actual.

### No quiero subir las capturas

Puedes quitarlas de `screenshots/` y actualizar las referencias del README, pero se pierde parte de la presentación. El repositorio pesa menos de 5 MB con ellas.

## Checklist final

- [ ] Repositorio creado.
- [ ] Código subido a `main`.
- [ ] README con capturas visible.
- [ ] Release `v1.0.0` publicada.
- [ ] AppImage adjunto a la release.
- [ ] Enlace de descarga probado en otro equipo o en una ventana privada.
