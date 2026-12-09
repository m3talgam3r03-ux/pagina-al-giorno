"""Controlla citazioni e video di src/brain-dati/*.json e scrive src/brain.js.

- Citazione: il testo "originale" deve comparire nella pagina di Wikiquote indicata.
- Video: YouTube (oEmbed) deve riconoscerlo e permettere l'incorporamento; titolo e canale vengono da li'.
"""
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

from raccogli import e_verticale
from verifica_catalogo import AGENTE, pulisci

RADICE = pathlib.Path(__file__).parent
USCITA = RADICE / "src" / "brain.js"
pagine_lette = {}


def scarica_json(url: str):
    for tentativo in range(3):
        try:
            time.sleep(2.5 if "wikiquote" in url else 0.2)
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403, 404):
                return None
            time.sleep(15 * (tentativo + 1) if e.code == 429 else 3 * (tentativo + 1))
        except (OSError, ValueError):
            time.sleep(3 * (tentativo + 1))
    return None


def testo_wikiquote(url: str) -> str:
    """Testo (ripulito) di una pagina di Wikiquote; stringa vuota se non esiste."""
    parti = urllib.parse.urlparse(url)
    if not re.fullmatch(r"[a-z]{2}\.wikiquote\.org", parti.netloc) or not parti.path.startswith("/wiki/"):
        return ""
    if url not in pagine_lette:
        titolo = urllib.parse.unquote(parti.path[len("/wiki/"):])
        dati = scarica_json(
            f"https://{parti.netloc}/w/api.php?"
            + urllib.parse.urlencode({"action": "parse", "page": titolo, "prop": "wikitext", "format": "json", "redirects": 1})
        )
        grezzo = (dati or {}).get("parse", {}).get("wikitext", {}).get("*", "")
        grezzo = re.sub(r"<ref[^>]*>.*?</ref>|<[^>]+>", " ", grezzo, flags=re.S)
        grezzo = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", grezzo)
        pagine_lette[url] = pulisci(grezzo)
    return pagine_lette[url]


def main() -> int:
    citazioni, video, scartati, visti = [], [], [], set()
    for f in sorted((RADICE / "src" / "brain-dati").glob("*.json")):
        try:
            dati = json.loads(f.read_text(encoding="utf-8-sig"))
        except ValueError as e:
            scartati.append(f"{f.name}: JSON non valido {e}")
            continue
        for c in dati.get("citazioni", []):
            cercato = pulisci(c.get("originale", ""))
            if len(cercato) < 15 or cercato in visti:
                continue
            visti.add(cercato)
            if cercato in testo_wikiquote(c.get("url", "")):
                citazioni.append({k: c.get(k, "") for k in ("testo", "originale", "autore", "url", "area", "skill")})
            else:
                scartati.append(f"citazione non trovata: {c.get('autore')}: {c.get('originale')}")
        for v in dati.get("video", []):
            codice = v.get("id", "")
            if not re.fullmatch(r"[A-Za-z0-9_-]{11}", codice) or codice in visti:
                continue
            visti.add(codice)
            info = scarica_json(
                "https://www.youtube.com/oembed?"
                + urllib.parse.urlencode({"url": f"https://www.youtube.com/watch?v={codice}", "format": "json"})
            )
            if info:
                video.append({"id": codice, "titolo": info["title"], "canale": info["author_name"],
                              "area": v.get("area", ""), "skill": v.get("skill", ""), "verticale": e_verticale(codice)})
            else:
                scartati.append(f"video non disponibile: {codice} {v.get('titolo', '')}")

    USCITA.write_text(
        "window.BRAIN = " + json.dumps({"citazioni": citazioni, "video": video}, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    (RADICE / "team" / "brain-scartati.txt").write_text("\n".join(scartati), encoding="utf-8")
    print(f"BRAIN: {len(citazioni)} citazioni, {len(video)} video; scartati {len(scartati)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
