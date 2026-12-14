"""Servidor de pruebas estáticas que exige el prefijo de Pages."""

import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import ClassVar

prefix = os.getenv("BASE_PATH", "/")


class Server(ThreadingHTTPServer):
    request_queue_size = 128


class Handler(SimpleHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        if code != 200:
            super().log_request(code, size)

    def handle(self):
        try:
            super().handle()
        except (ConnectionError, BrokenPipeError):
            # El navegador cancela solicitudes en curso al cambiar de ruta.
            pass

    extensions_map: ClassVar = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
    }

    def send_head(self):
        if not self.path.startswith(prefix):
            return self.send_error(404)
        self.path = "/" + self.path[len(prefix) :]
        return super().send_head()


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parents[1] / "web/dist")
    Server(("127.0.0.1", int(os.getenv("PORT", "4173"))), Handler).serve_forever()
