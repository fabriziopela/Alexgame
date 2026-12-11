# Alex the Miner — Miniera sotterranea nel livello 3 (design breve)

Data: 2026-12-11 · Stato: approvato · Estende i design precedenti

**Intento.** Dare al livello 3 (Ingresso della Miniera) un momento memorabile: a metà livello si
cade per forza in una fossa che porta a una piccola miniera piena d'oro, poi si risale e si
prosegue. È una ricompensa e un cambio di ritmo.

**Decisioni del committente**
- Fossa obbligata verso metà del livello 3; sotto, una miniera non troppo grande con **10 blocchi
  d'oro** in posizioni casuali; alla fine una salita che riporta al resto del livello.
- **Dopo il primo completamento del livello 3, l'oro della miniera non si genera più.**

**Proposte approvate**
- Ogni blocco d'oro vale 3–5 monete (come le venature attuali): ~40 monete in più.
- Posizioni dell'oro diverse a ogni partita, solo su sporgenze di roccia e sul soffitto della
  miniera, sempre raggiungibili (anche con un salto) e mai a bloccare il percorso.
- Miniera lunga ~26 blocchi e alta 5, buia, con lanterne e 2–3 pipistrelli; uscita con gradini facili (≤ 2).
- La caduta nella fossa non toglie cuori; oltre la fossa la superficie è chiusa da roccia indistruttibile.
- Livello 3 ricalibrato per restare intorno ai 2 minuti.

**Scelte mie (segnalate)**
- Il tesoro si spegne con un segno dedicato nel salvataggio (`treasures`), impostato alla prima
  vittoria nel livello 3 dopo l'aggiornamento: chi aveva già finito il livello 3 trova il tesoro una volta.
- Le monete prese in tentativi falliti prima del completamento restano (regola esistente).
- L'oro della miniera non rientra nel conteggio delle 20–30 monete nascoste del livello.

**Approcci.** Unico sensato: un segmento speciale del generatore (`mineDescent`) nel livello 3,
verificato dal validatore come il resto del percorso; l'oro viene piazzato all'avvio della
partita su posizioni candidate calcolate dal generatore. Un livello disegnato a mano o una scena
separata perderebbero le verifiche automatiche e complicherebbero salvataggi e telecamera.

**Non-obiettivi.** Miniere negli altri livelli; mappe o indicatori del tesoro.

**Verifica.** Test: struttura della miniera (fossa, chiusura in superficie, altezza 5, gradini ≤ 2,
pipistrelli), completabilità, 10 ori da 3–5 su posizioni valide e diverse tra partite, nessun oro
dopo il completamento, segno salvato solo in caso di vittoria; bilanciamento; screenshot della miniera.
Versione 0.12.0-beta.
