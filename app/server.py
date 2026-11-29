"""Lecteur de code : serveur local.

Usage : python app/server.py <dossier du projet> [port]
        python app/server.py <dossier du projet> --dump   (affiche le projet en JSON, sans serveur)
Le projet doit contenir .docia/docia.json et .docia/levels/*.json.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.project import Project  # noqa: E402
from backend import live, review, web  # noqa: E402


def main(argv):
    project = Project(argv[1] if len(argv) > 1 else os.getcwd())
    if not project.exists():
        print(f"Pas de dossier .docia dans {project.root}")
        return 1
    # Mode outil : le JSON de /api/project sur la sortie standard.
    if "--dump" in argv:
        sys.stdout.buffer.write(json.dumps(project.payload(), ensure_ascii=False).encode("utf-8"))
        return 0
    port = int(argv[2]) if len(argv) > 2 else 5173
    # Routes en plus : enregistrement des relectures, et changements en direct.
    web.POST_ROUTES["/api/review"] = review.handle_post
    web.EXTRA_ROUTES["/api/events"] = live.make_events_route(live.Watcher(project).start())
    print(f"Lecteur de code : http://localhost:{port}  projet : {project.root}")
    web.serve(project, port)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
