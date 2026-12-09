"""Raccolta automatica (mattina e sera): nuovi video, citazioni e libri, senza doppioni.

Memoria: dati/archivio.json (tutto cio' che e' stato trovato) e dati/stato.json (dove era arrivata).
Uscita: src/nuovi.js. Nessuna IA e nessun costo: i testi sono presi com'e' dalle fonti.
"""
import datetime
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from fonti_raccolta import ARGOMENTI, AREA_DI, AUTORI, CANALI, PAROLE, TEMI, TITOLI_NO

RADICE = pathlib.Path(__file__).parent
ARCHIVIO = RADICE / "dati" / "archivio.json"
STATO = RADICE / "dati" / "stato.json"
USCITA = RADICE / "src" / "nuovi.js"
AGENTE = {"User-Agent": "pagina-raccolta/1.0"}

CITAZIONI_PER_SKILL = 4  # a ogni giro
LIBRI_PER_SKILL = 4
VIDEO_PER_GIRO = 40

NON_ADATTE = re.compile(
    r"suicid|uccid|ammazz|stupr|sesso|sessual|puttan|negr[io]|ebre|razz[ae]\b|droga|cadaver|sangue", re.I
)


def scarica(url: str) -> bytes:
    for tentativo in range(3):
        try:
            time.sleep(2.5 if "wikiquote" in url else 0.3)  # Wikiquote rifiuta le richieste ravvicinate
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=30) as r:
                return r.read()
        except OSError as errore:
            ultimo = errore
            time.sleep(15 * (tentativo + 1) if getattr(errore, "code", 0) == 429 else 3 * (tentativo + 1))
    raise OSError(f"{url}: {ultimo}")


def chiave(testo: str) -> str:
    return re.sub(r"\W+", "", testo.lower())


def leggi_js(file: pathlib.Path):
    """Legge un file `window.X = {...};` gia' generato."""
    if not file.exists():
        return None
    testo = file.read_text(encoding="utf-8")
    return json.loads(testo[testo.index("=") + 1 :].strip().rstrip(";"))


# ---------- video ----------
class _SenzaRimando(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *argomenti):
        return None


def e_verticale(codice: str) -> bool:
    """Gli Shorts rispondono alla loro pagina; i video normali rimandano altrove."""
    try:
        richiesta = urllib.request.Request(f"https://www.youtube.com/shorts/{codice}", headers={**AGENTE, "Cookie": "SOCS=CAI"}, method="HEAD")
        with urllib.request.build_opener(_SenzaRimando).open(richiesta, timeout=15) as r:
            return r.status == 200
    except OSError:
        return False


def skill_del_video(titolo: str, predefinita):
    for skill, parole in PAROLE.items():
        if re.search(rf"\b(?:{parole})\b", titolo, re.I):
            return skill
    return predefinita


def nuovi_video(noti: set, avvisi: list) -> list:
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
    per_canale = []
    for canale, (nome, predefinita) in CANALI.items():
        try:
            radice = ET.fromstring(scarica(f"https://www.youtube.com/feeds/videos.xml?channel_id={canale}"))
        except (OSError, ET.ParseError) as e:
            avvisi.append(f"canale {nome}: {e}")
            continue
        trovati = []
        for voce in radice.findall("a:entry", ns):
            codice = voce.findtext("yt:videoId", "", ns)
            titolo = voce.findtext("a:title", "", ns)
            skill = skill_del_video(titolo, predefinita)
            if codice and skill and codice not in noti and not re.search(TITOLI_NO, titolo, re.I):
                noti.add(codice)
                trovati.append({"id": codice, "titolo": titolo, "canale": nome,
                                "area": AREA_DI[skill], "skill": skill})
        per_canale.append(trovati)
    # a turno tra i canali, cosi' uno solo non occupa il giro
    mescolati = []
    while any(per_canale):
        mescolati += [elenco.pop(0) for elenco in per_canale if elenco]
    return [{**v, "verticale": e_verticale(v["id"])} for v in mescolati[:VIDEO_PER_GIRO]]


# ---------- citazioni ----------
def pulisci_wiki(riga: str) -> str:
    riga = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", riga)
    riga = re.sub(r"\{\{[^{}]*\}\}", "", riga)
    riga = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", riga)
    riga = re.sub(r"<br\s*/?>", " ", riga)
    riga = re.sub(r"<[^>]+>|'{2,}", "", riga)
    return re.sub(r"\s+", " ", riga.replace("&nbsp;", " ")).strip()


def citazioni_della_pagina(tema: str) -> list:
    url = "https://it.wikiquote.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "parse", "page": tema, "prop": "wikitext", "format": "json", "redirects": 1}
    )
    testo = json.loads(scarica(url)).get("parse", {}).get("wikitext", {}).get("*", "")
    fuori, salta = [], False
    for riga in testo.splitlines():
        if riga.startswith("=="):
            salta = bool(re.search(r"proverbi|attribuit|errat|correlat|progetti|note|bibliograf|film|canzon", riga, re.I))
            continue
        if salta or not riga.startswith("*") or riga.startswith("**") or riga.startswith("*''"):
            continue
        # serve l'autore, tra parentesi a fine riga e con collegamento
        m = re.match(r"\*\s*(.+?)\s*\(\s*(?:'')?\[\[(?:[^\]|]*\|)?([^\]]+)\]\][^()]*(?:\([^()]*\))?[^()]*\)\s*\.?\s*$", riga)
        if not m:
            continue
        frase, autore = pulisci_wiki(m.group(1)).strip('«»"“” '), pulisci_wiki(m.group(2))
        if 30 <= len(frase) <= 220 and not NON_ADATTE.search(frase) and autore in AUTORI \
                and not re.search(r"[\[\]{}|=]", frase + autore):
            fuori.append({"testo": frase, "originale": frase, "autore": autore,
                          "url": "https://it.wikiquote.org/wiki/" + urllib.parse.quote(tema)})
    return fuori


