"""
Éditeur visuel des teintes de biome.

Utilisation (depuis le dossier wildgenes) :
    python tools/editor.py

Ouvre une page dans le navigateur : on choisit les couleurs avec la souris,
l'aperçu des textures se met à jour tout de suite, et "Enregistrer"
écrit le biome puis régénère les textures du mod.
Pour arrêter l'éditeur : Ctrl+C dans le terminal.
"""

import json
import os
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import recolor

PORT = 8765
PAGE = os.path.join(recolor.TOOLS_DIR, "editor.html")


class Handler(BaseHTTPRequestHandler):

    def log_message(self, *args):
        pass

    def send(self, body, content_type, status=200):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, data, status=200):
        self.send(json.dumps(data), "application/json", status)

    def do_GET(self):
        if self.path == "/":
            with open(PAGE, encoding="utf-8") as f:
                self.send(f.read(), "text/html; charset=utf-8")
        elif self.path == "/api/etat":
            self.send_json(recolor.load_state())
        else:
            self.send("Introuvable", "text/plain", 404)

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        try:
            if self.path == "/api/apercu":
                self.send_json(recolor.preview(body["nom"], body["reglages"]))
            elif self.path == "/api/enregistrer":
                recolor.save_json(recolor.biome_path(body["biome"]), body["reglages"])
                self.send_json({"textures": recolor.generate_all()})
            else:
                self.send("Introuvable", "text/plain", 404)
        except Exception as error:
            self.send_json({"erreur": str(error)}, 500)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://127.0.0.1:{PORT}/"
    print(f"Editeur ouvert sur {url}  (Ctrl+C pour arreter)")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
