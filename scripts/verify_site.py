"""Control estático de enlaces, publicación mínima y presupuestos."""

import hashlib
import json
import os
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "web/dist"


def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        if tag not in ("script", "link", "a", "img"):
            return
        d = dict(attrs)
        url = d.get("src", d.get("href", ""))
        path = urlsplit(url)
        if path.scheme:
            require(path.scheme == "https" and tag == "a", url)
            return
        if not path.path:
            return
        base = os.getenv("BASE_PATH", "/")
        require(path.path.startswith(base), url)
        p = DIST / path.path[len(base) :]
        if path.path.endswith("/"):
            p = p / "index.html"
        require(p.is_file() and p.resolve().is_relative_to(DIST), url)


def verify():
    pages = list(DIST.rglob("*.html"))
    require(len(pages) == 12, "Rutas incompletas")
    for page in pages:
        Links().feed(page.read_text(encoding="utf8"))
    files = [p for p in DIST.rglob("*") if p.is_file()]
    size = sum(p.stat().st_size for p in files)
    require(size < 55_000_000, "Presupuesto del sitio")
    require(
        not any(p.suffix in {".duckdb", ".py", ".env", ".map"} or p.is_symlink() for p in files),
        "Archivo privado o enlace",
    )
    for path in [
        "engine/duckdb-mvp.wasm",
        "engine/duckdb-browser-mvp.worker.js",
        "engine/v1.4.3/wasm_mvp/parquet.duckdb_extension.wasm",
    ]:
        require((DIST / path).is_file(), path)
    expected = json.loads((ROOT / "data/current.json").read_text(encoding="utf8"))["files"]
    require(
        {p.name for p in (DIST / "data").iterdir()} == set(expected) | {"build.json"},
        "Datos inesperados",
    )
    for file, h in expected.items():
        require(hashlib.sha256((DIST / "data" / file).read_bytes()).hexdigest() == h, file)
    parquet = sum(p.stat().st_size for p in DIST.rglob("*.parquet"))
    require(parquet < 5_000_000, "Presupuesto de Parquet")
    print(
        json.dumps(
            {"files": len(files), "pages": len(pages), "site_bytes": size, "parquet_bytes": parquet}
        )
    )


if __name__ == "__main__":
    verify()
