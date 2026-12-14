# Guía técnica y modelo dimensional

## Flujo de una edición

```mermaid
flowchart LR
  API[WDI V2] -->|HTTPS| B[Bronze JSON y manifiesto]
  B --> V{Huella y contrato}
  V -->|Aceptado| S[Silver Parquet tipado]
  S --> D[DuckDB y esquema estrella]
  D --> M[Vistas y marts]
  M --> P[Parquet y JSON]
  P --> T{Conciliación}
  T -->|Correcta| A[Activar edición]
  V -->|Error| R[Rechazo y bitácora]
  T -->|Error| R
  A --> W[Astro y pruebas]
  W -->|Autorización| G[GitHub Pages]
  G --> C[Panel y explorador]
  G --> Q[DuckDB-Wasm en Worker]
```

`pipelines/__main__.py` gobierna las fases. La configuración es JSON para usar el lector estándar sin otras dependencias. `snapshots/wdi` guarda el Bronze reproducible en Git. Una descarga nueva escribe en `data/bronze/<id>`. Los archivos del proceso se agrupan en `data/releases/<id>` con Silver, gold.duckdb y public. Conservar una carpeta por ejecución evita mezclar generaciones. Esta estructura sustituye carpetas Silver y Gold globales.

La red admite tres intentos en errores transitorios y pausas de uno y dos segundos. Los tiempos de espera son 10 s para conectar y 30 s para operaciones de E/S. No se aceptan redirecciones. El SHA-256 se calcula sobre el cuerpo JSON recibido sin transformar. Se verifica la combinación de URL y hash antes de normalizar. El manifiesto distingue observaciones de metadatos. La hora se expresa en UTC.

Silver exige ISO3 coherente con ISO2, año del intervalo, definición aprobada, tipo numérico finito o nulo y rangos configurados. No recorta porcentajes brutos. Una fila exactamente repetida se retira y se cuenta. Un conflicto o celda inexistente detiene la edición. Un nulo explícito sigue siendo una celda válida. Las observaciones comparten la revisión de WDI. Los errores se registran en `data/runs.jsonl` y `rejected.json` de la edición fallida. Los rechazos son por lote. El indicador de rechazados del sitio corresponde al lote publicado.

Las [revisiones históricas](https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed) afectan también años anteriores. Para este tamaño se relee el intervalo entero. La firma de los originales detecta cambios entre ejecuciones. La idempotencia se refiere a hechos y salidas analíticas para la misma captura. El identificador y hora de cada ejecución son distintos. No se borra una edición previa. El operador puede revisar y archivar las anteriores fuera del sitio. El corte fijo debe ampliarse con decisión explícita cada año.

## Entidades y relaciones

```mermaid
erDiagram
 dim_tiempo ||--o{ fact_observaciones : anio
 dim_geografia ||--o{ fact_observaciones : iso3
 dim_indicador ||--o{ fact_observaciones : indicador
 dim_fuente ||--o{ fact_observaciones : fuente
 dim_unidad ||--o{ fact_observaciones : unidad
 dim_metodologia ||--o{ fact_observaciones : metodo
 dim_frecuencia ||--o{ fact_observaciones : frecuencia
 fact_observaciones {
   string id PK
   int anio FK
   string iso3 FK
   string indicador FK
   string unidad FK
   string fuente FK
   string metodo FK
   string frecuencia FK
   double valor
   string calidad
   string estado_origen
   date revision
   timestamp extraccion
   string sha256
 }
 dim_tiempo {
   int anio PK
   int decada
 }
 dim_geografia {
   string iso3 PK
   string pais
 }
 dim_indicador {
   string indicador PK
   string nombre
   string categoria
   string oficial
   string ficha
 }
 dim_fuente {
   string fuente PK
   string institucion
   string conjunto
   string licencia
 }
 dim_unidad {
   string unidad PK
 }
 dim_metodologia {
   string metodo PK
   string definicion
   string productores
   string limitacion
   string api
 }
 dim_frecuencia {
   string frecuencia PK
   string descripcion
 }
```

Una fila de hechos representa una serie, un país y un año de la edición activa. La combinación es única y la clave textual se forma con esos tres componentes. Los cuatro dominios comparten periodicidad, geografía y tratamiento de ausencia. Una tabla común permite reutilizar todas las dimensiones y conserva unidad y metodología por fila. Las claves naturales son estables en cada captura. La metodología usa el código de serie en esa edición. La revisión histórica se conserva entre ediciones completas. No hay atributos variables que requieran SCD tipo 2 dentro de una edición. Si en el futuro se combinan revisiones, habrá que incluir la versión en el grano y asignar claves de vigencia.

