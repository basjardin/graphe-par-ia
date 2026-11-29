"""
Crée les textures des arbres mutés en appliquant la teinte d'un biome
sur les textures d'un arbre de Minecraft.

Utilisation (depuis le dossier wildgenes) :
    python tools/recolor.py     -> régénère toutes les mutations de tools/mutations.json
    python tools/editor.py      -> ouvre l'éditeur visuel dans le navigateur

Les fichiers de configuration :
    tools/mutations.json   la liste des arbres à créer : quel arbre + quel biome = quel nom
    tools/arbres/*.json    pour chaque arbre de Minecraft : ses textures et ses matières
    tools/biomes/*.json    pour chaque biome : la teinte de chaque matière

Principe :
    Chaque texture est faite de "matières" (bois, écorce, feuilles).
    Pour chaque pixel, le script trouve sa matière, garde sa luminosité
    (le dessin de la texture) et la colore avec la teinte du biome.
"""

import base64
import colorsys
import functools
import io
import json
import os
import sys
import zipfile

from PIL import Image

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(TOOLS_DIR)
OUTPUT_DIR = os.path.join(PROJECT_DIR, "src", "main", "resources", "assets", "wildgenes", "textures")
MUTATIONS_FILE = os.path.join(TOOLS_DIR, "mutations.json")


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def tree_path(name):
    return os.path.join(TOOLS_DIR, "arbres", name + ".json")


def biome_path(name):
    return os.path.join(TOOLS_DIR, "biomes", name + ".json")


def hex_to_rgb(code):
    code = code.lstrip("#")
    return tuple(int(code[i:i + 2], 16) for i in (0, 2, 4))


# ---------- Lecture des textures de Minecraft ----------

@functools.lru_cache(maxsize=None)
def open_minecraft_jar(version):
    path = os.path.join(os.path.expanduser("~"), ".gradle", "caches", "fabric-loom", version, "minecraft-client.jar")
    if not os.path.exists(path):
        sys.exit(f"Jar de Minecraft introuvable : {path}\nLance runClient une fois pour que Gradle le telecharge.")
    return zipfile.ZipFile(path)


@functools.lru_cache(maxsize=None)
def read_texture(version, name):
    with open_minecraft_jar(version).open(f"assets/minecraft/textures/{name}.png") as f:
        return Image.open(f).convert("RGBA")


def opaque_colors(image):
    px = image.load()
    return {px[x, y][:3] for y in range(image.height) for x in range(image.width) if px[x, y][3] > 0}


@functools.lru_cache(maxsize=None)
def tree_materials(version, tree_name):
    """Les couleurs d'origine de chaque matière de l'arbre, pour reconnaître la matière d'un pixel."""
    tree = load_json(tree_path(tree_name))
    return {name: opaque_colors(read_texture(version, ref)) for name, ref in tree["materiaux"].items()}


# ---------- La teinte ----------

def find_material(rgb, materials):
    def distance(colors):
        return min(sum((a - b) ** 2 for a, b in zip(rgb, c)) for c in colors)
    return min(materials, key=lambda name: distance(materials[name]))


def tint(rgb, setting):
    """Colore un pixel : garde sa luminosité, prend la couleur du réglage."""
    force = setting["force"] / 100
    clarte = setting["clarte"] / 100

    hue, _, sat = colorsys.rgb_to_hls(*(c / 255 for c in hex_to_rgb(setting["couleur"])))
    _, light, _ = colorsys.rgb_to_hls(*(c / 255 for c in rgb))
    colored = colorsys.hls_to_rgb(hue, light, sat)

    # mélange entre la couleur d'origine et la couleur teintée, selon la force
    mixed = [o / 255 * (1 - force) + c * force for o, c in zip(rgb, colored)]

    # éclaircit ou assombrit
    h, l, s = colorsys.rgb_to_hls(*mixed)
    l = min(max(l + clarte, 0), 1)
    return tuple(round(c * 255) for c in colorsys.hls_to_rgb(h, l, s))


def tint_texture(image, materials, settings):
    image = image.copy()
    px = image.load()
    cache = {}
    for y in range(image.height):
        for x in range(image.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            rgb = (r, g, b)
            if rgb not in cache:
                setting = settings.get(find_material(rgb, materials))
                cache[rgb] = tint(rgb, setting) if setting else rgb
            px[x, y] = cache[rgb] + (a,)
    return image


def build(mutation, settings, version):
    """Renvoie la liste (texture d'origine, nom de sortie, image d'origine, image teintée)."""
    tree = load_json(tree_path(mutation["arbre"]))
    materials = tree_materials(version, mutation["arbre"])
    result = []
    for source, target in tree["textures"].items():
        original = read_texture(version, source)
        result.append((source, target.format(nom=mutation["nom"]), original, tint_texture(original, materials, settings)))
    return result


# ---------- Utilisé par la ligne de commande et par l'éditeur ----------

def load_state():
    config = load_json(MUTATIONS_FILE)
    biomes = {m["biome"] for m in config["mutations"]}
    trees = {m["arbre"] for m in config["mutations"]}
    return {
        "mutations": config["mutations"],
        "biomes": {b: load_json(biome_path(b)) for b in biomes},
        "arbres": {t: list(load_json(tree_path(t))["materiaux"]) for t in trees},
    }


def to_data_url(image):
    buffer = io.BytesIO()
    image.save(buffer, "PNG")
    return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode()


def preview(mutation_name, settings):
    config = load_json(MUTATIONS_FILE)
    mutation = next(m for m in config["mutations"] if m["nom"] == mutation_name)
    return [
        {"source": source, "cible": target, "avant": to_data_url(before), "apres": to_data_url(after)}
        for source, target, before, after in build(mutation, settings, config["minecraft_version"])
    ]


def generate_all():
    config = load_json(MUTATIONS_FILE)
    written = []
    for mutation in config["mutations"]:
        settings = load_json(biome_path(mutation["biome"]))
        print(f"== {mutation['nom']} ({mutation['arbre']} + {mutation['biome']})")
        for source, target, _, after in build(mutation, settings, config["minecraft_version"]):
            out_path = os.path.join(OUTPUT_DIR, target + ".png")
            os.makedirs(os.path.dirname(out_path), exist_ok=True)
            after.save(out_path)
            written.append(target)
            print(f"   {source}  ->  {target}")
    return written


if __name__ == "__main__":
    generate_all()
