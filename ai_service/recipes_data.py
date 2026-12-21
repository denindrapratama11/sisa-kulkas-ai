import json
import os
import logging
import subprocess
import re
from pathlib import Path

CATALOG = Path(__file__).resolve().parents[1]/"backend"/"recipes.json"

def read_catalog():
    php = os.getenv("SK_CATALOG_PHP") or "php"
    try:
        output = subprocess.check_output([php, str(CATALOG.parents[1]/"database"/"read_catalog.php")], timeout=5)
        rows = json.loads(output)
        if not isinstance(rows, list):
            raise ValueError("MySQL tidak tersedia")
    except (OSError, subprocess.SubprocessError, ValueError) as exc:
        logging.warning("Katalog AI memakai JSON darurat (%s)", type(exc).__name__)
        rows = json.loads(CATALOG.read_text(encoding="utf-8-sig"))
    if not isinstance(rows,list) or any(not isinstance(r,dict) or not r.get("ingredient_tags") for r in rows):
        raise ValueError("Katalog resep tidak valid")
    return rows

def recommend(ingredients, catalog=None):
    aliases={"toge":"tauge","kubis":"kol","daging ayam":"ayam","cabe":"cabai"}
    def words(value):
        name=value.lower().strip()
        return set(re.findall(r"\w+",aliases.get(name,name)))
    available=[words(name) for name in ingredients if name.strip()]
    results=[]
    for recipe in (read_catalog() if catalog is None else catalog):
        tags=recipe["ingredient_tags"]
        matched=[tag for tag in tags if any(w and (w<=words(tag) or words(tag)<=w) for w in available)]
        if matched:
            results.append({**recipe,"match_score":{"matched_ingredients":matched,
                "missing_ingredients":[t for t in tags if t not in matched],"matched_count":len(matched),
                "total_required":len(tags),"percentage":round(100*len(matched)/len(tags))}})
    return sorted(results,key=lambda r:-r["match_score"]["percentage"])
