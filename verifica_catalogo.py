"""Verifica su Open Library i libri di src/catalogo/*.json e scrive src/biblioteca.js.

Un libro entra nella biblioteca solo se il catalogo ha un'opera con titolo e autore corrispondenti.
I risultati sono tenuti in team/openlibrary-cache.json, quindi rilanciare costa solo i libri nuovi.
"""
import concurrent.futures
import difflib
import json
import pathlib
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

RADICE = pathlib.Path(__file__).parent
CACHE = RADICE / "team" / "openlibrary-cache.json"
USCITA = RADICE / "src" / "biblioteca.js"
AGENTE = {"User-Agent": "pagina-catalogo/1.0"}


def pulisci(testo: str) -> str:
    testo = unicodedata.normalize("NFKD", testo).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", testo.lower()).split())


def titolo_corto(titolo: str) -> str:
    return re.split(r"[:(?]| - ", titolo)[0].strip() or titolo


def cognome(autore: str) -> str:
    primo = re.split(r",| e | and |&", autore)[0]
    parole = [p for p in pulisci(primo).split() if p not in ("jr", "sr", "phd", "md", "iii", "ii")]
    return parole[-1] if parole else ""


def chiedi(parametri: dict) -> list:
    url = "https://openlibrary.org/search.json?" + urllib.parse.urlencode(
        {**parametri, "fields": "key,title,author_name,first_publish_year,cover_i", "limit": 5}
    )
    for tentativo in range(4):
        try:
            time.sleep(0.35)
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=30) as r:
                return json.load(r).get("docs", [])
        except (OSError, ValueError):
            time.sleep(3 * (tentativo + 1))
    raise OSError("Open Library non risponde")


def corrisponde(doc: dict, titolo: str, autore: str) -> bool:
    a, b = pulisci(titolo_corto(titolo)), pulisci(titolo_corto(doc.get("title", "")))
    if not a or not b:
        return False
    simile = difflib.SequenceMatcher(None, a, b).ratio() >= 0.87 or a.startswith(b + " ") or b.startswith(a + " ")
    autori = pulisci(" ".join(doc.get("author_name", []))).split()
    return simile and cognome(autore) in autori


def cerca(libro: dict):
    titolo, autore = libro["titolo"], libro["autore"]
    for parametri in (
        {"title": titolo_corto(titolo), "author": cognome(autore)},
        {"q": f"{titolo_corto(titolo)} {cognome(autore)}"},
    ):
        for doc in chiedi(parametri):
            if corrisponde(doc, titolo, autore):
                return {"ol": doc["key"], "anno": doc.get("first_publish_year"), "cover": doc.get("cover_i")}
    return None


def main() -> int:
    libri, visti, errori = [], set(), []
    for f in sorted((RADICE / "src" / "catalogo").glob("*.json")):
        try:
            dati = json.loads(f.read_text(encoding="utf-8-sig"))
            for libro in dati["libri"]:
                chiave = pulisci(titolo_corto(libro["titolo"])) + "|" + cognome(libro["autore"])
                if chiave not in visti:
                    visti.add(chiave)
                    libri.append({**libro, "area": dati["area"], "skill": dati["skill"], "chiave": chiave})
        except (ValueError, KeyError, TypeError) as e:
            errori.append(f"{f.name}: {e!r}")

    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    da_fare = [x for x in libri if x["chiave"] not in cache]
    print(f"{len(libri)} libri diversi, {len(da_fare)} da controllare", flush=True)

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as gruppo:
        lavori = {gruppo.submit(cerca, x): x for x in da_fare}
        for n, lavoro in enumerate(concurrent.futures.as_completed(lavori), 1):
            try:
                cache[lavori[lavoro]["chiave"]] = lavoro.result()
            except OSError as e:
                errori.append(f"{lavori[lavoro]['titolo']}: {e}")
            if n % 50 == 0 or n == len(da_fare):
                CACHE.write_text(json.dumps(cache), encoding="utf-8")
                print(f"  controllati {n}/{len(da_fare)}", flush=True)

    buoni, mancanti = [], []
    for x in libri:
        trovato = cache.get(x["chiave"])
        if not trovato:
            mancanti.append(f"{x['skill']}: {x['titolo']} - {x['autore']}")
            continue
        anno, anno_ol = x.get("anno"), trovato["anno"]
        # L'anno si mostra solo se le due fonti concordano.
        concorde = isinstance(anno, int) and isinstance(anno_ol, int) and abs(anno - anno_ol) <= 1
        buoni.append({
            "titolo": x["titolo"], "autore": x["autore"], "anno": anno if concorde else None,
            "area": x["area"], "skill": x["skill"], "livello": x.get("livello", 1),
            "famoso": bool(x.get("famoso")), "nota": x.get("cosa_impari", ""),
            "ol": trovato["ol"], "cover": trovato["cover"],
        })

    USCITA.write_text(f"window.BIBLIOTECA = {json.dumps(buoni, ensure_ascii=False)};\n", encoding="utf-8")
    (RADICE / "team" / "libri-non-trovati.txt").write_text("\n".join(mancanti), encoding="utf-8")
    famosi = sum(b["famoso"] for b in buoni)
    print(f"IN BIBLIOTECA: {len(buoni)} ({famosi} famosi, {len(buoni) - famosi} meno noti); scartati {len(mancanti)}")
    for e in errori:
        print("ATTENZIONE", e)
    return 0


if __name__ == "__main__":
    sys.exit(main())
