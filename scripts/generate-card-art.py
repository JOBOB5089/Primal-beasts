#!/usr/bin/env python3
"""Generate painted card artwork with OpenAI's image API.

Usage: python3 scripts/generate-card-art.py [slug ...]
Writes public/artwork/cards/<slug>.webp (official-art slot, overrides concept art).
The API key is NOT read from this repo: it must come from the environment
(OPENAI_API_KEY) or a network proxy that injects it.
"""
import base64, io, json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public/artwork/cards")
PROMPT_LOG = os.path.join(ROOT, "scripts/card-art-prompts.json")

ELEMENT = {
    "Nature": "glowing emerald leaves, blooming vines and flowers growing from its scales, a sunlit ancient overgrown valley, palette of vivid greens and gold",
    "Forest": "bark-like armoured hide covered in moss and roots, a towering misty primeval forest with shafts of green light, palette of deep greens and browns",
    "Void": "body dissolving into black smoke and violet void energy, a shattered floating landscape around a swirling black hole, palette of black, deep violet and magenta",
    "Nightmare": "eerie glowing eyes, wisps of dark mist and spectral shadows, a haunted moonlit wasteland of twisted dead trees, palette of black, sickly purple and crimson",
    "Celestial": "scales glittering like constellations, radiant golden starlight streaming from its body, a cosmic sky full of stars and nebulae above clouds, palette of gold, white and deep blue",
    "Dimensional": "body fractured by glowing geometric rifts and portals, reality cracking around it like broken glass, palette of electric cyan, magenta and black",
    "Lava": "dark cracked scales with rivers of glowing molten lava in the cracks, erupting volcanoes and a burning sky, palette of fiery reds and oranges",
    "Crystal": "huge glowing crystal clusters growing from its armour, a glittering crystal cavern, palette of luminous teal, amethyst and white",
    "Tsunami": "erupting from a colossal crashing tidal wave, sea spray and storm clouds, palette of deep ocean blues and white foam",
    "Poison": "dripping toxic green venom, a poisonous swamp with bubbling acid pools and noxious fumes, palette of acid green, purple and black",
    "Wind": "swirling visible wind currents and torn clouds around it, soaring high above mountain peaks, palette of pale teal, white and sky blue",
    "Light": "radiant body glowing with holy white-gold light, beams of light breaking through clouds, palette of brilliant gold, white and warm amber",
    "Shadow": "shadowy body trailing black mist, half-hidden in darkness with only glowing eyes and highlights visible, a dark ruined landscape, palette of black, charcoal and cold grey-violet",
    "Metal": "armoured in riveted plates of polished steel and iron with sparks flying, a smoky forge-like industrial wasteland, palette of steel grey, silver and hot orange sparks",
    "Cosmic": "body patterned with galaxies and nebulae, floating among asteroids under a cosmic sky, palette of deep purple, blue and starlight pink",
    "Frost": "body encrusted with ice and icicles, freezing breath, a blizzard over frozen glacier mountains, palette of icy blues and white",
    "Ice": "body encrusted with jagged ice crystals, freezing mist, a frozen tundra in a snowstorm, palette of icy blues and white",
    "Frozen": "frost-covered feathers and ice shards, frozen breath, a frozen forest in a howling blizzard, palette of pale icy blue and white",
    "Earth": "rocky stone-plated hide, the ground cracking and boulders flying as it stomps, a rugged canyon, palette of earthy browns, ochre and amber",
    "Storm": "crackling with lightning bolts, a violent thunderstorm with dark swirling clouds, palette of deep blue, electric white and violet",
    "Sand": "sandy scales, half-shrouded in a swirling sandstorm with heat-haze mirages, desert dunes and ancient ruins, palette of gold, ochre and burnt orange",
    "Obsidian": "glossy black volcanic-glass plates with glowing magma seams, a dark volcanic shore, palette of black, deep red and orange",
    "Plasma": "body surging with glowing plasma energy and arcs of electricity, a stormy energy-charged plain, palette of electric magenta, cyan and violet",
    "Thunder": "crackling with lightning, bolts striking all around, a dark stormy sky, palette of electric yellow, white and deep blue",
    "Mountain": "rocky stone-like hide, standing on a towering mountain summit with avalanches below, palette of slate grey, brown and snow white",
    "Cyclone": "riding a colossal swirling cyclone of wind and debris, palette of stormy grey-teal and white",
    "Sky": "gliding through bright sunlit clouds high in the sky, feathers catching the wind, palette of sky blue, white and soft gold",
    "Ocean": "rising from the deep blue ocean with waves and bioluminescent glow, palette of deep blues, teal and white foam",
    "Jungle": "draped in hanging vines, a steaming dense prehistoric jungle with waterfalls, palette of lush greens and warm golden light",
    "Dark": "dark feathers and glowing red eyes, prowling through a pitch-dark moonlit forest, palette of black, deep blue and blood red",
    "Time": "surrounded by glowing floating clock gears and golden time runes, sand and light swirling like an hourglass, palette of bronze, gold and teal",
    "Dimensional Void": "a towering god-like titan, body made of black void and fractured dimensional rifts, swallowing stars, palette of black, violet and cyan",
    "Celestial Light": "a divine seraph with vast radiant wings, a solar eclipse blazing behind it, palette of gold, white and deep black",
    "Reality / Dimension": "a regal god-king wearing a crown of light, reality folding and shattering into mirrored dimensions around it, palette of royal purple, gold and cyan",
    "Cosmic Ruin": "a colossal god-like creature crushing ruined planets, a cosmic apocalypse sky with exploding stars, palette of deep crimson, purple and black",
}

