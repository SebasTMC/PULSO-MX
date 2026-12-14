# Auditoría de Pulso MX

**Fecha de evaluación** 14 de diciembre de 2026, Ciudad de México. **Alcance** código local y paquete estático. El repositorio inicial carecía de archivos de proyecto, commits y remoto. No se realizó ninguna publicación, push ni cambio de configuración de GitHub.

## Dictamen por apartado del encargo

| Apartado | Estado | Evidencia o condición |
|---|---|---|
| 1. Desarrollo y verificación | IMPLEMENTADO Y VERIFICADO | Archivos reales, entornos locales, ejecución de Python, Astro, DuckDB y Chromium. |
| 2. Plataforma pública | IMPLEMENTADO SIN VERIFICACIÓN COMPLETA | El paquete estático y la consulta local funcionan. Falta URL pública. |
| 3. Veracidad y linaje | IMPLEMENTADO Y VERIFICADO | 20 respuestas, huellas, fichas, marcas de tiempo, revisión y conciliación por celda. La fuente no proporciona publicación individual. |
| 4. Dominio | IMPLEMENTADO Y VERIFICADO | Diez series en cuatro módulos. México y siete comparadores. |
| 5. Fuentes | IMPLEMENTADO Y VERIFICADO | Un conector WDI y evaluación documental de nueve vías adicionales. No se atribuye conectividad operativa a las vías descartadas. |
| 6. Tecnología | IMPLEMENTADO Y VERIFICADO | uv.lock, package-lock.json y reconstrucción limpia. DuckDB y PyArrow realizan la transformación sin una capa adicional de dataframes. |
| 7. Restricciones de Pages | IMPLEMENTADO SIN VERIFICACIÓN COMPLETA | Pruebas HTTP sin cabeceras especiales, dos prefijos, Worker MVP y alternativa sin Wasm. El CDN real sigue sin verificarse. |
| 8. Medallion | IMPLEMENTADO Y VERIFICADO | Bronze, Silver y Gold por edición, comprobación de integridad y activación atómica del puntero. |
| 9. Modelo dimensional | IMPLEMENTADO Y VERIFICADO | Siete dimensiones, siete claves foráneas, hecho común, mart de series, último dato y cobertura. |
| 9. SCD tipo 2 | NO APLICABLE | Corte de una sola revisión. Historia conservada por edición. |
| 10. Pipeline | IMPLEMENTADO Y VERIFICADO | Ejecución en línea y reconstrucción, detección de cambios, reintentos con transporte de prueba y conservación de la edición activa tras un fallo. |
| 10. Incremento por año | NO APLICABLE | WDI revisa años previos. Se procesa la ventana completa de 26 años. |
| 11. Web y laboratorio | IMPLEMENTADO Y VERIFICADO | Doce rutas, cuatro paneles por dominio, inicio con panel general, explorador, SQL, catálogo, arquitectura, calidad, fuentes y manuales. |
| 12. OLAP | IMPLEMENTADO Y VERIFICADO | Filtros, matriz, cobertura por década, desglose anual y consulta del origen. La dimensión de fuente contiene un único distribuidor. |
| 13. Accesibilidad y diseño | IMPLEMENTADO SIN VERIFICACIÓN COMPLETA | Verificación visual, anchos de escritorio y móvil, teclado y tema. No se realizó una auditoría WCAG ni de lector de pantalla. |
| 14. Organización | IMPLEMENTADO Y VERIFICADO | [Inventario](ARCHIVOS.txt), [modelo y decisiones](MODELO.md). |
| 15. Automatización | IMPLEMENTADO SIN VERIFICACIÓN COMPLETA | actionlint sin errores. Los pasos de validación se ejecutaron en Windows. La ejecución de los workflows alojados, cron y permisos sigue pendiente. |
| 16. Seguridad | IMPLEMENTADO SIN VERIFICACIÓN COMPLETA | Controles locales, inventario del sitio, acceso a datos públicos y auditorías de dependencias. No existe auditoría independiente de seguridad ni de configuración remota. |
| 17. Pruebas | IMPLEMENTADO Y VERIFICADO | 21 casos Python y 8 de navegador, conciliación integral y comprobación estática. El alojamiento remoto se distingue en el punto 21. |
| 18. Rendimiento | IMPLEMENTADO SIN VERIFICACIÓN COMPLETA | Bytes y latencia locales medidos. Memoria de DuckDB configurada, sin perfil del consumo total ni mediciones del CDN. |
| 19. Trabajo académico | IMPLEMENTADO Y VERIFICADO | [Informe](INFORME.md), diagramas, manuales y referencias. |
| 20. Fases | IMPLEMENTADO Y VERIFICADO | [Bitácora](IMPLEMENTATION_STATUS.md). |
| 21. Aceptación local | IMPLEMENTADO Y VERIFICADO | Reconstrucción limpia, prueba en raíz, subdirectorio y modo de desarrollo. |
| 21. Despliegue y prueba pública | BLOQUEADO | El propietario debe autorizar el destino y la publicación. Falta un remoto y un entorno GitHub Pages. |
| 22. Auditoría | IMPLEMENTADO Y VERIFICADO | Este informe, muestras, registros, inventario y capturas. |
| 23. Primer recorrido y ampliación | IMPLEMENTADO Y VERIFICADO | Primero PIB de México desde WDI hasta SVG mediante SQL real. Después diez series, con fuentes productoras adicionales mediante WDI. |
| Conectores directos adicionales | PENDIENTE | Fuera del corte inicial. Requieren equivalencias, licencia, revisión y pruebas propias. |

