# Contratto dei contenuti (vale per chi scrive le pagine e per chi scrive l'app)

## Aree e skill (id fissi)
| area (id) | nome | skill (id) |
|---|---|---|
| business | Business e soldi | vendita, negoziazione, marketing, finanza-personale |
| crescita | Crescita personale | abitudini, concentrazione, comunicazione, gestione-emozioni |
| salute | Salute | sonno, alimentazione, stress, longevita |
| sport | Sport | forza, resistenza, mentalita-atleta, recupero |

## File: `src/contenuti/<area>.json` (UTF-8, JSON valido)
```json
{
  "area": {"id": "business", "nome": "Business e soldi"},
  "skills": [{"id": "vendita", "nome": "Vendita", "descrizione": "una riga"}],
  "pagine": [
    {
      "id": "business-vendita-1",
      "skill": "vendita",
      "livello": 1,
      "titolo": "titolo breve e concreto",
      "libro": {"titolo": "Titolo originale", "autore": "Nome Cognome", "anno": 1984},
      "paragrafi": ["...", "...", "..."],
      "azione": "una cosa precisa da fare oggi",
      "approfondimento": {
        "paragrafi": ["...", "..."],
        "domande": ["domanda per riflettere", "..."],
        "limiti": "dove l'idea e' debole, contestata o non vale"
      },
      "fonti": [{"titolo": "...", "url": "https://..."}]
    }
  ]
}
```
- `livello`: 1 = base, 2 = intermedio, 3 = avanzato.
- `paragrafi`: la "pagina" da leggere, 350-450 parole in totale, 4-6 paragrafi.
- `approfondimento.paragrafi`: 180-260 parole in piu' (meccanismo, esempio concreto, esercizio di 7 giorni).
- Ogni pagina e' di un libro diverso (nessun libro ripetuto nella stessa area).

## Regole dei testi
- Italiano naturale e diretto, si da' del "tu". Niente frasi da motivatore, niente emoji.
- Testo ORIGINALE: spieghi con parole tue le idee del libro. Mai copiare o tradurre passi del libro.
- Niente citazioni tra virgolette attribuite all'autore (rischio di inventarle).
- Ogni affermazione sul contenuto del libro va verificata con una ricerca; `fonti` ha solo URL aperti davvero (1-3).
- Numeri e studi solo se verificati. Se un risultato non e' stato replicato o e' contestato, dirlo in `limiti`.
- Salute e sport: nessuna diagnosi, dosaggio o promessa; indicare quando sentire un medico se serve.

## Dati letti dall'app
`python genera.py` valida i JSON e scrive `src/contenuti.js`:
`window.PAGINE_DATI = { aree: [{id, nome, skills: [{id, nome, descrizione}]}], pagine: [ {...pagina, area: "business"} ] };`
L'app non deve assumere quante pagine ci sono: aggiungere un file o una pagina e rilanciare `genera.py` deve bastare.

## Schemi: `src/schemi/<area>-<skill>.json` (mappa concettuale e grafico di 3 pagine)
```json
{"schemi": [{
  "id": "sport-resistenza-1",
  "mappa": {
    "centro": "Corri piano",
    "rami": [{"nome": "Perche'", "punti": ["Meno fatica", "Piu' volume"]}]
  },
  "grafico": {
    "tipo": "ciambella",
    "titolo": "Come dividere il tempo di corsa",
    "unita": "%",
    "voci": [{"etichetta": "Facile", "valore": 80}, {"etichetta": "Impegnativo", "valore": 20}],
    "dal_testo": "circa l'ottanta per cento del tempo di corsa a bassa intensita'"
  }
}]}
```
- `mappa` (sempre): `centro` max 4 parole; 3 o 4 `rami`; `nome` max 3 parole; 2 o 3 `punti` per ramo, max 6 parole. Parole semplici, niente sigle non spiegate.
- `grafico` (solo se aiuta davvero, altrimenti ometti il campo):
  - `barre`: confronto tra quantita' della stessa unita'; `ciambella`: parti di un intero (somma 100); entrambi con `voci[].valore` numerico.
  - `passi`: sequenza o ciclo in ordine; `voci[]` ha solo `etichetta` (3-6 passi, max 6 parole).
  - `dal_testo`: pezzo copiato IDENTICO da `paragrafi`, `azione` o `approfondimento.paragrafi` della pagina, che giustifica i dati. Mai numeri che non stanno nella pagina.
