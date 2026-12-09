"""Trova su Open Library la copertina del libro di ogni pagina e scrive src/copertine.json."""
import json
import pathlib

from verifica_catalogo import cerca

RADICE = pathlib.Path(__file__).parent
USCITA = RADICE / "src" / "copertine.json"

copertine = json.loads(USCITA.read_text(encoding="utf-8")) if USCITA.exists() else {}
senza = []
for f in sorted((RADICE / "src" / "contenuti").glob("*.json")):
    if f.name.startswith("_"):
        continue
    for p in json.loads(f.read_text(encoding="utf-8-sig"))["pagine"]:
        if p["id"] in copertine:
            continue
        trovato = cerca(p["libro"])
        if trovato and trovato["cover"]:
            copertine[p["id"]] = trovato["cover"]
        else:
            senza.append(p["libro"]["titolo"])
USCITA.write_text(json.dumps(copertine, indent=1), encoding="utf-8")
print(f"copertine: {len(copertine)}; senza: {senza}")