GOD_FORM = {
    "void-titan": "a colossal titan dragon-god",
    "eclipse-seraph": "a majestic six-winged dragon seraph",
    "dimensional-king": "a gigantic crowned dragon-king",
}


def subject(card):
    sub = card.get("subspecies")
    cls = card["cardClass"]
    name = card["name"]
    if cls == "God":
        form = GOD_FORM.get(card["slug"]) or f"a colossal god-like {sub}"
        return f"{form} named {name}, an immensely powerful mythical deity"
    if cls == "Dinosaur":
        return f"a mighty {sub} dinosaur (anatomically recognisable as a {sub}) named {name}"
    return f"a fearsome winged dragon named {name}"


def prompt(card):
    return (
        f"Epic dark-fantasy trading card illustration: {subject(card)}, element {card['element']}. "
        f"It is shown {ELEMENT[card['element']]}. "
        "The creature dominates the frame in a dynamic, powerful pose, three-quarter view, slightly low angle, "
        "with intricate hyper-detailed scales, horns and claws. "
        "Highly detailed cinematic digital painting with dramatic lighting, strong rim light, deep shadows, "
        "atmospheric particles and volumetric haze, rich saturated colour dominated by the element palette. "
        "Full-bleed square artwork with no text, no letters, no logos, no watermark, no border, no frame."
    )


def gen(card, attempt=0):
    body = json.dumps({"model": "gpt-image-2", "prompt": prompt(card), "size": "1024x1024",
                       "quality": "high", "n": 1}).encode()
    headers = {"Content-Type": "application/json",
               "Authorization": "Bearer " + os.environ.get("OPENAI_API_KEY", "proxy-injected")}
    req = urllib.request.Request("https://api.openai.com/v1/images/generations", body, headers)
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            data = json.load(r)
    except Exception as e:
        msg = getattr(e, "read", lambda: b"")().decode()[:300]
        if attempt < 2:
            time.sleep(10)
            return gen(card, attempt + 1)
        return f"FAIL {card['slug']}: {e} {msg}"
    img = Image.open(io.BytesIO(base64.b64decode(data["data"][0]["b64_json"]))).convert("RGB")
    img.thumbnail((900, 900))
    img.save(os.path.join(OUT, card["slug"] + ".webp"), "WEBP", quality=80)
    return f"ok {card['slug']}"


def main():
    cards = json.load(open(os.path.join(ROOT, "src/data/generated/cards.json")))
    slugs = sys.argv[1:]
    todo = [c for c in cards if c["slug"] in slugs]
    log = json.load(open(PROMPT_LOG)) if os.path.exists(PROMPT_LOG) else {}
    for c in todo:
        log[c["slug"]] = prompt(c)
    json.dump(log, open(PROMPT_LOG, "w"), indent=1, sort_keys=True)
    with ThreadPoolExecutor(6) as ex:
        for res in ex.map(gen, todo):
            print(res, flush=True)


if __name__ == "__main__":
    main()
