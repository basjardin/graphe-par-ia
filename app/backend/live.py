"""Rechargement en direct : surveille le projet et prévient l'app (Server-Sent Events sur /api/events)."""
import json
import os
import threading
import time

from .project import ALWAYS_IGNORED, read_json_safe

POLL = 0.4      # secondes entre deux tours de surveillance
PING = 15       # secondes entre deux messages « toujours là » (garde la connexion ouverte)


# [[Watcher]]
class Watcher:
    def __init__(self, project):
        self.project = project
        self.version = 0
        self.changed = []
        self.cond = threading.Condition()
        self.stopped = False
        self.snapshot = self.scan()

    def scan(self):
        """{ chemin relatif : (date de modif, taille) } pour .docia/ et les fichiers non ignorés."""
        root = self.project.root
        # Lecture tolérante : docia.json peut être en cours d'écriture par l'outil.
        cfg = read_json_safe(os.path.join(self.project.docia, "docia.json")) or {}
        ignore = {p.rstrip("/") for p in cfg.get("ignore", [])}
        out = {}
        for dirpath, dirnames, filenames in os.walk(root):
            rel_dir = os.path.relpath(dirpath, root).replace(os.sep, "/")
            rel_dir = "" if rel_dir == "." else rel_dir + "/"
            # .docia est surveillé (c'est la carte) ; les autres dossiers ignorés ne le sont pas.
            dirnames[:] = [d for d in dirnames if (d == ".docia" and not rel_dir) or
                           (d not in ALWAYS_IGNORED and (rel_dir + d) not in ignore)]
            for name in filenames:
                if name.endswith(".tmp") or name == "carte.log":
                    continue
                try:
                    st = os.stat(os.path.join(dirpath, name))
                except OSError:
                    continue
                out[rel_dir + name] = (st.st_mtime_ns, st.st_size)
        return out

    def stop(self):
        """Arrête la surveillance (projet fermé) et libère les connexions qui attendent."""
        with self.cond:
            self.stopped = True
            self.cond.notify_all()

    def run(self):
        while not self.stopped:
            time.sleep(POLL)
            try:
                snap = self.scan()
            except Exception:  # noqa: BLE001
                continue  # un tour raté ne doit jamais tuer la surveillance
            # Fichiers ajoutés, supprimés ou modifiés depuis le dernier tour.
            diff = sorted(k for k in set(snap) | set(self.snapshot) if snap.get(k) != self.snapshot.get(k))
            self.snapshot = snap
            if diff:
                with self.cond:
                    self.version += 1
                    self.changed = diff
                    self.cond.notify_all()

    def start(self):
        threading.Thread(target=self.run, daemon=True).start()
        return self


# [[make_events_route]]
def make_events_route(session):
    def handle(handler, project):
        watcher = session.watcher
        handler.send_response(200)
        handler.send_header("Content-Type", "text/event-stream; charset=utf-8")
        handler.send_header("Connection", "keep-alive")
        handler.end_headers()
        if not watcher:
            return
        seen = watcher.version
        try:
            handler.wfile.write(b": connecte\n\n")
            handler.wfile.flush()
            while True:
                # Attend un changement, ou envoie un ping au bout de PING secondes.
                with watcher.cond:
                    watcher.cond.wait_for(lambda: watcher.version != seen or watcher.stopped, timeout=PING)
                    version, changed = watcher.version, watcher.changed
                if watcher.stopped:
                    break  # projet fermé : le navigateur se reconnectera au nouveau
                if version == seen:
                    handler.wfile.write(b": ping\n\n")
                else:
                    seen = version
                    data = json.dumps({"version": version, "files": changed[:200]}, ensure_ascii=False)
                    handler.wfile.write(f"event: change\ndata: {data}\n\n".encode("utf-8"))
                handler.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass  # l'onglet a été fermé
    return handle
