"""Valida src/contenuti/*.json e li unisce in src/contenuti.js (vedi docs/contratto.md)."""
import json
import pathlib
import sys

RADICE = pathlib.Path(__file__).parent
CARTELLA = RADICE / "src" / "contenuti"
USCITA = RADICE / "src" / "contenuti.js"
CAMPI = ("id", "skill", "livello", "titolo", "libro", "paragrafi", "azione", "approfondimento", "fonti")


def aggiungi_schemi(pagine: list, errori: list) -> None:
    """Unisce src/schemi/*.json (mappa e grafico) alle pagine e scarta i dati non presenti nel testo."""
    per_id = {p["id"]: p for p in pagine}
    for f in sorted((RADICE / "src" / "schemi").glob("*.json")):
        try:
            for s in json.loads(f.read_text(encoding="utf-8-sig"))["schemi"]:
                p = per_id.get(s["id"])
                if p is None:
                    errori.append(f"{f.name}: pagina sconosciuta {s['id']}")
                    continue
                m = s["mappa"]
                if not m["centro"] or not all(r["nome"] and r["punti"] for r in m["rami"]):
                    errori.append(f"{s['id']}: mappa incompleta")
                    continue
                p["mappa"] = m
                g = s.get("grafico")
                if not g:
                    continue
                testo = " ".join(p["paragrafi"] + [p["azione"]] + p["approfondimento"]["paragrafi"])
                if g["tipo"] not in ("barre", "ciambella", "passi") or not g["voci"]:
                    errori.append(f"{s['id']}: grafico non valido")
                elif g["dal_testo"] not in testo:
                    errori.append(f"{s['id']}: grafico scartato, 'dal_testo' non e' nella pagina")
                elif g["tipo"] != "passi" and not all(isinstance(v["valore"], (int, float)) for v in g["voci"]):
                    errori.append(f"{s['id']}: grafico senza numeri")
                elif g["tipo"] == "ciambella" and abs(sum(v["valore"] for v in g["voci"]) - 100) > 0.5:
                    errori.append(f"{s['id']}: la ciambella non fa 100")
                else:
                    p["grafico"] = g
        except (ValueError, KeyError, TypeError) as e:
            errori.append(f"{f.name}: schema non valido ({e!r})")
    senza = [p["id"] for p in pagine if "mappa" not in p]
    if senza:
        errori.append(f"{len(senza)} pagine senza mappa")


def main() -> int:
    file = sorted(CARTELLA.glob("*.json"))
    veri = [f for f in file if not f.name.startswith("_")]
    aree, pagine, errori, visti = {}, [], [], set()

    for f in veri or file:
        try:
            dati = json.loads(f.read_text(encoding="utf-8-sig"))
            area = dati["area"]
            voce = aree.setdefault(area["id"], {**area, "skills": []})
            note = {s["id"] for s in voce["skills"]}
            voce["skills"] += [s for s in dati["skills"] if s["id"] not in note]
            skill_valide = {s["id"] for s in voce["skills"]}
            for p in dati["pagine"]:
                mancanti = [c for c in CAMPI if not p.get(c)]
                if mancanti:
                    errori.append(f"{f.name} {p.get('id')}: mancano {mancanti}")
                    continue
                if p["id"] in visti:
                    errori.append(f"{f.name}: id doppio {p['id']}")
                    continue
                if p["skill"] not in skill_valide:
                    errori.append(f"{f.name} {p['id']}: skill sconosciuta {p['skill']}")
                    continue
                visti.add(p["id"])
                pagine.append({**p, "area": area["id"]})
        except (ValueError, KeyError, TypeError) as e:
            errori.append(f"{f.name}: file non valido ({e!r})")

    aggiungi_schemi(pagine, errori)
    file_copertine = RADICE / "src" / "copertine.json"
    copertine = json.loads(file_copertine.read_text(encoding="utf-8")) if file_copertine.exists() else {}
    for p in pagine:
        if p["id"] in copertine:
            p["libro"] = {**p["libro"], "cover": copertine[p["id"]]}
    testo = json.dumps({"aree": list(aree.values()), "pagine": pagine}, ensure_ascii=False)
    USCITA.write_text(f"window.PAGINE_DATI = {testo};\n", encoding="utf-8")

    for p in pagine:
        parole = len(" ".join(p["paragrafi"]).split())
        if parole < 280:
            errori.append(f"{p['id']}: pagina corta ({parole} parole)")

    print(f"{len(pagine)} pagine, {len(aree)} aree -> {USCITA.relative_to(RADICE)}")
    for e in errori:
        print("ATTENZIONE", e)
    return 1 if errori else 0


if __name__ == "__main__":
    sys.exit(main())
