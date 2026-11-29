"""Lecteur de code : serveur local.

Usage : python app/server.py [dossier du projet] [port]   (sans projet : accueil de l'app)
        python app/server.py <dossier du projet> --dump   (affiche le projet en JSON, sans serveur)
Un projet doit contenir .docia/docia.json et .docia/levels/*.json.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.project import Project  # noqa: E402
from backend.session import Session  # noqa: E402
from backend import hub, live, review, web  # noqa: E402


# [[main]]
def main(argv):
    args = [a for a in argv[1:] if not a.startswith("--")]
    folder = args[0] if args and not args[0].isdigit() else None
    port = int(next((a for a in args if a.isdigit()), 5173))

    # Mode outil : le JSON de /api/project sur la sortie standard.
    if "--dump" in argv:
        project = Project(folder or os.getcwd())
        if not project.exists():
            print(f"Pas de dossier .docia dans {project.root}")
            return 1
        sys.stdout.buffer.write(json.dumps(project.payload(), ensure_ascii=False).encode("utf-8"))
        return 0

    session = Session()
    if folder:
        try:
            session.open(folder)
        except ValueError as e:
            print(e)
            return 1
    # Routes : accueil (sans projet), relectures, changements en direct.
    web.HUB_GET.update(hub.GET)
    web.HUB_POST.update(hub.POST)
    web.POST_ROUTES["/api/review"] = review.handle_post
    web.EXTRA_ROUTES["/api/events"] = live.make_events_route(session)
    where = f"projet : {session.project.root}" if session.project else "accueil"
    print(f"Lecteur de code : http://localhost:{port}  {where}")
    web.serve(session, port)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
