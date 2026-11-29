"""Serveur HTTP : fichiers de l'app + API de lecture du projet."""
import http.server
import json
import mimetypes
import os
import socketserver
import urllib.parse

# Front React compilé (npm run build dans web/).
APP = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "web", "dist")

# Windows peut donner un mauvais type aux .js : les modules ES refusent alors de charger.
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")

# Routes en plus des fichiers statiques : chemin exact -> fonction(handler, project) (branchées par server.py).
EXTRA_ROUTES = {}
POST_ROUTES = {}
# Routes qui marchent sans projet ouvert (accueil de l'app) : fonction(handler, session).
HUB_GET = {}
HUB_POST = {}


# [[make_handler]]
def make_handler(session):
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
            if path in HUB_GET:
                return HUB_GET[path](self, session)
            project = session.project
            # Pas de projet ouvert : l'app affiche l'accueil.
            if not project and (path.startswith("/api/") or path.startswith("/code/") or path.startswith("/list/")):
                return self.reply_json({"home": True}, 409)
            if path in EXTRA_ROUTES:
                return EXTRA_ROUTES[path](self, project)
            if path == "/api/project":
                return self.reply_json(project.payload())
            if path.startswith("/code/") or path.startswith("/list/"):
                return self.serve_project_file(project, path)
            return super().do_GET()

        def do_POST(self):
            path = urllib.parse.urlparse(self.path).path
            if path in HUB_POST:
                return HUB_POST[path](self, session)
            if path in POST_ROUTES and session.project:
                return POST_ROUTES[path](self, session.project)
            return self.reply(404, "not found", "text/plain")

        def read_body(self):
            length = int(self.headers.get("Content-Length") or 0)
            return json.loads(self.rfile.read(length) or b"{}")

        # /code/<chemin> : contenu d'un fichier ; /list/<chemin> : contenu d'un dossier.
        def serve_project_file(self, project, path):
            rel = urllib.parse.unquote(path.split("/", 2)[2])
            full = project.resolve(rel)
            if not full or not os.path.exists(full):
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

    return Handler


# [[Server]]
class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def serve(session, port):
    Server(("127.0.0.1", port), make_handler(session)).serve_forever()