def nuove_citazioni(note: set, stato: dict, avvisi: list) -> list:
    fuori = []
    for skill, temi in TEMI.items():
        presi = 0
        turno = stato.get("temi:" + skill, 0) % len(temi)
        stato["temi:" + skill] = turno + 1
        for tema in temi[turno:] + temi[:turno]:
            if presi >= CITAZIONI_PER_SKILL:
                break
            try:
                elenco = citazioni_della_pagina(tema)
            except (OSError, ValueError) as e:
                avvisi.append(f"tema {tema}: {e}")
                continue
            for c in elenco:
                k = chiave(c["testo"])
                if k not in note and presi < CITAZIONI_PER_SKILL:
                    note.add(k)
                    fuori.append({**c, "area": AREA_DI[skill], "skill": skill})
                    presi += 1
    return fuori


# ---------- libri ----------
def libro_adatto(d: dict) -> bool:
    argomenti = " ".join(d.get("subject", [])[:40]).lower()
    return bool(
        d.get("cover_i") and d.get("author_name") and d.get("edition_count", 0) >= 3
        and len(d.get("title", "")) < 90 and not re.search(r"juvenile|fiction|children's", argomenti)
    )


def nuovi_libri(noti: set, stato: dict, avvisi: list) -> list:
    fuori = []
    for skill, argomenti in ARGOMENTI.items():
        presi = 0
        for argomento in argomenti:
            for _ in range(4):  # al massimo 4 pagine di risultati a giro
                if presi >= LIBRI_PER_SKILL:
                    break
                inizio = stato.get(argomento, 0)
                url = "https://openlibrary.org/search.json?" + urllib.parse.urlencode({
                    "q": f'subject:"{argomento}" language:(eng OR ita)', "offset": inizio, "limit": 50,
                    "fields": "key,title,author_name,first_publish_year,cover_i,edition_count,subject",
                })
                try:
                    documenti = json.loads(scarica(url)).get("docs", [])
                except (OSError, ValueError) as e:
                    avvisi.append(f"libri {argomento}: {e}")
                    break
                if not documenti:
                    break
                letti = 0
                for d in documenti:
                    if presi >= LIBRI_PER_SKILL:
                        break
                    letti += 1
                    if not libro_adatto(d):
                        continue
                    k = chiave(d["title"].split(":")[0] + d["author_name"][0].split()[-1])
                    if k in noti:
                        continue
                    noti.add(k)
                    fuori.append({"titolo": d["title"], "autore": d["author_name"][0],
                                  "anno": d.get("first_publish_year"), "area": AREA_DI[skill], "skill": skill,
                                  "livello": 2, "famoso": d["edition_count"] >= 15, "nota": "",
                                  "ol": d["key"], "cover": d["cover_i"]})
                    presi += 1
                stato[argomento] = inizio + letti
    return fuori


def main() -> int:
    # Se l'archivio esiste ma e' rovinato ci si ferma: meglio un giro saltato che la memoria persa.
    archivio = json.loads(ARCHIVIO.read_text(encoding="utf-8")) if ARCHIVIO.exists() else \
        {"citazioni": [], "video": [], "libri": []}
    stato = json.loads(STATO.read_text(encoding="utf-8")) if STATO.exists() else {}
    base = leggi_js(RADICE / "src" / "brain.js") or {"citazioni": [], "video": []}
    biblioteca = leggi_js(RADICE / "src" / "biblioteca.js") or []

    video_noti = {v["id"] for v in base["video"] + archivio["video"]}
    citazioni_note = {chiave(c["testo"]) for c in base["citazioni"] + archivio["citazioni"]}
    libri_noti = {chiave(b["titolo"].split(":")[0] + b["autore"].split()[-1]) for b in biblioteca + archivio["libri"]}

    adesso = datetime.datetime.now().strftime("%Y-%m-%dT%H:%M")
    avvisi: list = []
    trovati = {
        "video": nuovi_video(video_noti, avvisi),
        "citazioni": nuove_citazioni(citazioni_note, stato, avvisi),
        "libri": nuovi_libri(libri_noti, stato, avvisi),
    }
    for tipo, elenco in trovati.items():
        archivio[tipo] += [{**x, "quando": adesso} for x in elenco]

    ARCHIVIO.parent.mkdir(exist_ok=True)
    for file, dati in ((ARCHIVIO, archivio), (STATO, stato)):
        provvisorio = file.with_suffix(".tmp")
        provvisorio.write_text(json.dumps(dati, ensure_ascii=False, indent=0), encoding="utf-8")
        provvisorio.replace(file)
    USCITA.write_text(
        "window.NUOVI = " + json.dumps({"aggiornato": adesso, **archivio}, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )

    riga = f"{adesso}  +{len(trovati['video'])} video, +{len(trovati['citazioni'])} citazioni, " \
           f"+{len(trovati['libri'])} libri (in memoria: {len(archivio['video'])}/" \
           f"{len(archivio['citazioni'])}/{len(archivio['libri'])}); avvisi {len(avvisi)}"
    print(riga)
    for a in avvisi[:10]:
        print("  !", a)
    with (ARCHIVIO.parent / "registro.txt").open("a", encoding="utf-8") as registro:
        registro.write(riga + "\n")
    # fallimento vero solo se nessuna fonte ha risposto
    return 1 if avvisi and not any(trovati.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
