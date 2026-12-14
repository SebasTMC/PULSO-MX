import math
from datetime import date, datetime

import pyarrow as pa
import pyarrow.parquet as pq

from .common import ROOT, SERIES, SOURCE, check, read

FIELDS = {
    "indicator",
    "country",
    "countryiso3code",
    "date",
    "value",
    "unit",
    "obs_status",
    "decimal",
}
SCHEMA = pa.schema(
    [
        ("indicador", pa.string()),
        ("iso3", pa.string()),
        ("anio", pa.int16()),
        ("valor", pa.float64()),
        ("revision", pa.date32()),
        ("extraccion", pa.timestamp("ms", tz="UTC")),
        ("estado_origen", pa.string()),
        ("sha256", pa.string()),
    ]
)


def normalize(row, key, meta):
    cfg = SERIES[key]
    check(
        set(row) == FIELDS and row["indicator"] == {"id": key, "value": cfg["official"]},
        f"Esquema o indicador inesperado {key}",
    )
    check(
        row["unit"] == meta["unit"] == ""
        and isinstance(row["obs_status"], str)
        and type(row["decimal"]) is int,
        "Unidad o estado inesperado",
    )
    iso = row["countryiso3code"]
    year = row["date"]
    check(
        iso in SOURCE["countries"] and row["country"]["id"] == SOURCE["iso2"][iso],
        "País no admitido",
    )
    check(
        isinstance(year, str) and len(year) == 4 and SOURCE["start"] <= int(year) <= SOURCE["end"],
        "Periodo inválido",
    )
    value = row["value"]
    if value is not None:
        check(type(value) in (float, int) and math.isfinite(value), "Valor no numérico o infinito")
        check(
            ("min" not in cfg or value >= cfg["min"]) and ("max" not in cfg or value <= cfg["max"]),
            f"Fuera del dominio {key} {value}",
        )
    return {
        "indicador": key,
        "iso3": iso,
        "anio": int(year),
        "valor": value,
        "estado_origen": row["obs_status"],
    }


def transform(folder, manifest, out):
    rows = {}
    stats = {"received": 0, "duplicates": 0, "rejected": 0}
    info = {}
    revisions = set()
    for key, cfg in SERIES.items():
        file = key + ".json"
        source = manifest[file]
        head, batch = read(folder / file)
        mh, metadata = read(folder / (key + ".meta.json"))
        check(mh["total"] == len(metadata) == 1, "Metadatos incompletos")
        meta = metadata[0]
        approved = ROOT / "snapshots/wdi" / (key + ".meta.json")
        if approved.exists():
            reference = read(approved)[1][0]
            check(
                all(reference[k] == meta[k] for k in ("sourceNote", "sourceOrganization", "unit")),
                f"Cambio de metodología o productor en {key}. Revisar ficha y permisos.",
            )
        check(
            meta["source"] == {"id": "2", "value": SOURCE["name"]}
            and meta["id"] == key
            and meta["name"] == cfg["official"]
            and meta["sourceOrganization"]
            and meta["sourceNote"],
            f"Cambió la definición {key}",
        )
        check(
            head["sourceid"] == "2"
            and head["page"] == head["pages"] == 1
            and head["total"] == len(batch),
            f"Página incompleta {key}",
        )
        revision = date.fromisoformat(head["lastupdated"])
        extracted = datetime.fromisoformat(source["extracted"])
        check(revision <= extracted.date(), "Revisión futura")
        revisions.add(revision)
        info[key] = dict(
            **cfg,
            method=meta["sourceNote"],
            authors=meta["sourceOrganization"],
            origin=f"https://data.worldbank.org/indicator/{key}",
            revision=revision.isoformat(),
            **source,
            metadata=manifest[key + ".meta.json"],
        )
        stats["received"] += len(batch)
        for position, entry in enumerate(batch):
            try:
                row = normalize(entry, key, meta)
            except (ValueError, KeyError, TypeError) as exc:
                raise ValueError(f"{file}, posición {position}: {exc}") from exc
            identity = (key, row["iso3"], row["anio"])
            row.update(revision=revision, extraccion=extracted, sha256=source["sha256"])
            if identity in rows:
                check(rows[identity] == row, f"Duplicado contradictorio {identity}")
                stats["duplicates"] += 1
            rows[identity] = row
    check(len(revisions) == 1, "Mezcla de revisiones WDI")
    check(
        len(rows) == len(SERIES) * len(SOURCE["countries"]) * (SOURCE["end"] - SOURCE["start"] + 1),
        "Faltan celdas del cubo",
    )
    table = pa.Table.from_pylist(list(rows.values()), schema=SCHEMA)
    pq.write_table(table, out, compression="zstd")
    return stats, info
