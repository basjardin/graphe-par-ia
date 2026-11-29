import http.server
import json
import mimetypes
import os
import socketserver
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.realpath(os.path.join(ROOT, "..", "wildgenes", "src"))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
HIDDEN = set()  # rien de caché : même .cache est listé


def inside_src(full):
    return full == SRC or full.startswith(SRC + os.sep)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, status, body, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        if path.startswith("/code/") or path.startswith("/list/"):
            rel = urllib.parse.unquote(path.split("/", 2)[2])
            full = os.path.realpath(os.path.join(SRC, rel))
            if not inside_src(full) or not os.path.exists(full):
                return self.reply(404, b"not found", "text/plain")
            if path.startswith("/list/"):
                if not os.path.isdir(full):
                    return self.reply(400, b"not a folder", "text/plain")
                entries = sorted(
                    (e for e in os.scandir(full) if e.name not in HIDDEN),
                    key=lambda e: (not e.is_dir(), e.name.lower()),
                )
                data = [{"name": e.name, "dir": e.is_dir()} for e in entries]
                return self.reply(200, json.dumps(data).encode("utf-8"), "application/json")
            if os.path.isdir(full):
                return self.reply(400, b"is a folder", "text/plain")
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
    print(f"maquette: http://localhost:{PORT}  code: {SRC}")
    Server(("127.0.0.1", PORT), Handler).serve_forever()
