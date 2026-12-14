# Pulso MX · Almacén dimensional público de indicadores anuales

Trabajo de Ingeniería en Sistemas Computacionales. Corte de evaluación del 14 de diciembre de 2026.

## Problema y justificación

¿Qué comparación entre países puede sostenerse cuando dos indicadores tienen fechas de referencia diferentes? Un tablero que omite el año puede inducir a tratar una cifra antigua como actual. También es fácil sumar tasas o interpretar una ausencia como cero al combinar hojas de cálculo. En esta selección, el último PIB de México se refiere a 2025 y el último dato de uso de Internet corresponde a 2024. Preservar estos años es parte del problema de ingeniería.

El proyecto estudia si una institución educativa puede ofrecer series comparables, consultas ad hoc y evidencia de origen usando alojamiento estático. La selección de un distribuidor común permite concentrar la evaluación en trazabilidad y semántica. Cada institución productora mantiene sus propias decisiones metodológicas.

## Objetivos y alcance

El objetivo general es construir y evaluar un almacén reproducible para estudiar México en contexto internacional. Los objetivos específicos son enlazar cada celda a dos respuestas oficiales, conservar nulos y revisiones, servir dimensiones conformadas, habilitar comparación y consulta SQL en el cliente y medir la reproducción desde una copia limpia.

Se incluyen diez indicadores, ocho países, cuatro dominios y los años 2000–2025. La comparación es descriptiva y nacional. La selección no representa estadísticamente a todos los países. No se infiere causalidad ni se realizan predicciones.

## Marco teórico

| Sistema | Unidad de trabajo y finalidad | Ejemplo de uso en esta investigación |
|---|---|---|
| Base transaccional u OLTP | Operaciones individuales con escrituras frecuentes y consistencia inmediata | Un registro administrativo que recibe inscripciones. Queda fuera del alcance. |
| Data Lake | Archivos en diversos formatos cuyo esquema puede interpretarse al leer | Bronze aplica el principio de conservar originales. Por sí solo constituye un archivo de origen limitado. |
| Data Warehouse | Hechos con un grano explícito, dimensiones comunes y series sujetas a controles | DuckDB permite repetir la consulta y seguir el vínculo de cada registro con WDI. |
| Business Intelligence | Selección, presentación y análisis de medidas para responder preguntas | Los paneles y la matriz convierten la serie validada en comparaciones interpretables. |

Siguiendo a Kimball Group (s. f.-b), se seleccionó el proceso de observación anual, se fijó el grano y se identificaron dimensiones y hechos. Una observación ocupa un país, indicador y año. La distinción entre medidas aditivas, semiaditivas y no aditivas guía la selección de cálculos (Kimball Group, s. f.-a). La comparación temporal de una tasa se expresa mediante diferencia en puntos porcentuales. La disponibilidad se resume por conteos.

## Metodología y arquitectura

Se aplicó un desarrollo incremental con un primer corte de PIB. Su criterio de salida fue recuperar 26 valores de México desde Parquet en el navegador y representarlos mediante ECharts. Tras verificar ese recorrido se incorporaron nueve series con revisión común. La investigación documental y las restricciones de cada candidato aparecen en [el registro de fuentes](../DATA_LICENSES.md).

El proceso combina ETL para extraer, validar y tipar los originales con ELT para materializar hechos y calcular vistas después de la carga en DuckDB. Se evita incorporar observaciones históricas de otra revisión para rellenar huecos, de acuerdo con la [política de revisiones de WDI](https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed). Los [diagramas y el diccionario](MODELO.md) especifican decisiones de implementación.

El cliente Astro utiliza matrices JSON por indicador para las vistas. El análisis OLAP permite seleccionar cortes, combinar filtros, rotar las dimensiones visibles, resumir por década y recorrer la agregación hasta una fila. El usuario puede reproducir las operaciones con [el manual y los ejemplos SQL](USO.md). Los cálculos libres se ejecutan en un Worker con un conjunto de datos público y un motor de un solo hilo. Esta elección reduce requisitos de cabeceras y desplaza el coste de memoria al dispositivo del lector.

