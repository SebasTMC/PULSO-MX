# Pulso MX

Almacén analítico de indicadores anuales para México, Argentina, Brasil, Canadá, Chile, Colombia, España y Estados Unidos. La captura de referencia del 14 de diciembre de 2026 contiene 2,080 celdas de [World Development Indicators](https://datatopics.worldbank.org/world-development-indicators/release-note-toc.html), 1,899 con valor y 181 sin dato. Los años son 2000–2025 y la revisión WDI corresponde al 11 de noviembre de 2026. Cada serie tiene su propia cobertura.

![Panel en Chromium](docs/evidencia/panel.png)

## Inicio rápido en Windows

Abre esta carpeta en VS Code. Usa PowerShell, Python 3.13 y Node 24 con npm. Las tareas de `.vscode/tasks.json` se pueden ejecutar desde el menú Terminal. Si ya tienes uv 0.13.15 en PATH, omite las dos primeras líneas.

```powershell
python -m pip install --target .tools/uv-bootstrap uv==0.13.15
$env:Path = "$PWD\.tools\uv-bootstrap\bin;$env:Path"
uv sync --locked
uv run --locked python -m pipelines
npm.cmd --prefix web ci
$env:BASE_PATH = '/'
npm.cmd --prefix web run dev
```

Abre [localhost en el puerto 4321](http://localhost:4321/). El comando de desarrollo permanece en primer plano. Para detenerlo usa Ctrl+C. En Linux sustituye npm.cmd por npm y usa `export BASE_PATH=/`. Las variables se leen del entorno del proceso. El archivo .env.example muestra las opciones disponibles.

La reconstrucción usa los archivos originales de `snapshots/wdi`. Solo la instalación inicial necesita descargar paquetes. Para obtener otra edición utiliza `uv run --locked python -m pipelines --refresh`. Reinicia Astro o reconstruye el sitio después de cada cambio. El comando sin argumentos vuelve al corte versionado. No mezcles ambos comandos si deseas conservar activa la edición más reciente.

## Prueba del paquete estático

Desde la raíz en PowerShell, con las dependencias instaladas, ejecuta lo siguiente.

```powershell
uv audit --locked
uv run --locked ruff check pipelines scripts tests
uv run --locked ruff format --check pipelines scripts tests
uv run --locked pytest -q
$env:BASE_PATH = '/data-warehouse/'
npm.cmd --prefix web run check
npm.cmd --prefix web run build
python scripts/verify_site.py
npm.cmd --prefix web audit
Push-Location web
npx.cmd --no-install playwright install chromium --only-shell
Pop-Location
npm.cmd --prefix web test
python scripts/serve.py
```

Abre [la vista del proyecto](http://127.0.0.1:4173/data-warehouse/). Para el servidor antes de repetir Playwright, o usa otro puerto mediante `$env:PORT`. La prueba crea un servidor temporal y verifica el prefijo. `$env:EVIDENCE='1'` regenera capturas y mediciones en docs/evidencia. Para restaurar el prefijo de desarrollo usa `$env:BASE_PATH='/'`.

## Publicación con autorización del propietario

1. Revisa los archivos, [licencias](DATA_LICENSES.md), [auditoría](docs/AUDITORIA.md) y [seguridad](SECURITY.md). Crea en GitHub un repositorio vacío llamado data-warehouse, público si se usa el plan gratuito para repositorios públicos. Deja desmarcada la creación de README y licencia. Si ya tienes el repositorio y su contenido sincronizado, pasa al punto 3.
2. En esta carpeta inicial sin commits, después de autorizar la publicación y con Git autenticado, sustituye USUARIO por el propietario real y ejecuta los comandos siguientes. No fuerzan cambios en el remoto.

```powershell
git add -- .github .vscode .env.example .gitattributes .gitignore AGENTS.md README.md LICENSE DATA_LICENSES.md CHANGELOG.md SECURITY.md CONTRIBUTING.md pyproject.toml uv.lock config docs pipelines scripts snapshots tests warehouse web
git status --short
git commit -m "Incorporar Pulso MX y el corte verificado de WDI"
git branch -M main
git remote add origin https://github.com/USUARIO/data-warehouse.git
git push -u origin main
```

3. En Settings → Pages → Build and deployment selecciona GitHub Actions. Habilita Actions para el repositorio y permite desplegar la rama predeterminada en el entorno github-pages.
4. Confirma la integración continua. Abre Actions → Publicar en GitHub Pages → Run workflow y selecciona la rama predeterminada. Desmarca la actualización para publicar exactamente la captura incluida. Si la activas se extraen datos en ese momento y se repite la validación. No se reutiliza implícitamente un artefacto mensual.
5. El flujo calcula el prefijo por nombre del repositorio y usa la raíz para un sitio de usuario. Para un dominio personalizado que sirva desde la raíz define la variable de Actions BASE_PATH como `/`. El trabajo publish devuelve la URL y comprueba HTML, catálogo, Parquet y Wasm. En esa URL revisa el panel, la descarga y una consulta SQL. No se ha ejecutado este paso remoto en la entrega local.

El flujo mensual se ejecuta el día 5 a las 08:27 UTC y bajo demanda. Genera un artefacto por ejecución con retención de 30 días. La publicación requiere el flujo manual. No hay commits automáticos ni tokens de proveedor.

## Documentos

- [Informe académico y referencias](docs/INFORME.md)
- [Guía técnica, arquitectura, diccionario y operaciones OLAP](docs/MODELO.md)
- [Manual de usuario y consultas](docs/USO.md)
- [Evidencia y auditoría por requisito](docs/AUDITORIA.md)
- [Plan y bitácora](docs/IMPLEMENTATION_STATUS.md)
- [Licencias e investigación de proveedores](DATA_LICENSES.md)
