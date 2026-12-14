# Registro de fuentes y condiciones de reutilización

## Edición WDI

Se consultaron las fichas el 14 de diciembre de 2026. Las diez indican CC BY 4.0. El Banco Mundial distribuye World Development Indicators. Distintas instituciones producen las estadísticas. Las fichas enlazadas identifican productores y notas metodológicas. Los metadatos originales de cada serie constan en `snapshots/wdi/<código>.meta.json`. Los datos, URL exacta, hora UTC y SHA-256 se conservan en el mismo directorio y en [el manifiesto](snapshots/wdi/manifest.json).

| Serie y ficha WDI | Unidad original | Valores presentes / 208 |
|---|---|---:|
| [NY.GDP.MKTP.CD](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD) | USD corrientes | 208 |
| [NY.GDP.PCAP.CD](https://data.worldbank.org/indicator/NY.GDP.PCAP.CD) | USD corrientes por habitante | 208 |
| [FP.CPI.TOTL.ZG](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG) | Variación porcentual anual | 188 |
| [SP.POP.TOTL](https://data.worldbank.org/indicator/SP.POP.TOTL) | Personas | 208 |
| [SP.DYN.LE00.IN](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) | Años | 200 |
| [SE.SEC.ENRR](https://data.worldbank.org/indicator/SE.SEC.ENRR) | Porcentaje bruto | 161 |
| [SE.TER.ENRR](https://data.worldbank.org/indicator/SE.TER.ENRR) | Porcentaje bruto | 161 |
| [IT.NET.USER.ZS](https://data.worldbank.org/indicator/IT.NET.USER.ZS) | Porcentaje de población | 200 |
| [EG.ELC.ACCS.ZS](https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS) | Porcentaje de población | 200 |
| [SI.POV.GINI](https://data.worldbank.org/indicator/SI.POV.GINI) | Índice de 0 a 100 | 165 |

Al reutilizar, atribuir a Banco Mundial, *World Development Indicators*, incluir código, título, productor de la ficha, enlace, revisión y [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Identificar las adaptaciones de Pulso MX y las propias. El proyecto selecciona ocho países y 26 años, normaliza tipos y etiquetas, convierte formatos, expresa escalas legibles y calcula diferencias, cuantiles y cobertura. No implica respaldo institucional. Revisar las [condiciones de licenciamiento](https://datacatalog.worldbank.org/public-licenses) ante cada ampliación. No extrapolar la licencia de estas series a otros productos.

[Indicadores V2](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation) permite consultas sin clave. La [estructura de llamadas](https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures) admite rangos, países separados por punto y coma y respuestas JSON o XML. Usamos JSON con source=2. El tamaño de página solicitado es 500 y la respuesta debe tener una sola página. En los documentos consultados no se confirmó una cuota numérica por segundo. Se usan solicitudes secuenciales, pausa de 300 ms, control de 429, reintentos limitados y un máximo de 2 MB por archivo. Las [notas de actualización](https://datatopics.worldbank.org/world-development-indicators/release-note-toc.html) incluyen ediciones trimestrales y extraordinarias. La respuesta indica la revisión de la base. No ofrece una fecha de publicación individual. Las estimaciones de organismos y revisiones históricas se identifican en sus metodologías.

## Otras vías evaluadas

Se revisó la documentación o el portal de cada opción. Las siguientes vías carecen de prueba integral de extracción, derechos y compatibilidad específica en esta edición. No se contabilizan como conectores activos.

| Institución | Hallazgo y decisión |
|---|---|
| [INEGI](https://www.inegi.org.mx/servicios/api-indicadores/) | La API del Banco de Indicadores documenta un token. No se proporcionó uno. Una futura serie estatal requeriría otra dimensión territorial. |
| [Banco de México](https://www.banxico.org.mx/SieAPIRest/swagger/index.html) | SIE documenta series, versiones y rangos. No se efectuó una llamada autenticada. Primero habría que acordar el criterio de corte y agregación para series diarias. |
| [FMI](https://data.imf.org/en/Resource-Pages/IMF-API) | Publica API SDMX. Para inflación se conservó la serie distribuida por WDI que acredita a International Financial Statistics. |
| [OCDE](https://www.oecd.org/en/data/insights/data-explainers/2024/09/api.html) | Dispone de documentación de API. WDI ya identifica aportaciones de cuentas nacionales de la OCDE. |
| [Naciones Unidas](https://data.un.org/) | El portal ofrece datos internacionales. WDI acredita fuentes de población de la ONU. Una versión distinta podría modificar toda la serie. |
| [OIT](https://ilostat.ilo.org/data/bulk/) | ILOSTAT ofrece archivos CSV comprimidos y diccionarios. Empleo requiere fijar edad, metodología y tipo de estimación. |
| [UNESCO UIS](https://databrowser.uis.unesco.org/) | Permite exportar CSV y Excel. Los metadatos WDI ya acreditan a UNESCO en ambas matrículas. |
| [SEP](https://planeacion.sep.gob.mx/estadisticaeducativas.aspx) | Dispone de reportes educativos por ciclos. Se requiere una regla explícita para relacionar ciclos y años. |
| [Datos Abiertos de México](https://www.datos.gob.mx/) | Es un catálogo multisectorial. Cada recurso necesita su propia validación de período, responsable y licencia. |

## Software y recursos

La licencia MIT del código propio se encuentra en [LICENSE](LICENSE). Los datos y el software de terceros mantienen sus licencias. La compilación crea credits.txt con avisos de DuckDB, DuckDB-Wasm, Lucide, flag-icons, Inter, ECharts, ZRender y Apache Arrow. Las banderas provienen de flag-icons. La [extensión Parquet firmada](https://extensions.duckdb.org/v1.4.3/wasm_mvp/parquet.duckdb_extension.wasm) para el motor 1.4.3 se conserva en web/vendor, con SHA-256 `0785c6c95d003eff4faa7b3b4b660f02c9c92f6d68d135ddf330d42e3a650600`. Se copia sin alterar en la ruta del motor. Al cambiar el paquete Wasm, comprobar motor, plataforma, firma, licencia y hash según la [documentación del proveedor](https://duckdb.org/docs/api/wasm/extensions).