## Qué se entregó y cómo repetirlo

El [inventario completo](ARCHIVOS.txt) enumera los archivos del proyecto destinados a Git. El código de extracción, tipos, carga y exportación está en pipelines. Los contratos y consultas se encuentran en warehouse. Las salidas locales se obtienen siguiendo el identificador de data/current.json. El artefacto publicable es únicamente web/dist. Las dependencias instaladas, temporales, almacenes y archivos derivados están excluidos de Git.

Las instrucciones exactas de instalación, prueba, ejecución y publicación están en [README.md](../README.md). Las tareas de Windows en VS Code emplean el intérprete de .venv. Al abrir otra consola, si uv no está en PATH, vuelve a añadir la carpeta .tools/uv-bootstrap/bin al PATH de la sesión. Antes de publicar se debe revisar la [licencia MIT propuesta para el código](../LICENSE), la [atribución separada de datos y recursos](../DATA_LICENSES.md), el repositorio de destino, la rama y las reglas del entorno github-pages. No hay secreto de proveedor que configurar.

## Trazabilidad y conciliación

Se verificaron las licencias en las diez fichas del [registro institucional](../DATA_LICENSES.md). La API de datos de WDI respondió con una página de 208 celdas por serie y la API de metadatos con una definición por serie. Las respuestas son del 14 de diciembre de 2026 y señalan última revisión de la base el 11 de noviembre de 2026. El periodo cubre 2000–2025. El [manifiesto](../snapshots/wdi/manifest.json) registra la URL exacta, el hash y la hora de cada archivo.

La comprobación asoció indicador, ISO3 y año a cada registro y contrastó el número o nulo con Parquet y JSON de servicio. Se obtuvo igualdad para las 2,080 celdas. De ellas 181 carecen de valor. Los 1,899 números disponibles incluyen estimaciones publicadas por los productores. El proceso no imputa datos. No se observaron duplicados, rechazos ni referencias huérfanas en la edición aceptada.

| Serie de México | Año | WDI original | Parquet |
|---|---:|---:|---:|
| PIB nominal, USD corrientes | 2025 | 1832641364775.52 | 1832641364775.52 |
| Población total | 2025 | 131946900 | 131946900 |
| Matrícula terciaria bruta, % | 2024 | 48.203441619873 | 48.203441619873 |
| Uso de Internet, % | 2024 | 83.12233799 | 83.12233799 |

La [evidencia de carga](evidencia/carga.json) contiene las diez comparaciones, métricas de ejecución, controles, totales y hashes de Parquet. Los conteos obtenidos son 26 años, 8 geografías, 10 indicadores, 1 fuente, 8 unidades, 10 metodologías y 1 frecuencia. fact_observaciones y mart_series tienen 2,080 filas cada una. mart_ultimo tiene 80 y mart_cobertura 240. La vista interna v_detalle conserva el número de hechos.

## Verificación local

| Comprobación | Resultado observado |
|---|---|
| Extracción HTTPS sin credenciales | 20 respuestas válidas. 57.039 s en el recorrido completo con red. |
| Reconstrucción sin red de la captura | 0.706 s en la ejecución registrada. Firma sin cambios. |
| Pruebas de Python | 21 aprobadas, 0 fallidas, 0 omitidas. Incluyen integridad, rechazo de cambios, esquema, duplicados, claves y reconciliación. |
| Análisis estático | Ruff sin diagnósticos y formato comprobado en 11 archivos. Astro check y tsc sin errores. |
| Navegador | 8 aprobadas, 0 fallidas, 0 omitidas. Panel, exportaciones, navegación, tema, OLAP, consultas, caída de datos, alternativa sin Wasm y diseño móvil. |
| Laboratorio real | Las [cuatro consultas](USO.md) produjeron 26, 8, 26 y 8 filas. Se comprobó COUNT, fechas ISO, tope de 500 filas, descargas, error de columna, rechazo de escritura y reinicio al cancelar. |
| Reproducción | Copia sin node_modules, .venv, data ni dist. uv sync --locked y npm ci. Pruebas sobre la raíz y repetición en /data-warehouse/ con el mismo código. |
| Astro dev | En la copia se obtuvo el panel y se ejecutó el ejemplo de PIB con 26 filas. |
| Paquete de Pages | 12 páginas, 63 archivos, enlaces internos y huellas comprobados. El servidor de prueba solo admite el prefijo configurado. |
| Workflows | actionlint 1.7.12 sin diagnósticos. Ejecución real en GitHub bloqueada. |

