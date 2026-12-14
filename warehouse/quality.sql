SELECT count(*) AS records, count(valor) AS present,
 count(*) - count(valor) AS missing,
 count(*) - count(DISTINCT (iso3,indicador,anio)) AS repeated,
 count(*) - (SELECT count(*) FROM v_detalle) AS orphans,
 count(DISTINCT iso3) AS countries, count(DISTINCT indicador) AS indicators,
 count(DISTINCT fuente) AS sources,
 min(anio) FILTER (WHERE valor IS NOT NULL) AS first_year,
 max(anio) FILTER (WHERE valor IS NOT NULL) AS last_year
FROM fact_observaciones;
