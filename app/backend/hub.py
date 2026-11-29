"""Accueil de l'app : projets récents, choix d'un dossier, ouverture, construction de la carte par Claude."""
import json
import os
import shutil
import subprocess
import sys
import time

from . import session as sess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOCIA = os.path.join(ROOT, "tools", "docia.mjs")
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)  # Windows : pas de console qui s'ouvre

PICK = """
import tkinter, tkinter.filedialog
r = tkinter.Tk(); r.withdraw(); r.attributes('-topmost', True)
print(tkinter.filedialog.askdirectory(title='Choisir le dossier du projet') or '')
"""


# [[node]]
def node(*args, wait=True):
    """Lance l'outil docia (Node) ; wait=False : en arrière-plan, sans fenêtre."""
    exe = shutil.which("node")
    if not exe:
        raise ValueError("Node.js introuvable : il faut l'installer pour créer une carte")
    cmd = [exe, DOCIA, *args]
    if wait:
        return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", creationflags=NO_WINDOW)
    return subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=NO_WINDOW)


# [[status]]
def status(folder):
    """État d'un projet pour l'accueil : carte présente ? vide ? en construction ?"""
    docia = os.path.join(folder, ".docia")
    levels = os.path.join(docia, "levels")
    lock = os.path.join(docia, "carte.lock")
    try:
        cfg = json.load(open(os.path.join(docia, "docia.json"), encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        cfg = {}
    views = len([f for f in os.listdir(levels) if f.endswith(".json")]) if os.path.isdir(levels) else 0
    building = os.path.exists(lock) and time.time() - os.path.getmtime(lock) < 600
    return {"dir": folder.replace(os.sep, "/"), "name": cfg.get("name") or os.path.basename(folder),
            "views": views, "starter": bool(cfg.get("starter")) or views == 0, "building": building}


# [[get_home]]
def get_home(handler, session):
    current = session.project.root.replace(os.sep, "/") if session.project else None
    handler.reply_json({"current": current, "recent": [status(i["dir"]) for i in sess.recent()]})


# [[post_pick]]
def post_pick(handler, session):
    """Fenêtre Windows « choisir un dossier » ; renvoie le chemin choisi (vide si annulé)."""
    r = subprocess.run([sys.executable, "-c", PICK], capture_output=True, text=True, encoding="utf-8", creationflags=NO_WINDOW)
    handler.reply_json({"dir": r.stdout.strip()})


# [[post_open]]
def post_open(handler, session):
    """{ dir, build } : prépare le projet si besoin, l'ouvre, et lance Claude si demandé ou si la carte est vide."""
    try:
        body = handler.read_body()
        folder = os.path.realpath(body.get("dir") or "")
        if not os.path.isdir(folder):
            raise ValueError("dossier introuvable")
        if not os.path.isdir(os.path.join(folder, ".docia")):
            r = node("init", "--project", folder)
            if r.returncode != 0:
                raise ValueError((r.stderr or r.stdout).strip() or "préparation impossible")
        session.open(folder)
        st = status(folder)
        if (body.get("build") or st["starter"]) and not st["building"]:
            node("carte", "--project", folder, wait=False)  # le bandeau apparaît quand Claude démarre
    except ValueError as e:
        return handler.reply_json({"error": str(e)}, 400)
    handler.reply_json({"ok": True})


# [[post_close]]
def post_close(handler, session):
    session.close()
    handler.reply_json({"ok": True})


# [[post_forget]]
def post_forget(handler, session):
    sess.forget(os.path.realpath(handler.read_body().get("dir") or ""))
    handler.reply_json({"ok": True})


GET = {"/api/home": get_home}
POST = {"/api/pick": post_pick, "/api/open": post_open, "/api/close": post_close, "/api/forget": post_forget}
