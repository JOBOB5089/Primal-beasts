"""Import the master card workbook (Primal_beasts.xlsx) into JSON used by the site, the DB seed and the agents.

Usage:  python3 -I scripts/import_workbook.py data/Primal_beasts.xlsx src/data/generated

The workbook is the source of truth. The ONLY changes applied here are founder-approved corrections
(listed in FOUNDER_CORRECTIONS / OMITTED_ITEMS below); every change is recorded on the record itself
in `corrections` so nothing is silently altered.
"""
import json, os, re, sys
import openpyxl

src, outdir = sys.argv[1], sys.argv[2]
os.makedirs(outdir, exist_ok=True)

# Approved by the founder on 2026-12-12.
FOUNDER_CORRECTIONS = {
    68: {"name": ("Aqua Wrym", "Aqua Wyrm")},
    66: {"subspecies": ("Gigantosaurus", "Giganotosaurus")},
}
FOUNDER_CLARIFICATIONS = {
    74: "Ice Wall -40: the \"-40\" means this card deals 40 damage to itself when using Ice Wall (founder clarification).",
}
# Founder instruction: omit items that use time-related abilities.
OMITTED_ITEMS = {
    23: "Chrono Gear - time-related ability (slows time); omitted on founder instruction",
    33: "Chronorex Hourglass - time-related ability (rewinds 30 seconds); omitted on founder instruction",
}

ws = openpyxl.load_workbook(src).active
rows = [r for r in ws.iter_rows(values_only=True)][1:]  # first sheet row is blank


def slug(n):
    return re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")


def num(v):
    if v is None:
        return None
    return int(v) if float(v).is_integer() else v


COST_RE = re.compile(r"^\s*(\d+)\s+(dragon|dino)\s*$", re.I)


def parse_move(text):
    """Split '2 dino, 3 dragon: Skybreak Dash: effect' into parts. Raw text is always kept."""
    if text is None or not str(text).strip():
        return None
    raw = str(text).strip()
    parts = raw.split(": ", 2)
    kind, cost = "attack", []
    if parts[0].strip().lower() == "ability":
        kind = "ability"
    else:
        for c in parts[0].split(","):
            m = COST_RE.match(c)
            if not m:
                cost = None
                break
            cost.append({"count": int(m.group(1)), "type": m.group(2).lower()})
    name = parts[1].strip() if len(parts) > 1 else raw
    effect = parts[2].strip() if len(parts) > 2 else ""
    m = re.match(r"^(\d+)(\+|x)?(?=,|$|\s)", effect)
    damage = None
    if m:
        damage = {"base": int(m.group(1)), "modifier": m.group(2) or None}
    return {"raw": raw, "kind": kind, "cost": cost or [], "name": name, "effect": effect, "damage": damage}


cards = []
for r in rows:
    if not isinstance(r[0], (int, float)):
        continue
    n = num(r[0])
    rec = {
        "number": n,
        "name": r[1].strip(),
        "subspecies": None if (r[2] or "").strip() in ("N/A", "") else r[2].strip(),
        "cardClass": r[3].strip(),
        "element": r[4].strip(),
        "power": num(r[5]),
        "hp": num(r[10]),
        "signatureAttack": parse_move(r[6]),
        "attack1": parse_move(r[8]),
        "attack2": parse_move(r[9]),
        "corrections": [],
        "clarification": FOUNDER_CLARIFICATIONS.get(n),
    }
    for field, (old, new) in FOUNDER_CORRECTIONS.get(n, {}).items():
        assert rec[field] == old, (n, field, rec[field])
        rec[field] = new
        rec["corrections"].append({"field": field, "workbook": old, "approved": new})
    rec["slug"] = slug(rec["name"])
    cards.append(rec)

items = []
for r in rows:
    if isinstance(r[25], (int, float)):
        n = num(r[25])
        if n in OMITTED_ITEMS:
            continue
        items.append({"number": n, "name": r[26].strip(), "slug": slug(r[26]), "rarity": r[27].strip(), "ability": r[28].strip()})

# Element families: header row + "Type N" rows (columns N..W).
header = rows[0]
fam_names = [str(header[i]).strip() for i in range(13, 23)]
families = {f: [] for f in fam_names}
for r in rows[1:7]:
    for i, f in enumerate(fam_names):
        v = r[13 + i]
        if v and str(v).strip():
            families[f].append(str(v).strip())

assert len(cards) == 80, len(cards)
assert len({c["slug"] for c in cards}) == 80
json.dump(cards, open(os.path.join(outdir, "cards.json"), "w"), indent=1, ensure_ascii=False)
json.dump(items, open(os.path.join(outdir, "items.json"), "w"), indent=1, ensure_ascii=False)
json.dump({"families": families, "omittedItems": OMITTED_ITEMS}, open(os.path.join(outdir, "elements.json"), "w"), indent=1, ensure_ascii=False)
unparsed = [(c["number"], k) for c in cards for k in ("signatureAttack", "attack1", "attack2") if c[k] and c[k]["kind"] == "attack" and not c[k]["cost"]]
print(f"{len(cards)} cards, {len(items)} items written; unparsed energy costs: {unparsed}")
