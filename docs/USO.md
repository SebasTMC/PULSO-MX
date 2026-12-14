# Manual de usuario y consultas

## Leer el panel

En la barra lateral, Panel general muestra el conjunto de indicadores destacados. Los cuatro módulos reducen la selección a su dominio. Cambia el país desde la bandera y selecciona el intervalo con el calendario. Pulsa Aplicar. Cambiar el periodo modifica tarjetas, gráficas y distribución. La fecha de cada tarjeta identifica el último dato disponible dentro del intervalo. El color indica dirección del cambio, sin juzgar si un aumento es deseable.

Haz clic en una tarjeta o usa el selector de Evolución histórica. Alterna línea y barras. La escala vertical de la línea se ajusta a la serie. Las barras parten de cero y la comparación usa una escala común. El nombre de la unidad aclara si se muestran billones de dólares (10¹²) o millones de personas (10⁶). La descarga conserva las unidades originales. La distribución describe los años con dato para el país elegido.

Comparación internacional usa el último año del intervalo que tenga algún dato en el grupo. S/D conserva las ausencias de los demás países. El grupo latinoamericano incluye únicamente las cinco economías de esa región en el catálogo. Para otros países se usa Todos. Abre Comparar para ver la matriz o Ver datos para consultar las observaciones del país.

## Pasar de una pregunta a los registros

Para saber cuántos años de la serie de Gini tienen información mexicana, abre Explorador de datos, selecciona Sociedad e Índice de Gini. Usa Todos / ninguno y marca México. Elige Cobertura por década. Compara Con valor con Celdas filtradas. Pulsa la década para consultar los años. Abre el nombre de la serie para revisar el valor sin redondear, las fechas y el hash. La ficha de origen incluye la metodología y el productor.

La búsqueda ignora mayúsculas y acentos. El encabezado de cada columna ordena los resultados. CSV y JSON contienen todas las filas filtradas, incluso si la vista se pagina de 15 en 15. Una celda nula del CSV se deja vacía. El JSON conserva null. En la matriz, una ausencia también puede deberse a los filtros. Para ver todas las celdas originales usa Registros y quita Disponibilidad y el texto de búsqueda. Si dos filtros se contradicen, usa Restablecer.

Ctrl + K abre el buscador de secciones y series. Tab recorre controles. Enter activa enlaces y botones y Escape cierra diálogos o el menú móvil. El botón de luna o sol cambia el tema y lo guarda localmente cuando el navegador lo permite.

## Laboratorio SQL

El editor opera sobre las once tablas materializadas del catálogo. Ctrl + Enter ejecuta la consulta. El tiempo informado cubre ejecución y transferencia al cliente una vez preparado el motor. Cancelar termina el proceso local. La siguiente ejecución parte de una conexión nueva. Los resultados usan hasta 500 filas y una descarga comprende la vista limitada. El laboratorio requiere un contexto seguro HTTPS o localhost. El explorador funciona sin WebAssembly.

### Comparación nominal de México

```sql
SELECT anio, iso3, round(valor / 1e12, 3) AS billones_usd
FROM fact_observaciones
WHERE indicador = 'NY.GDP.MKTP.CD' AND iso3 = 'MEX'
ORDER BY anio DESC
```

La diferencia en USD corrientes incorpora precios y tipo de cambio. Para responder cuánto creció el volumen producido se necesitaría otra serie.

### Conteo de celdas disponibles por país

```sql
SELECT g.pais, count(f.valor) AS disponibles
FROM fact_observaciones f
JOIN dim_geografia g ON g.iso3 = f.iso3
GROUP BY g.pais
HAVING count(f.valor) > 0
ORDER BY disponibles DESC, g.pais
```

COUNT(valor) excluye ausencias. COUNT(*) incluye todas las combinaciones. El conteo por país mide disponibilidad de la selección de series.

### Año previo de población

```sql
SELECT anio, valor, lag(valor) OVER (ORDER BY anio) AS anterior
FROM fact_observaciones
WHERE iso3 = 'MEX' AND indicador = 'SP.POP.TOTL'
ORDER BY anio
```

### Último dato disponible por país

```sql
SELECT iso3, anio, valor, anterior
FROM mart_ultimo
WHERE indicador = 'IT.NET.USER.ZS'
ORDER BY anio DESC, valor DESC
```

Comprueba el año antes de comparar economías. Para una comparación simultánea fija un año en la tabla de hechos. La presencia de estimaciones y diferencias de encuesta se documenta en Fuentes.

### Diagnóstico

Si la tabla aparece vacía revisa fechas, selección de países, unidad e indicador. Si hay un error SQL, consulta los nombres de columna con el desplegable de cada tabla. El editor admite un SELECT, literales con comillas simples y funciones permitidas. Si el motor no puede iniciarse, vuelve a cargar el sitio por HTTP local o HTTPS y prueba el explorador. No abras index.html directamente como archivo local.
