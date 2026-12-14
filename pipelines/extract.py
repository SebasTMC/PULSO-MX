"""Dos respuestas por serie. El manifiesto vincula bytes, tiempo y endpoint."""

import json
import re
import time
from datetime import datetime

import httpx

from .common import SERIES, SOURCE, check, digest, log, now, read, write


def endpoints():
    countries = ";".join(SOURCE["countries"])
    check(re.fullmatch(r"[A-Z]{3}(;[A-Z]{3})*", countries), "ISO3 inválido")
    for key in SERIES:
        check(re.fullmatch(r"[A-Z0-9.]+", key), "Código inválido")
        root = "https://api.worldbank.org/v2/"
        suffix = f"indicator/{key}?source=2&format=json"
        yield (
            key + ".json",
            f"{root}country/{countries}/{suffix}&date={SOURCE['start']}:{SOURCE['end']}&per_page=500",
        )
        yield key + ".meta.json", root + suffix


def request(client, url):
    for attempt in range(3):
        try:
            with client.stream("GET", url) as response:
                response.raise_for_status()
                check(
                    response.headers.get("content-type", "").lower().startswith("application/json"),
                    "Formato inesperado",
                )
                data = bytearray()
                for chunk in response.iter_bytes(16384):
                    data.extend(chunk)
                    check(len(data) <= 2_000_000, "Respuesta excesiva")
                parsed = json.loads(data)
                check(isinstance(parsed, list) and len(parsed) == 2, "Respuesta inválida de WDI")
                return bytes(data)
        except (httpx.TransportError, httpx.HTTPStatusError, json.JSONDecodeError) as e:
            if attempt == 2 or (
                isinstance(e, httpx.HTTPStatusError)
                and e.response.status_code not in (408, 429, 500, 502, 503, 504)
            ):
                raise
            log("retry", url=url, attempt=attempt + 1, error=type(e).__name__)
            time.sleep(2**attempt)


def fetch(folder):
    folder.mkdir(parents=True, exist_ok=False)
    manifest = {}
    with httpx.Client(
        timeout=httpx.Timeout(30, connect=10),
        follow_redirects=False,
        headers={"Accept": "application/json", "Accept-Encoding": "identity"},
    ) as client:
        for file, url in endpoints():
            data = request(client, url)
            (folder / file).write_bytes(data)
            manifest[file] = {"url": url, "sha256": digest(data), "extracted": now()}
            log("download", file=file, bytes=len(data), **manifest[file])
            time.sleep(0.3)
    write(folder / "manifest.json", manifest)


def verify(folder):
    manifest = read(folder / "manifest.json")
    check(manifest.keys() == dict(endpoints()).keys(), "Lote incompleto")
    for name, url in endpoints():
        item = manifest[name]
        check(set(item) == {"sha256", "url", "extracted"}, "Campos de manifiesto no admitidos")
        check(
            item["url"] == url and digest((folder / name).read_bytes()) == item["sha256"],
            f"Hash u origen incorrecto {name}",
        )
        check(datetime.fromisoformat(item["extracted"]).tzinfo, "Fecha sin huso")
    return manifest
