"""Pruebas sobre la captura real. Toda mutación ocurre en una copia temporal."""

import json
import shutil
from pathlib import Path

import duckdb
import httpx
import pyarrow.parquet as pq
import pytest

from pipelines.__main__ import SNAPSHOT, run
from pipelines.common import SERIES, SOURCE, digest, read, write
from pipelines.extract import endpoints, request, verify
from pipelines.transform import SCHEMA, normalize

KEY = "NY.GDP.MKTP.CD"
FILE = KEY + ".json"


@pytest.fixture(scope="module")
def edition(tmp_path_factory):
    return run(root=tmp_path_factory.mktemp("edition"))


def test_snapshot_urls_and_hashes():
    files = verify(SNAPSHOT)
    assert len(files) == 2 * len(SERIES)
    for name, url in endpoints():
        assert httpx.URL(url).host == "api.worldbank.org"
        assert files[name]["url"] == url
        assert files[name]["sha256"] == digest((SNAPSHOT / name).read_bytes())


@pytest.mark.parametrize(
    ("field", "bad"),
    [
        ("date", "2000-01-01"),
        ("value", True),
        ("value", float("nan")),
        ("value", -100),
        ("countryiso3code", "ZZZ"),
        ("extra", "X"),
        ("unit", "USD"),
        ("decimal", "1"),
    ],
)
def test_incompatible_row(field, bad):
    row = read(SNAPSHOT / FILE)[1][0]
    row[field] = bad
    with pytest.raises(ValueError):
        normalize(row, KEY, {"unit": ""})


def test_null_is_not_zero():
    row = read(SNAPSHOT / FILE)[1][0]
    for v in (None, 0):
        row["value"] = v
        assert normalize(row, KEY, {"unit": ""})["valor"] is v


def test_retries_and_timeout(monkeypatch):
    waits = []
    monkeypatch.setattr("pipelines.extract.time.sleep", waits.append)
    with (
        httpx.Client(transport=httpx.MockTransport(lambda req: httpx.Response(503))) as client,
        pytest.raises(httpx.HTTPStatusError),
    ):
        request(client, next(endpoints())[1])
    assert waits == [1, 2]

    def timeout(req):
        raise httpx.ReadTimeout("fixture")

    with (
        httpx.Client(transport=httpx.MockTransport(timeout)) as client,
        pytest.raises(httpx.ReadTimeout),
    ):
        request(client, next(endpoints())[1])
    assert waits == [1, 2, 1, 2]


def test_reject_html_and_redirect():
    for status in (200, 302):
        with (
            httpx.Client(
                transport=httpx.MockTransport(
                    lambda req, s=status: httpx.Response(s, html="fixture")
                )
            ) as client,
            pytest.raises((ValueError, httpx.HTTPStatusError)),
        ):
            request(client, next(endpoints())[1])


def test_dimensions_types_and_grain(edition):
    assert pq.read_schema(edition / "silver.parquet").equals(SCHEMA)
    with duckdb.connect(str(edition / "gold.duckdb"), read_only=True) as db:
        n = len(SERIES) * len(SOURCE["countries"]) * (SOURCE["end"] - SOURCE["start"] + 1)
        assert db.sql("select count(*) from v_detalle").fetchone()[0] == n
        assert (
            db.sql(
                "select count(distinct (indicador,iso3,anio)) from fact_observaciones"
            ).fetchone()[0]
            == n
        )
        assert (
            db.sql(
                "select count(*) from duckdb_constraints() where constraint_type='FOREIGN KEY'"
            ).fetchone()[0]
            == 7
        )
        assert (
            db.sql(
                "select count(*) from fact_observaciones where (valor is null) != (calidad='ausente')"
            ).fetchone()[0]
            == 0
        )
        assert (
            db.sql("select sum(disponibles) from mart_cobertura").fetchone()
            == db.sql("select count(valor) from fact_observaciones").fetchone()
        )
        assert db.sql("select count(*) from mart_ultimo where valor is null").fetchone()[0] == 0


def test_foreign_key_enforced(edition, tmp_path):
    dbfile = shutil.copyfile(edition / "gold.duckdb", tmp_path / "test.duckdb")
    with duckdb.connect(str(dbfile)) as db, pytest.raises(duckdb.ConstraintException):
        db.sql("update fact_observaciones set iso3='ZZZ' where iso3='MEX'")


def test_reconcile_all_exports(edition):
    public = edition / "public"
    catalog = read(public / "catalog.json")
    table = pq.read_table(public / "fact_observaciones.parquet")
    values = {(r["indicador"], r["iso3"], r["anio"]): r["valor"] for r in table.to_pylist()}
    assert table.num_rows == len(values) == catalog["stats"]["records"]
    for key in SERIES:
        raw = read(SNAPSHOT / (key + ".json"))[1]
        matrix = read(public / (key + ".json"))
        for c in raw:
            iso = c["countryiso3code"]
            y = int(c["date"])
            assert c["value"] == values[key, iso, y] == matrix[iso][y - SOURCE["start"]]
    for name, spec in catalog["tables"].items():
        file = public / (name + ".parquet")
        assert spec["rows"] == pq.read_metadata(file).num_rows
        assert spec["sha256"] == digest(file.read_bytes())


def test_idempotence_and_rejected_release(tmp_path):
    first = run(root=tmp_path)
    second = run(root=tmp_path)
    assert read(first / "public/catalog.json") == read(second / "public/catalog.json")
    assert read(tmp_path / "current.json")["task"] == second.name
    corrupt = Path(shutil.copytree(SNAPSHOT, tmp_path / "corrupt"))
    (corrupt / FILE).write_bytes(b"[]")
    with pytest.raises(ValueError, match="Hash"):
        run(corrupt, root=tmp_path)
    assert read(tmp_path / "current.json")["task"] == second.name
    assert list(tmp_path.glob("releases/*/rejected.json"))


@pytest.mark.parametrize("case", ["duplicate", "conflict", "missing", "revision"])
def test_batch_control(tmp_path, case):
    folder = Path(shutil.copytree(SNAPSHOT, tmp_path / "source"))
    head, rows = read(folder / FILE)
    if case == "missing":
        rows.pop()
    elif case == "revision":
        head["lastupdated"] = "2001-01-01"
    else:
        rows.append(dict(rows[0]))
        if case == "conflict":
            rows[-1]["value"] += 1
    head["total"] = len(rows)
    blob = json.dumps([head, rows]).encode()
    (folder / FILE).write_bytes(blob)
    manifest = read(folder / "manifest.json")
    manifest[FILE]["sha256"] = digest(blob)
    write(folder / "manifest.json", manifest)
    if case == "duplicate":
        assert read(run(folder, root=tmp_path) / "public/catalog.json")["stats"]["duplicates"] == 1
    else:
        with pytest.raises(ValueError):
            run(folder, root=tmp_path)
        assert not (tmp_path / "current.json").exists()


def test_changed_method_requires_review(tmp_path):
    folder = Path(shutil.copytree(SNAPSHOT, tmp_path / "source"))
    name = KEY + ".meta.json"
    meta = read(folder / name)
    meta[1][0]["sourceNote"] = "fixture"
    write(folder / name, meta)
    manifest = read(folder / "manifest.json")
    manifest[name]["sha256"] = digest((folder / name).read_bytes())
    write(folder / "manifest.json", manifest)
    with pytest.raises(ValueError, match="metodología"):
        run(folder, root=tmp_path)
    assert not (tmp_path / "current.json").exists()
