# Alex the Miner — Negozio, monete, nuovi mostri e trappole mobili

Data: 2026-12-08 · Stato: in approvazione · Si basa su: `2026-11-26-alex-the-miner-design.md`

## 1. Intento

Dare al prototipo un **motivo per rigiocare** e più varietà, così che dimostri meglio il
potenziale del gioco a clienti e investitori:
- un **negozio** nella schermata iniziale dove si migliorano piccone, invincibilità e
  piccone-boomerang con le **monete** guadagnate giocando;
- **più tipi di mostri**, con difficoltà che cresce con il livello;
- **trappole in movimento** (massi che cadono, ghigliottine e simili).

## 2. Obiettivi, non-obiettivi, anti-obiettivi

**Obiettivi**
- Tre potenziamenti, ciascuno dal livello 0 al 3, con i prezzi e gli effetti decisi dal committente (§5).
- Monete da punteggio (1 ogni 200 punti) e monete nascoste nei blocchi, salvate sul dispositivo.
- 5 nuovi mostri + variante "élite" dello zombie, introdotti gradualmente.
- 7 tipi di trappole mobili, introdotti gradualmente.
- Ogni livello resta completabile (validatore) e dura ~2 minuti per un giocatore medio senza potenziamenti.

**Non-obiettivi**
- Acquisti con denaro reale, monete su server, account.
- Nuovi livelli oltre i 10 esistenti.
- Vendita/rimborso dei potenziamenti.

**Anti-obiettivi**
- Trappole o mostri "ingiusti": ogni pericolo deve essere visibile e avvisare prima di colpire.
- Elementi riconoscibili di altri giochi (nessuno scheletro arciere, slime o creature note di Minecraft).
- Calo di fluidità su telefoni medi.

## 3. Vincoli

- Stessi vincoli del progetto base (statico, offline, Three.js incluso, < 2 MB, iOS 16+/Android 10+).
- La logica nuova (economia, potenziamenti, mostri, trappole) resta senza dipendenze dal DOM e testata in Node.
- I salvataggi esistenti dei tester devono continuare a funzionare (campi nuovi con valori iniziali).
- Versione: `0.10.0-beta` (e `CACHE` del service worker allineata).

## 4. Approcci considerati

| Approccio | Pro | Contro | Esito |
|---|---|---|---|
| **A. Estendere il motore**: nuovi segmenti del generatore, nuove entità, tabella dati dei potenziamenti | mantiene validatore, bot e test di bilanciamento; prezzi ed effetti in un punto | — | **Scelto** (unico sensato) |
| B. Trappole e mostri piazzati a mano per livello | controllo puntuale | perde le garanzie automatiche, bilanciamento lento | scartato |
| C. Economia su server | dati centralizzati | contrasta con offline e assenza di account | scartato |

## 5. Decisioni del committente

**Monete**
- 1 moneta ogni **200 punti** fatti nel livello.
- Monete anche **nascoste nei blocchi** da rompere.
- Le monete raccolte **si tengono anche se il livello è perso**.

**Potenziamenti** (tutti partono dal livello 0)

| | Livello 1 | Livello 2 | Livello 3 |
|---|---|---|---|
| **Piccone** | 50 🪙 — i blocchi di pietra si rompono con un colpo | 200 🪙 — raggio del colpo da 1 a 2 blocchi | 500 🪙 — tutti i mostri muoiono con un colpo |
| **Invincibilità** | 30 🪙 — durata da 5 a 10 s | 300 🪙 — durata da 10 a 15 s | 500 🪙 — ogni blocco che ostacola Alex viene distrutto |
| **Piccone-boomerang** | 50 🪙 — gittata +50% | 200 🪙 — i picconi lanciati diventano due | 300 🪙 — il ritorno è più veloce |

- I livelli si comprano in ordine (1 → 2 → 3).
- Mostri e trappole proposti (§6.4, §6.5) approvati così come presentati.

## 6. Progetto

