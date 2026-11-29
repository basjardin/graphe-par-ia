"""États de relecture : .docia/review.json, lu par l'app et modifié par « Marquer relu »."""
import datetime
import json
import os
import threading

STATES = {"ok", "warn", "bad"}
_lock = threading.Lock()


# [[review_path]]
def review_path(project):
    return os.path.join(project.docia, "review.json")


# [[load]]
def load(project):
    """Contenu de review.json ; fichier absent ou cassé -> aucun état enregistré."""
    try:
        with open(review_path(project), encoding="utf-8") as f:
            data = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {"nodes": {}}
    if not isinstance(data, dict) or not isinstance(data.get("nodes"), dict):
        return {"nodes": {}}
    return data


# [[save]]
def save(project, data):
    """Écriture atomique : fichier temporaire puis remplacement (jamais de JSON à moitié écrit)."""
    path = review_path(project)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


# [[apply_changes]]
def apply_changes(project, changes, why=None):
    """changes : { "vue:bloc": "ok|warn|bad" }. Renvoie le nouveau contenu."""
    now = datetime.datetime.now().astimezone().isoformat(timespec="seconds")
    with _lock:
        data = load(project)
        for key, state in changes.items():
            if state not in STATES or not isinstance(key, str) or key.count(":") != 1:
                raise ValueError(f"changement invalide : {key} -> {state}")
            entry = {"state": state, "at": now}
            if why:
                entry["why"] = why
            data["nodes"][key] = entry
        save(project, data)
        return data


# [[handle_post]]
def handle_post(handler, project):
    """POST /api/review  corps : { "set": { "vue:bloc": "ok" }, "why": "..." }"""
    try:
        length = int(handler.headers.get("Content-Length") or 0)
        body = json.loads(handler.rfile.read(length) or b"{}")
        data = apply_changes(project, body.get("set") or {}, body.get("why"))
    except (ValueError, AttributeError) as e:
        return handler.reply_json({"error": str(e)}, 400)
    return handler.reply_json(data)
