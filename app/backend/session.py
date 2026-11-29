"""Projet ouvert dans l'app (il peut changer sans redémarrer) + liste des projets récents."""
import json
import os
import threading
import time

from . import live
from .project import Project

HOME = os.environ.get("DOCIA_HOME") or os.path.join(os.path.expanduser("~"), ".docia")
RECENT = os.path.join(HOME, "recent.json")


# [[Session]]
class Session:
    def __init__(self):
        self.project = None
        self.watcher = None
        self.lock = threading.Lock()

    def open(self, folder):
        """Ouvre un projet (qui doit déjà avoir .docia/) et le surveille ; l'ajoute aux récents."""
        project = Project(folder)
        if not project.exists():
            raise ValueError(f"pas de dossier .docia dans {project.root}")
        with self.lock:
            if self.watcher:
                self.watcher.stop()
            self.project = project
            self.watcher = live.Watcher(project).start()
        remember(project.root)
        return project

    def close(self):
        with self.lock:
            if self.watcher:
                self.watcher.stop()
            self.project = None
            self.watcher = None


# [[recent]]
def recent():
    """Projets récents, du plus récent au plus ancien ; ceux qui n'existent plus sont retirés."""
    try:
        with open(RECENT, encoding="utf-8") as f:
            items = json.load(f)
    except (OSError, json.JSONDecodeError):
        items = []
    return [i for i in items if isinstance(i, dict) and os.path.isdir(i.get("dir", ""))]


# [[remember]]
def remember(folder):
    items = [i for i in recent() if os.path.normcase(i["dir"]) != os.path.normcase(folder)]
    items.insert(0, {"dir": folder, "at": time.time()})
    os.makedirs(HOME, exist_ok=True)
    with open(RECENT, "w", encoding="utf-8") as f:
        json.dump(items[:20], f, ensure_ascii=False, indent=2)


# [[forget]]
def forget(folder):
    items = [i for i in recent() if os.path.normcase(i["dir"]) != os.path.normcase(folder)]
    os.makedirs(HOME, exist_ok=True)
    with open(RECENT, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
