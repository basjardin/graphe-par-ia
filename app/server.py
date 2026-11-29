"""Lecteur de code : serveur local.

Usage : python app/server.py <dossier du projet> [port]
Le projet doit contenir .docia/docia.json et .docia/levels/*.json.
"""
import http.server
import json
import mimetypes
import os
import socketserver
import sys
import urllib.parse

APP = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.realpath(sys.argv[1] if len(sys.argv) > 1 else os.getcwd())
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 5173
DOCIA = os.path.join(PROJECT, ".docia")
ALWAYS_IGNORED = {".git", ".docia", "node_modules", "__pycache__"}

# Windows peut donner un mauvais type aux .js : les modules ES refusent alors de charger.
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")


def inside_project(full):
    return full == PROJECT or full.startswith(PROJECT + os.sep)


def read_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def config():
    return read_json(os.path.join(DOCIA, "docia.json"), {})


def load_levels():
    folder = os.path.join(DOCIA, "levels")
    levels, errors = {}, []
    if os.path.isdir(folder):
        for name in sorted(os.listdir(folder)):
            if not name.endswith(".json"):
                continue
            try:
                levels[name[:-5]] = read_json(os.path.join(folder, name))
            except json.JSONDecodeError as e:
                errors.append(f"{name} : JSON invalide ({e})")
    return levels, errors


def count_lines(full):
    try:
        with open(full, "rb") as f:
            data = f.read(2_000_000)
    except OSError:
        return 0
    if b"\0" in data[:8000]:
        return 0  # binaire (image...)
    return data.count(b"\n") + (1 if data and not data.endswith(b"\n") else 0)


def list_files():
    """Tous les fichiers du projet (chemins relatifs, avec /), sauf ceux ignorés."""
    ignore = [p.rstrip("/") for p in config().get("ignore", [])]
    out = []
    for dirpath, dirnames, filenames in os.walk(PROJECT):
        rel_dir = os.path.relpath(dirpath, PROJECT).replace(os.sep, "/")
        rel_dir = "" if rel_dir == "." else rel_dir + "/"
        dirnames[:] = sorted(
            d for d in dirnames
            if d not in ALWAYS_IGNORED and (rel_dir + d) not in ignore
        )
        for name in sorted(filenames):
            rel = rel_dir + name
            if rel in ignore:
                continue
            out.append({"p": rel, "n": count_lines(os.path.join(dirpath, name))})
    return out


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, status, body, content_type):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def reply_json(self, data, status=200):
        self.reply(status, json.dumps(data, ensure_ascii=False), "application/json; charset=utf-8")

    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path

        if path == "/api/project":
            levels, errors = load_levels()
            return self.reply_json({
                "config": config(),
                "dir": PROJECT.replace(os.sep, "/") + "/",
                "levels": levels,
                "errors": errors,
                "files": list_files(),
            })

        if path.startswith("/code/") or path.startswith("/list/"):
            rel = urllib.parse.unquote(path.split("/", 2)[2])
            full = os.path.realpath(os.path.join(PROJECT, rel))
            if not inside_project(full) or not os.path.exists(full):
                return self.reply(404, "not found", "text/plain")
            if path.startswith("/list/"):
                if not os.path.isdir(full):
                    return self.reply(400, "not a folder", "text/plain")
                entries = sorted(os.scandir(full), key=lambda e: (not e.is_dir(), e.name.lower()))
                return self.reply_json([{"name": e.name, "dir": e.is_dir()} for e in entries])
            if os.path.isdir(full):
                return self.reply(400, "is a folder", "text/plain")
            ctype = mimetypes.guess_type(full)[0] or "text/plain"
            if ctype.startswith("text/") or ctype in ("application/json", "application/xml"):
                ctype += "; charset=utf-8"
            with open(full, "rb") as f:
                return self.reply(200, f.read(), ctype)

        return super().do_GET()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    if not os.path.isdir(DOCIA):
        print(f"Pas de dossier .docia dans {PROJECT}")
        sys.exit(1)
    print(f"Lecteur de code : http://localhost:{PORT}  projet : {PROJECT}")
    Server(("127.0.0.1", PORT), Handler).serve_forever()