## Diccionario operativo

La [definición SQL](../warehouse/star.sql) contiene los tipos exactos y las restricciones. El catálogo público expone el esquema real mediante DESCRIBE, junto con conteos, bytes y huellas. El Parquet publicado reproduce columnas y tipos, mientras que las restricciones se aplican en DuckDB durante la carga.

| Objeto | Interpretación |
|---|---|
| dim_tiempo | Año de referencia y primer año de su década. La década de 2020 es parcial. |
| dim_geografia | País ISO3 y nombre en español. Cobertura nacional. |
| dim_indicador | Código WDI, etiqueta traducida, categoría, título original y ficha pública. |
| dim_fuente | Identificador del conjunto, institución distribuidora, nombre y licencia. |
| dim_unidad | Etiqueta completa. Solo se escalan cifras al presentar. |
| dim_metodologia | Definición y productores originales, cautela en español y endpoint de metadatos. |
| dim_frecuencia | Código A para periodicidad anual. Difiere de la cadencia de revisión del proveedor. |
| fact_observaciones | valor DOUBLE admite NULL. calidad marca validado o ausente. estado_origen preserva obs_status. revision identifica la actualización del conjunto. extraccion y sha256 localizan el original. |
| v_detalle | Vista interna con las siete uniones. Su conteo se contrasta con hechos. |
| mart_series | Anterior inmediato por país y serie. Un año ausente produce anterior nulo en el siguiente. |
| mart_ultimo | Fila con mayor año con valor por país e indicador. |
| mart_cobertura | Conteo con valor y total de periodos por década, país y serie. |

Cada tabla y mart se exporta a Parquet con Zstandard. Se compara con su tabla de Arrow y se coteja cada valor, incluidos los nulos, contra el original y la matriz JSON. Cada matriz está indexada por ISO3 y desplazamiento respecto al año de inicio. Solo al final se reemplaza `data/current.json` de forma atómica. La configuración de Astro verifica las huellas al copiar datos. La compilación y las pruebas son una segunda barrera antes del despliegue.

## Cálculo y operaciones OLAP

Los conteos de celdas disjuntas son aditivos. Las existencias de población son semiaditivas a través de territorios disjuntos en un mismo corte. El PIB nominal requiere periodos y moneda compatibles. La plataforma no lo totaliza entre países ni años. Los porcentajes, índices, valores per cápita y esperanza de vida son no aditivos. La cobertura se recalcula con su numerador y denominador.

| Operación | Acción reproducible |
|---|---|
| Slice | Seleccionar Población total en el explorador. |
| Dice | Limitar a México y Brasil, de 2018 a 2025, con filtros de unidad, categoría y fuente. |
| Pivot | Elegir Matriz por país para obtener una columna por economía. |
| Roll-up | Elegir Cobertura por década. Se cuentan valores disponibles entre las celdas filtradas. |
| Drill-down | Pulsar 2020 en el resumen para obtener sus años dentro del filtro. |
| Drill-through | Abrir una celda o un nombre de serie para revisar valor, fecha, hash y metodología. |

La variación relativa es cien veces la diferencia entre valor final e inicial, dividida por el valor absoluto inicial. Se omite si falta alguno o si el denominador es cero. Los porcentajes usan puntos porcentuales por diferencia. El percentil de probabilidad p interpola entre los dos vecinos de p × (n − 1) en el vector ordenado sin nulos, comenzando en cero. No se imputan huecos. El panel compara países en un mismo año, que puede ser anterior al final solicitado si toda la muestra carece de dato.

## Mantenimiento

Véanse [instalación y publicación](../README.md), [pruebas](../tests/test_pipeline.py), [control de archivos](../scripts/verify_site.py) y [acciones](../.github/workflows). Para revisar una captura descargada sin contactar de nuevo al proveedor, ejecutar `uv run --locked python -m pipelines --from-bronze data/bronze/ID` sustituyendo ID por el de la ejecución. Este comando activa esa edición tras validarla. No ejecutar dos escritores a la vez sobre una misma carpeta.

El sitio se genera como archivos estáticos. El motor MVP de un hilo evita depender de memoria compartida o aislamiento entre orígenes. La caché de la interfaz conserva las matrices solicitadas durante la vista. El laboratorio inicia la descarga de Wasm y Parquet al ejecutar la primera consulta. Si crece el volumen será necesario revisar el umbral de particionado antes de cambiar los límites.
