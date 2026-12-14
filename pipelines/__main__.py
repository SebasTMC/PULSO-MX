import argparse
import shutil
import time
from pathlib import Path
from uuid import uuid4

from .common import DATA, ROOT, digest, log, now, read, write
from .extract import fetch, verify
from .load import build
from .transform import transform

SNAPSHOT = ROOT / "snapshots/wdi"


def run(folder=None, refresh=False, freeze=False, root=DATA):
    started = time.monotonic()
    task = uuid4().hex
    stage = root / "releases" / task
    stage.mkdir(parents=True)
    log("start", task=task, online=refresh)
    try:
        folder = folder or SNAPSHOT
        if refresh:
            folder = root / "bronze" / task
            fetch(folder)
        manifest = verify(folder)
        stats, info = transform(folder, manifest, stage / "silver.parquet")
        build(stage, folder, stats, info)
        signature = digest("".join(v["sha256"] for v in manifest.values()).encode())
        pointer = root / "current.json"
        previous = read(pointer) if pointer.exists() else {}
        changed = signature != previous.get("signature")
        if freeze:
            shutil.copytree(folder, SNAPSHOT)
        files = {p.name: digest(p.read_bytes()) for p in sorted((stage / "public").iterdir())}
        temp = root / (task + ".tmp")
        write(temp, {"task": task, "signature": signature, "completed": now(), "files": files})
        temp.replace(pointer)
        log(
            "success",
            task=task,
            seconds=round(time.monotonic() - started, 3),
            changed=changed,
            **stats,
        )
        return stage
    except Exception as exc:
        report = {"task": task, "reason": str(exc), "error": type(exc).__name__}
        write(stage / "rejected.json", report)
        log("rejected", **report)
        raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--refresh", action="store_true", help="Descargar una edición nueva")
    mode.add_argument("--from-bronze", type=Path, help="Reconstruir una captura local")
    parser.add_argument(
        "--freeze",
        action="store_true",
        help="Crear el primer corte versionado en una ruta inexistente",
    )
    args = parser.parse_args()
    run(args.from_bronze, args.refresh, args.freeze)
