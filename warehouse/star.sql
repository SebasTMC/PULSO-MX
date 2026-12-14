CREATE TABLE dim_tiempo(anio SMALLINT PRIMARY KEY, decada SMALLINT NOT NULL);
CREATE TABLE dim_geografia(iso3 VARCHAR PRIMARY KEY, pais VARCHAR UNIQUE NOT NULL);
CREATE TABLE dim_indicador(indicador VARCHAR PRIMARY KEY, nombre VARCHAR NOT NULL, categoria VARCHAR NOT NULL, oficial VARCHAR NOT NULL, ficha VARCHAR NOT NULL);
CREATE TABLE dim_unidad(unidad VARCHAR PRIMARY KEY);
CREATE TABLE dim_fuente(fuente VARCHAR PRIMARY KEY, institucion VARCHAR NOT NULL, conjunto VARCHAR NOT NULL, licencia VARCHAR NOT NULL);
CREATE TABLE dim_metodologia(metodo VARCHAR PRIMARY KEY, definicion VARCHAR NOT NULL, productores VARCHAR NOT NULL, limitacion VARCHAR NOT NULL, api VARCHAR NOT NULL);
CREATE TABLE dim_frecuencia(frecuencia VARCHAR PRIMARY KEY, descripcion VARCHAR NOT NULL);
CREATE TABLE fact_observaciones(
    id VARCHAR PRIMARY KEY,
    anio SMALLINT NOT NULL REFERENCES dim_tiempo,
    iso3 VARCHAR NOT NULL REFERENCES dim_geografia,
    indicador VARCHAR NOT NULL REFERENCES dim_indicador,
    unidad VARCHAR NOT NULL REFERENCES dim_unidad,
    fuente VARCHAR NOT NULL REFERENCES dim_fuente,
    metodo VARCHAR NOT NULL REFERENCES dim_metodologia,
    frecuencia VARCHAR NOT NULL REFERENCES dim_frecuencia,
    valor DOUBLE CHECK(isfinite(valor)),
    calidad VARCHAR NOT NULL CHECK(calidad=CASE WHEN valor IS NULL THEN 'ausente' ELSE 'validado' END),
    estado_origen VARCHAR NOT NULL,
    revision DATE NOT NULL,
    extraccion TIMESTAMPTZ NOT NULL,
    sha256 VARCHAR NOT NULL CHECK(length(sha256)=64),
    UNIQUE (anio,iso3,indicador)
);
