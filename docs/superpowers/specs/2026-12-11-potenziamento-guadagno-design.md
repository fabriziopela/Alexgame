# Alex the Miner — Potenziamento "Guadagno" (design breve)

Data: 2026-12-11 · Stato: approvato · Estende: `2026-12-08-negozio-mostri-trappole-design.md`

**Intento.** Un quarto potenziamento nel negozio che aumenta le monete guadagnate, per dare
un obiettivo di lungo periodo e rendere più rapido il progresso di chi gioca spesso.

**Decisioni del committente**
- 5 livelli: +10% (40 🪙), +20% (120), +35% (300), +50% (600), +75% (1.000).
- Si compra in ordine, come gli altri potenziamenti.

**Proposte approvate**
- L'aumento vale su tutte le monete del tentativo (blocchi + punteggio).
- Calcolo a fine tentativo: `totale = floor((blocchi + punteggio) × (1 + %/100))`.
- Durante la partita il contatore mostra le monete raccolte; il bonus si aggiunge all'accredito.
- Risultato: "Monete guadagnate: T (B dai blocchi + P dal punteggio + X bonus guadagno)".
- Salvataggi esistenti: "Guadagno" a livello 0; livello massimo 5 (gli altri restano a 3).
- Negozio: quarta scheda con 5 indicatori; 4 colonne, 2×2 su schermi stretti.
- Versione 0.11.0-beta.

**Approcci.** Unico sensato: aggiungere la voce alla tabella `UPGRADES` e applicare la
percentuale in `bankAttempt`. Un sistema separato duplicherebbe acquisti e salvataggi.

**Non-obiettivi.** Nessun cambiamento al punteggio, ai prezzi esistenti o al numero di monete nascoste.

**Stima.** Una partita completa passa da ~390 a ~430 monete (liv. 1) fino a ~680 (liv. 5);
tutti i potenziamenti (4.190 🪙) in ~8–9 partite complete.

**Verifica.** Test su prezzi, massimo 5, calcolo con arrotondamento, salvataggi, risultato;
test del negozio nel browser esteso alla nuova scheda.