## Calidad, seguridad y evaluación

Se contrastaron la totalidad de claves y valores contra el original y se releyeron todas las tablas exportadas. Se usaron copias mutadas exclusivamente en pruebas para verificar el rechazo de cambios de contrato, fechas, identificadores y contradicciones. Se ensayó la persistencia de la versión activa tras un fallo. Los controles de permisos de publicación, datos y ejecución se describen en [SECURITY.md](../SECURITY.md).

El diseño experimental incluyó una reconstrucción desde archivos candidatos a Git en otro directorio sin almacén, dependencias ni salida web preexistentes. Se repitieron las pruebas con prefijo de repositorio y desde la raíz, usando Chromium sin conexiones ajenas al servidor local. Se registraron capturas, tiempos y resultados en [evidencia](evidencia/). Las mediciones describen una ejecución local, sin pretensión de estimar latencias de Internet.

## Resultados e interpretación

El producto cartesiano de 10 series, 8 economías y 26 años da 2,080 celdas. Se obtuvieron 1,899 valores y 181 ausencias, con una disponibilidad global de 91.30 %. Ninguna celda de la edición aceptada quedó huérfana. No hubo duplicados en la captura. Las dos tasas brutas de matrícula aportan 161 valores cada una de 208 posibles. Juntas concentran 94 ausencias. El PIB nominal, el PIB por habitante y la población total cubren las 208 combinaciones en cada caso.

La matrícula secundaria bruta de México de 2024 alcanza 103.0933 % en la serie consultada. La población matriculada puede incluir estudiantes fuera de la edad de referencia, por lo que una validación general que rechazara porcentajes superiores a 100 eliminaría una observación válida. La [ficha oficial de matrícula](https://data.worldbank.org/indicator/SE.SEC.ENRR) y la metodología conservada sustentan esta interpretación. La conciliación y los resultados de pruebas se detallan en [la auditoría](AUDITORIA.md).

## Limitaciones y trabajo futuro

El corte anual es deliberado. Ampliarlo requiere revisar la disponibilidad y las pruebas de cobertura. Un segundo conector nacional exigiría revisar permisos y definir correspondencias entre fechas fiscales, civiles y escolares. La evolución territorial podría requerir claves sustitutas y vigencias de dimensión. La evaluación actual se limita a Chromium en Windows, sin prueba de campo con lectores de pantalla ni experiencia de producción en Pages. Con más países se debería evaluar particionar por dominio o serie y medir tráfico real antes de elevar el presupuesto de transferencia.

## Conclusiones

El prototipo permite reproducir el trayecto desde un cuerpo JSON oficial hasta una fila consultable en SQL local. El rastreo de la revisión y las ausencias es decisivo para interpretar los resultados. La arquitectura estática permitió separar el coste del motor SQL del recorrido inicial. La validación remota del alojamiento sigue pendiente de autorización.

## Referencias en formato APA 7

Banco Mundial. (s. f.-a). *API basic call structures*. World Bank Data Help Desk. https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures

Banco Mundial. (s. f.-b). *How are revisions managed?* World Bank Data Help Desk. https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed

Banco Mundial. (s. f.-c). *World development indicators* [Conjunto de datos]. Recuperado el 14 de diciembre de 2026, de https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators

DuckDB Foundation. (s. f.). *Load extensions*. DuckDB. https://duckdb.org/docs/api/wasm/extensions

GitHub. (s. f.-a). *GitHub Pages limits*. GitHub Docs. Recuperado el 14 de diciembre de 2026, de https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

GitHub. (s. f.-b). *Using custom workflows with GitHub Pages*. GitHub Docs. https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

Kimball Group. (s. f.-a). *Additive, semi-additive, and non-additive facts*. https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/additive-semi-additive-non-additive-fact/

Kimball Group. (s. f.-b). *Four-step dimensional design process*. https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/
