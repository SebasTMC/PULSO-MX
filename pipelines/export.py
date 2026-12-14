"""Construir el paquete únicamente si coincide con el origen y con el modelo."""

import pyarrow.parquet as pq

from .common import SOURCE, check, digest, read, write

GRAINS = {
    "dim_tiempo": "Un año natural",
    "dim_geografia": "Un país ISO 3166-1 alfa-3",
    "dim_indicador": "Una serie WDI",
    "dim_fuente": "Un conjunto publicado",
    "dim_unidad": "Una unidad de medida",
    "dim_metodologia": "Una definición por serie en esta edición",
    "dim_frecuencia": "Una frecuencia de observación",
    "fact_observaciones": "Una celda por serie, país y año, incluso si falta el valor",
    "mart_series": "Una celda con el año anterior inmediato",
    "mart_ultimo": "Último valor disponible por serie y país",
    "mart_cobertura": "Cobertura por serie, país y década dentro del corte",
}


def reconcile(folder, public, info):
    gold = pq.read_table(
        public / "fact_observaciones.parquet", columns=["indicador", "iso3", "anio", "valor"]
    ).to_pylist()
    values = {(r["indicador"], r["iso3"], r["anio"]): r["valor"] for r in gold}
    samples = []
    for key in info:
        cells = read(folder / (key + ".json"))[1]
        matrix = read(public / (key + ".json"))
        for c in cells:
            iso, year = c["countryiso3code"], int(c["date"])
            val = values[key, iso, year]
            check(
                c["value"] == val == matrix[iso][year - SOURCE["start"]],
                f"Diferencia {key} {iso} {year}",
            )
        year = max(
            int(c["date"])
            for c in cells
            if c["countryiso3code"] == "MEX" and c["value"] is not None
        )
        original = next(
            c["value"] for c in cells if c["countryiso3code"] == "MEX" and c["date"] == str(year)
        )
        samples.append(
            {
                "key": key,
                "iso": "MEX",
                "year": year,
                "original": original,
                "parquet": values[key, "MEX", year],
            }
        )
    return samples


def export(db, public, folder, stats, info):
    public.mkdir()
    tables = {}
    for name, grain in GRAINS.items():
        path = public / (name + ".parquet")
        ordered = db.sql(f"SELECT * FROM {name} ORDER BY ALL")
        ordered.write_parquet(str(path), compression="zstd")
        back = pq.read_table(path)
        check(back.equals(ordered.to_arrow_table()), f"Error al releer {name}")
        tables[name] = {
            "grain": grain,
            "rows": back.num_rows,
            "bytes": path.stat().st_size,
            "sha256": digest(path.read_bytes()),
            "columns": {r[0]: r[1] for r in db.execute(f"DESCRIBE {name}").fetchall()},
        }
    for key, m in info.items():
        matrix = dict(
            db.execute(
                "SELECT iso3,list(valor ORDER BY anio) FROM mart_series WHERE indicador=? GROUP BY iso3 ORDER BY iso3",
                [key],
            ).fetchall()
        )
        write(public / (key + ".json"), matrix)
        m["start"], m["end"], m["count"] = db.execute(
            "SELECT min(anio),max(anio),count(*) FROM mart_series WHERE indicador=? AND valor IS NOT NULL",
            [key],
        ).fetchone()
    samples = reconcile(folder, public, info)
    checks = [
        "Origen y SHA-256",
        "Esquema de respuesta y revisión común",
        "Tipos y dominios",
        "Cobertura de celdas",
        "Unicidad e integridad referencial",
        "Lectura de cada Parquet",
        "Conciliación integral de JSON, WDI y Parquet",
    ]
    write(
        public / "catalog.json",
        {
            "source": SOURCE,
            "series": info,
            "tables": tables,
            "stats": stats,
            "samples": samples,
            "checks": checks,
            "extracted": max(m["extracted"] for m in info.values()),
        },
    )
