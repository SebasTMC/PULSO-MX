INSERT INTO dim_tiempo SELECT DISTINCT anio, anio - anio % 10 FROM silver;
INSERT INTO dim_frecuencia VALUES ('A','Anual');
INSERT INTO fact_observaciones
SELECT concat_ws('/',s.indicador,iso3,anio), anio,iso3,s.indicador,u.unidad,'WDI',s.indicador,'A',valor,
       CASE WHEN valor IS NULL THEN 'ausente' ELSE 'validado' END,
       estado_origen,revision,extraccion,sha256
FROM silver s JOIN unidades u USING(indicador)
ORDER BY indicador, iso3, anio;

CREATE VIEW v_detalle AS
SELECT f.*,pais,nombre,categoria,decada,descripcion AS periodicidad,institucion,limitacion
FROM fact_observaciones f JOIN dim_tiempo USING(anio)
 JOIN dim_geografia USING(iso3) JOIN dim_indicador USING(indicador)
 JOIN dim_unidad USING(unidad) JOIN dim_fuente USING(fuente)
 JOIN dim_metodologia USING(metodo) JOIN dim_frecuencia USING(frecuencia);

CREATE VIEW mart_series AS
SELECT iso3, indicador, anio, valor, lag(valor) OVER (PARTITION BY iso3, indicador ORDER BY anio) AS anterior
FROM fact_observaciones;

CREATE VIEW mart_ultimo AS
SELECT * FROM mart_series WHERE valor IS NOT NULL
QUALIFY row_number() OVER (PARTITION BY iso3,indicador ORDER BY anio DESC)=1;

CREATE VIEW mart_cobertura AS
SELECT indicador,iso3,decada,count(valor) AS disponibles,count(*) AS periodos
FROM v_detalle GROUP BY ALL;
