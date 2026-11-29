"""Lecture d'un projet .docia sur le disque : réglages, vues, fichiers."""
import json
import os

from . import review

ALWAYS_IGNORED = {".git", ".docia", ".claude", "node_modules", "__pycache__"}


# [[Project]]
class Project:
    def __init__(self, root):
        self.root = os.path.realpath(root)
        self.docia = os.path.join(self.root, ".docia")

    def exists(self):
        return os.path.isdir(self.docia)

    def inside(self, full):
        """Vrai si le chemin absolu est dans le projet (bloque les ../)."""
        return full == self.root or full.startswith(self.root + os.sep)

    def resolve(self, rel):
        """Chemin relatif (avec /) -> chemin absolu, ou None s'il sort du projet."""
        full = os.path.realpath(os.path.join(self.root, rel))
        return full if self.inside(full) else None

    def config(self):
        """Réglages du projet ; {} si docia.json manque ou est en cours d'écriture par l'outil."""
        return read_json_safe(os.path.join(self.docia, "docia.json")) or {}

    def config_error(self):
        """Message à afficher si docia.json existe mais ne se lit pas (comme une vue cassée)."""
        path = os.path.join(self.docia, "docia.json")
        if os.path.exists(path) and read_json_safe(path) is None:
            return "docia.json : JSON invalide ou en cours d'écriture"
        return None

    def load_levels(self):
        """Toutes les vues .docia/levels/*.json ; un JSON cassé devient une erreur, pas un plantage."""
        folder = os.path.join(self.docia, "levels")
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

    def list_files(self):
        """Tous les fichiers du projet (chemins relatifs, avec /), sauf ceux ignorés."""
        ignore = [p.rstrip("/") for p in self.config().get("ignore", [])]
        out = []
        for dirpath, dirnames, filenames in os.walk(self.root):
            rel_dir = os.path.relpath(dirpath, self.root).replace(os.sep, "/")
            rel_dir = "" if rel_dir == "." else rel_dir + "/"
            # Élague les dossiers ignorés avant d'y descendre.
            dirnames[:] = sorted(
                d for d in dirnames
                if d not in ALWAYS_IGNORED and (rel_dir + d) not in ignore
            )
            for name in sorted(filenames):
                rel = rel_dir + name
                # Dans un worktree git, « .git » est un fichier et non un dossier : ignoré ici aussi.
                if name in ALWAYS_IGNORED or rel in ignore:
                    continue
                out.append({"p": rel, "n": count_lines(os.path.join(dirpath, name))})
        return out

    def payload(self):
        """Tout ce dont l'app a besoin, en un seul objet (réponse de /api/project)."""
        levels, errors = self.load_levels()
        bad_config = self.config_error()
        if bad_config:
            errors.insert(0, bad_config)
        return {
            "config": self.config(),
            "dir": self.root.replace(os.sep, "/") + "/",
            "levels": levels,
            "errors": errors,
            "files": self.list_files(),
            "review": review.load(self),
            "building": read_json_safe(os.path.join(self.docia, "carte.lock")),
        }


# [[read_json]]
def read_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


# [[read_json_safe]]
def read_json_safe(path):
    """JSON du fichier, ou None s'il manque ou est en cours d'écriture."""
    try:
        return read_json(path)
    except (json.JSONDecodeError, OSError):
        return None


# [[count_lines]]
def count_lines(full):
    try:
        with open(full, "rb") as f:
            data = f.read(2_000_000)
    except OSError:
        return 0
    if b"\0" in data[:8000]:
        return 0  # binaire (image...)
    return data.count(b"\n") + (1 if data and not data.endswith(b"\n") else 0)
