import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def read(path):
    return json.loads(path.read_bytes())


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2) + "\n",
        encoding="utf8",
        newline="\n",
    )


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(blob):
    return hashlib.sha256(blob).hexdigest()


def now():
    return datetime.now(UTC).isoformat(timespec="seconds")


def log(event, **fields):
    line = json.dumps(dict(at=now(), event=event, **fields), ensure_ascii=False)
    DATA.mkdir(exist_ok=True)
    with (DATA / "runs.jsonl").open("a", encoding="utf8") as f:
        print(line, file=f)
    print(line, flush=True)


SOURCE = read(ROOT / "config/source.json")
SERIES = read(ROOT / "config/indicators.json")