### 6.1 Economia delle monete
- `save.coins` (intero) e `save.upgrades = { pickaxe, star, boomerang }` (0–3).
- Durante il tentativo: `session.coins` conta le monete raccolte dai blocchi.
- **Fine tentativo** (vittoria, sconfitta, "Ricomincia" o uscita verso "Livelli"):
  `guadagno = session.coins + floor(punteggio / 200)`, sommato a `save.coins` e salvato.
  Il punteggio usato è quello del momento (il bonus tempo c'è solo in caso di vittoria).
  Ogni tentativo viene accreditato una sola volta.
- **Monete nascoste** (assegnate dal generatore, deterministiche per livello):
  - blocchi dei muri da scavare e piedistalli: 1 moneta con probabilità 1/6; casse 1/3;
  - **venature d'oro** (nuovo blocco `GOLD`, rompibile, 2 colpi, aspetto con pagliuzze dorate): 3–5 monete, ~3 per livello;
  - obiettivo **20–30 monete nascoste per livello** (verificato da un test).
- Le monete escono dal blocco con un piccolo salto e vengono raccolte da sole (effetto calamita).
- Stima: una partita completa ≈ 160 monete da punteggio + ~250 nascoste → tutti i potenziamenti (2.130 🪙) in ~5–6 partite.

### 6.2 Effetti dei potenziamenti (tabella unica `src/game/upgrades.js`)
- **Piccone 1**: i blocchi a 2 colpi (pietra, arenaria, mattoni, oro) si rompono con 1 colpo.
- **Piccone 2**: il colpo raggiunge le colonne a 1 e 2 blocchi davanti (altezza invariata: piedi→sopra la testa); il riquadro che colpisce i nemici si allunga di conseguenza.
- **Piccone 3**: qualunque mostro colpito dal piccone (colpo o boomerang) muore subito.
- **Invincibilità 1/2**: durata 10 s / 15 s.
- **Invincibilità 3**: durante l'invincibilità, i blocchi **rompibili** che toccano Alex (davanti, sopra la testa) vengono distrutti al contatto; quelli indistruttibili (roccia, soffitti, piattaforme sospese) restano.
- **Boomerang 1**: gittata 7 → 10,5 blocchi.
- **Boomerang 2**: a ogni lancio partono **due** picconi: uno dritto, uno in diagonale verso l'alto (~25°); il lancio successivo è possibile quando sono rientrati entrambi.
- **Boomerang 3**: velocità di ritorno ×1,6.
- Il power-up boomerang continua a uscire dai blocchi bonus (20 s); i livelli ne potenziano l'effetto.

### 6.3 Negozio (interfaccia)
- Pulsante **NEGOZIO** nella schermata iniziale; saldo monete visibile nel titolo e nel negozio.
- Tre schede (Piccone, Invincibilità, Boomerang) con: livello attuale (3 indicatori), descrizione
  del prossimo livello, prezzo, pulsante **Compra**. Al massimo livello: "MAX".
- Pulsante disattivato se le monete non bastano (con quanto manca).
- Acquisto in due tocchi (Compra → Conferma) per evitare acquisti accidentali; suono e scintille.
- HUD in partita: contatore monete raccolte nel tentativo. Schermata risultato: "Monete guadagnate: X (Y dai blocchi + Z dal punteggio)".

### 6.4 Nuovi mostri

| Mostro | Livelli | Comportamento | Colpi |
|---|---|---|---|
| Pipistrello delle caverne | 3, 6, 9, 10 | vola oscillando vicino al soffitto; se Alex è sotto entro 4 blocchi scende in picchiata e risale | 1 |
| Scorpione | 4, 5, 8, 10 | basso e veloce; entro 3,5 blocchi fa uno scatto (preavviso: coda alzata 0,35 s) | 2 |
| Fantasma del minatore | 7, 8, 10 | vola lento verso Alex attraversando i blocchi; visibile 2,5 s / trasparente 1,5 s; da trasparente non colpisce e non può essere colpito | 2 |
| Salamandra di fuoco | 9, 10 | cammina piano; entro 8 blocchi sputa una palla di fuoco ad arco ogni 2,2 s (preavviso: bocca luminosa); la palla sparisce contro il terreno e si può distruggere col piccone | 2 |
| Golem di pietra | 8, 10 (raro) | lento, grande; carica a spallate come la mummia | 5 |
| Zombie élite (con elmetto) | 7, 9, 10 | come lo zombie, più veloce del 15% | zombie + 1 |

- Zombie e mummie restano; velocità e colpi continuano a crescere con il livello (ricette).
- Ogni mostro ha un modello voxel originale, animazioni e suoni propri.

### 6.5 Trappole mobili (ognuna: −1 cuore con spinta; l'invincibilità protegge)

| Trappola | Livelli | Funzionamento | Preavviso |
|---|---|---|---|
| Massi dal soffitto | 3, 6, 9, 10 (al chiuso) | si staccano quando Alex passa sotto, cadono, si frantumano; si riformano dopo 4 s | tremano 0,6 s |
| Tronchi rotolanti | 2, 7 | partono da destra a ritmo quando Alex è vicino, rotolano verso sinistra, cadono nelle buche; vanno saltati o rotti con 1 colpo | rumore e polvere |
| Ghigliottina | 5, 7, 8 | lama tra due pali: su 1,6 s → cade 0,15 s → giù 0,5 s → risale 0,8 s | scatto metallico, lama che vibra |
| Pressa di pietra | 6, 9, 10 (al chiuso) | blocco largo 2 che si abbatte dal soffitto a ritmo | polvere che cade |
| Ascia a pendolo | 8, 10 | oscilla appesa al soffitto attraverso il percorso | catena che cigola |
| Dardi dalle pareti | 8, 10 | una fessura in un muro lancia dardi all'altezza dei piedi ogni 2,5 s; vanno saltati | fessura luminosa 0,4 s |
| Getti di fuoco | 9, 10 | bocchette nel pavimento: fiamma alta 2,5 blocchi per 1,2 s ogni 3 s | scintille 0,5 s |

- Le trappole sono **entità** con un ciclo prevedibile (non cambiano i blocchi), posizionate da nuovi segmenti del generatore con spazio libero prima e dopo.
- Si attivano solo vicino alla camera; il ritmo usa una fase propria per non sincronizzarsi tutte.

### 6.6 Livelli
- Le ricette (`levels.js`) acquisiscono: `enemyMix` esteso ai nuovi tipi, `traps` (pesi dei segmenti trappola), `coinRate`.
- La difficoltà resta crescente (velocità, colpi, densità); le lunghezze vengono ricalibrate perché il bot (senza potenziamenti) resti nelle fasce attuali: 75–95 s (liv. 1–7), 85–100 s (liv. 8–10).
- Il bot impara a gestire le trappole (aspettare ghigliottine/presse/fuoco, saltare tronchi e dardi).

### 6.7 Audio e grafica
- Suoni nuovi: moneta, acquisto, pipistrello, scatto dello scorpione, fantasma, palla di fuoco, golem, masso, tronco, ghigliottina, pressa, pendolo, dardo, fuoco.
- Grafica: modelli voxel dei nuovi mostri e delle trappole, moneta, blocco d'oro, scheda negozio.

## 7. Qualità e verifica
- Test Node: costi ed effetti di ogni livello di potenziamento; accredito monete (vittoria, sconfitta, abbandono, una sola volta); migrazione del salvataggio; comportamento e danni di ogni mostro e trappola; distribuzione per livello (tipi giusti nei livelli giusti); 20–30 monete nascoste per livello; validatore su tutti i livelli; bilanciamento con il bot.
- Test browser: flusso negozio (acquisto, conferma, monete insufficienti, MAX), monete nell'HUD e nel risultato, nessun errore su tutti i 10 livelli con il bot.

## 8. Lasciato al costruttore (scelte mie, segnalate)
- Accredito delle monete anche con "Ricomincia" o uscita dal livello (coerente con "si tengono anche se si perde").
- Pietra = tutti i blocchi da 2 colpi (pietra, arenaria, mattoni, oro) per il Piccone 1.
- Interpretazioni di Invincibilità 3, Boomerang 2 (dritto + diagonale) e Boomerang 3 (×1,6) come in §6.2.
- Piccone 2: un solo colpo danneggia entrambe le colonne (1 e 2 blocchi davanti).
- Le trappole non danneggiano i mostri; piccone e boomerang distruggono tronchi, palle di fuoco e massi in caduta.
- Il fantasma, da trasparente, non può essere eliminato nemmeno con l'invincibilità.
- Numeri esatti di velocità, tempi e densità entro i limiti indicati, da rifinire con i test.
- Aspetto di monete, mostri, trappole e negozio.