El [registro extraído de Pytest y Playwright](evidencia/pruebas.json) enumera casos y duración. Las [capturas de escritorio](evidencia/panel.png), [móvil](evidencia/movil.png) y [laboratorio](evidencia/sql.png) proceden del paquete construido. La prueba de fallo interrumpe una petición local a propósito. Los casos de respuestas HTTP inválidas utilizan transporte simulado solo dentro de tests. El navegador ejecuta SQL real.

## Rendimiento y límites

Entorno Windows NT 10.0.26300 con seis procesadores lógicos, Python 3.13.5, DuckDB 1.5.6, PyArrow 26.0.1, Node 24.14.0, Astro 7.5.1, ECharts 6.1.0, paquete DuckDB-Wasm 1.32.0, Playwright 1.66.0 y Chromium 160 sin interfaz. Servidor local sin compresión de transporte. Los tiempos son observaciones individuales y pueden variar.

| Recurso | Presupuesto del proyecto | Medición bajo /data-warehouse/ |
|---|---:|---:|
| Archivos del sitio | 55 MB | 44,739,083 bytes |
| Once Parquet | 5 MB | 54,559 bytes |
| Recursos del panel sin el documento HTML | 1.35 MB | 737,055 bytes en 16 recursos |
| Apertura del panel con gráfica, imágenes y fuentes | 15 s | 378 ms |
| Primera ejecución SQL, incluido inicio | 60 s de carga y 10 s de consulta | 3,568 ms en total, 33.4 ms de consulta y transferencia al cliente |
| Memoria del motor | 128 MB configurados, un hilo | Sin medición del pico total del navegador |

Los [datos de navegación](evidencia/panel.json) usan Resource Timing y los [tiempos de SQL](evidencia/sql.json) se toman en la interfaz. La primera carga de SQL necesita unos 43 MB antes de compresión. Los paneles solicitan matrices separadas y no cargan Wasm ni Parquet. El empaquetado de ECharts supera 500 kB minificados en una ruta, dentro del presupuesto global establecido. El pequeño tamaño del conjunto hace innecesario particionar los Parquet por año.

Los [límites vigentes de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) indican 1 GB como máximo del sitio y tamaño recomendado del repositorio, diez minutos de despliegue y 100 GB mensuales de transferencia como límite flexible. La referencia de diez compilaciones por hora tiene una excepción para workflows personalizados de Actions. Es preciso observar el tráfico real si aumenta el uso del laboratorio.

## Incidencias y seguridad

- Dos instalaciones de npm superpuestas produjeron archivos transitorios incompletos. Se corrigió mediante una instalación limpia y se validó de nuevo con npm ci.
- npm informó cuatro entradas moderadas en la cadena Astro → SVGO → css-select → css-what. Se actualizó la resolución a css-what 8.1.0 y se repitieron instalación, compilación y pruebas. npm audit informó cero vulnerabilidades conocidas. uv audit --locked, comando experimental de esta versión, no informó avisos conocidos en 17 paquetes. Este resultado es puntual.
- El primer Worker solicitó Parquet al repositorio de DuckDB. Se fijó una copia firmada y se probaron las rutas con acceso limitado al origen local. Las comprobaciones incluyen rechazo de instrucciones no admitidas por el editor. Los límites configurados no garantizan un consumo total constante.
- Silver declaraba segundos, mientras que Parquet devolvía milisegundos. Se fijó la precisión declarada y se instaló tzdata en Windows para leer las fechas de Arrow. Las dos pruebas fallidas pasaron tras la corrección.
- Un cambio rápido entre rutas agotó la cola del servidor local. Se amplió la cola y se repitió la prueba del tema. Se corrigió también un recorte en el selector móvil. Los rechazos intencionales de los primeros ensayos escribían entradas de diagnóstico en la bitácora de desarrollo. Se aisló la bitácora de pruebas y se verificó que su ejecución deja sin cambios el hash del registro operativo.
- Las acciones se fijaron por commit y se redujeron permisos. El sitio excluye Bronze, Silver, DuckDB nativo, logs, archivos de entorno y código Python. Sin credenciales de proveedor y sin publicación en GitHub. Los controles y limitaciones se detallan en [SECURITY.md](../SECURITY.md).

## Trabajo pendiente

Autorizar y configurar el repositorio de destino, ejecutar Actions y comprobar la URL real. También quedan pendientes una evaluación de accesibilidad con usuarios, otros navegadores, medición remota y revisión de las licencias antes de ampliar el catálogo. Los permisos, la caché y la disponibilidad de GitHub no se infieren a partir de pruebas en localhost.
