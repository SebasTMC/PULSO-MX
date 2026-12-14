import duckdb

from .common import ROOT, SOURCE, check
from .export import export


def sql(name):
    return (ROOT / "warehouse" / f"{name}.sql").read_text(encoding="utf8")


def build(stage, folder, stats, info):
    with duckdb.connect(str(stage / "gold.duckdb")) as db:
        db.execute("SET timezone='UTC'")
        db.execute(sql("star"))
        db.read_parquet(str(stage / "silver.parquet")).create_view("silver")
        db.executemany("INSERT INTO dim_geografia VALUES (?,?)", list(SOURCE["countries"].items()))
        db.execute(
            "INSERT INTO dim_fuente VALUES (?,?,?,?)",
            [SOURCE[k] for k in ("id", "institution", "name", "license")],
        )
        db.execute("CREATE TEMP TABLE unidades(indicador VARCHAR PRIMARY KEY,unidad VARCHAR)")
        for key, m in info.items():
            db.execute(
                "INSERT INTO dim_indicador VALUES (?,?,?,?,?)",
                [key, m["name"], m["domain"], m["official"], m["origin"]],
            )
            db.execute(
                "INSERT INTO dim_metodologia VALUES (?,?,?,?,?)",
                [key, m["method"], m["authors"], m["warning"], m["metadata"]["url"]],
            )
            db.execute("INSERT INTO unidades VALUES (?,?)", [key, m["unit"]])
        db.execute("INSERT INTO dim_unidad SELECT DISTINCT unidad FROM unidades")
        db.execute(sql("load"))
        db.execute("DROP VIEW silver")
        query = db.execute(sql("quality"))
        stats.update(dict(zip([x[0] for x in query.description], query.fetchone(), strict=True)))
        check(
            stats["records"] == stats["received"] - stats["duplicates"]
            and stats["repeated"] == stats["orphans"] == 0,
            "Granularidad o claves",
        )
        check(
            db.execute("select count(*) from mart_ultimo where iso3='MEX'").fetchone()[0]
            == len(info),
            "Serie mexicana vacía",
        )
        export(db, stage / "public", folder, stats, info)
