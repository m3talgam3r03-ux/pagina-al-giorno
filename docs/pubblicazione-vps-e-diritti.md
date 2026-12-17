# Pubblicazione su VPS, diritti d'autore e costi

(Appunti tecnici, non consulenza legale. Prima del lancio a 500-1500 persone: far rileggere "Note legali" e "Privacy" a un avvocato.)

## 1. Diritti d'autore: cosa si può mostrare

| Cosa | Come lo facciamo | Rischio | Cosa serve |
|---|---|---|---|
| Pagine di lettura (81 e crescono) | Testo scritto con parole nostre, niente passi copiati o tradotti, niente virgolettati attribuiti all'autore (regola in `docs/contratto.md`) | Basso se restano "ispirate a", con esercizi ed esempi propri. Sale se diventano il riassunto capitolo per capitolo | Rilettura a campione; titolo libro + autore sempre indicati; mai testo lungo del libro |
| Citazioni (feed "Brain") | Frasi brevi da Wikiquote, con autore e link | Basso per frasi brevi. Wikiquote è CC BY-SA 4.0: serve il credito | Mostrare "Fonte: Wikiquote" col link e una riga di licenza nelle Note legali |
| Video | Solo player incorporato di YouTube, mai scaricati né copiati | Basso (è l'uso previsto da YouTube) | Niente download; se il video sparisce, sparisce dall'app (il raccoglitore lo controlla) |
| Copertine | Caricate da Open Library, non salvate da noi | Medio-basso: sono immagini degli editori, usate per riconoscere il libro | Link alla scheda del libro; se arriva una richiesta di rimozione, si toglie |
| Soldi | App gratuita | Sale se ci sono pubblicità o abbonamenti | Decidere prima del lancio |

## 2. Privacy (GDPR)
Con account veri e il questionario (interessi su salute e sport) ci sono dati personali di persone in Italia/UE:
informativa, consenso, cancellazione dell'account, server in UE, solo i dati necessari.

## 3. Cosa gira sulla VPS
1. **Sito + account**: file statici + piccolo server (login, salvataggi, questionario) + database. (Da costruire: oggi i dati stanno solo nel telefono.)
2. **Raccoglitore** (`raccogli.py`): cron mattina e sera, gratuito.
3. **Scrittore di pagine con AI**: l'unica parte con costo a consumo.

## 4. Costi
- VPS: già pagata (chiedere scadenza e rinnovo). 1500 account sono pochi: bastano 1 CPU / 2 GB.
- Video: li serve YouTube, non pesano sulla VPS.
- Dominio: circa 10-20 EUR/anno (da verificare).
- HTTPS: gratis (Let's Encrypt).
- Email per reset password: piani gratuiti da qualche centinaio al giorno; si può anche evitare.
- Backup: snapshot della VPS o pochi EUR/mese.
- Scrittore di pagine: a consumo (API) oppure da abbonamento Claude. Da misurare sulle prime esecuzioni e mettere un tetto.

## 5. Passi
1. Dati VPS (fornitore, CPU/RAM, sistema, dominio). Nessuna password in chat: si usa uno script che lanci tu.
2. Server account + Docker + HTTPS.
3. Note legali, Privacy, credito Wikiquote.
4. Beta con 30-50 persone, poi apertura.

## Nota sul test dell'agente (9/12/2026)
L'attività cloud "Pagina al giorno: 4 pagine nuove" non ha scritto pagine: l'ambiente "Default" non apre i siti web (errore di rete).
Disattivata finché non si sceglie: rete aperta nell'ambiente cloud oppure scrittore sulla VPS.
