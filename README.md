# Alex the Miner

Platform 3D a blocchi a scorrimento orizzontale, pensato per smartphone tenuti in orizzontale e giocabile dal browser. Questa è una **beta (0.13.0)**.

Alex è un minatore armato di piccone. Deve attraversare 10 livelli tra foreste, deserti e miniere entro 2 minuti per livello. Lungo il percorso evita buche, lava e spuntoni e affronta zombie e mummie.

---

## Come si gioca

| Comando | Touch | Tastiera (PC) |
|---|---|---|
| Cammina | ◀ ▶ in basso a sinistra | Frecce oppure A / D |
| Salta | **SALTA** in basso a destra (più a lungo si tiene premuto, più in alto si salta) | Spazio, W oppure ↑ |
| Colpisci | **COLPISCI** (piccone) | J, K oppure X |
| Pausa | pulsante ❚❚ in alto a destra | P oppure Esc |

- **Cuori**: se ne hanno 3. Il contatto con un nemico, gli spuntoni, la lava o una caduta in una buca ne tolgono uno. Dopo una caduta o la lava si riparte dall'ultimo punto sicuro.
- **Timer**: ogni livello dura al massimo 2:00. Se il tempo scade o finiscono i cuori, il livello ricomincia da capo.
- **Blocchi**: quasi tutti si rompono col piccone. Terra e sabbia cedono a un colpo, pietra e arenaria a due.
- **Blocchi bonus** (con la gemma luminosa) contengono un potenziamento:
  - ❤ **Cuore**: un cuore in più, fino a un massimo di 3. Se i cuori sono già al massimo, dà punti.
  - ⛏ **Piccone-boomerang**: per 20 secondi "Colpisci" lancia il piccone, che va avanti e poi torna.
  - ★ **Invincibilità**: per 5 secondi Alex è immune ai danni ed elimina i nemici al contatto.
  - Con il piccone-boomerang attivo, se c'è un blocco subito davanti Alex lo scava con un colpo normale.
- **Monete**: se ne ottiene 1 ogni 200 punti fatti in un livello. Altre sono nascoste nei blocchi: venature d'oro, casse, muri. Si tengono anche se il livello è perso o abbandonato.

### Nemici

| Nemico | Da quale livello | Comportamento | Colpi |
|---|---|---|---|
| Zombie | 1 | va incontro ad Alex | 1–2 |
| Mummia | 4 | carica dopo un segnale (occhi luminosi) | 2–3 |
| Pipistrello | 3 (miniere) | vola e scende in picchiata quando Alex è sotto | 1 |
| Scorpione | 4 | alza la coda e scatta | 2 |
| Fantasma | 7 | attraversa i blocchi; da trasparente non colpisce e non si può colpire | 2 |
| Zombie con elmetto | 7 | più veloce e più resistente | zombie + 1 |
| Golem di pietra | 8 (raro) | lento, carica a spallate | 5 |
| Salamandra | 9 | sputa palle di fuoco ad arco (si distruggono col piccone) | 2 |

### Trappole

Ogni trappola toglie un cuore e avvisa prima di colpire. L'invincibilità protegge da tutte.

| Trappola | Livelli | Come evitarla |
|---|---|---|
| Massi dal soffitto | 3, 6, 9, 10 | tremano quando Alex passa sotto: continua a correre |
| Tronchi rotolanti | 2, 7 | saltali o rompili col piccone |
| Ghigliottine | 5, 7, 8 | aspetta che la lama risalga (luce rossa = sta per cadere) |
| Presse di pietra | 6, 9, 10 | come la ghigliottina, ma larghe 2 blocchi |
| Ascia a pendolo | 8, 10 | passa quando è dall'altra parte |
| Dardi | 8, 10 | partono all'altezza dei piedi: saltali |
| Getti di fuoco | 9, 10 | le scintille avvisano che la fiamma sta per uscire |

### La piramide e la Regina delle Sabbie (livello 4)

Alla fine del livello 4 c'è una piramide. Appena Alex entra, la telecamera mostra per un secondo il **frammento con venature viola** (200 monete) sul suo piedistallo. Al primo passo avanti, con un'esplosione sotterranea, emerge la **Regina delle Sabbie**. Per sconfiggerla servono **15 colpi**, che si possono dare solo mentre è a terra (bagliore dorato). Lo scontro ha tre fasi, che cambiano ogni 5 colpi:

1. vola e lancia 3 pozioni di veleno, una ogni 2 secondi, poi resta a terra 5 secondi;
2. manda due ondate di 3 mummie (bastano un colpo) a 3 secondi di distanza, poi torna a terra;
3. fa cadere la sabbia dal soffitto 3 volte, a 2 secondi di distanza (la polvere avvisa dove), poi torna a terra.

Durante lo scontro il **timer è fermo** e ogni colpo subito toglie **mezzo cuore**. Alla sconfitta un fascio di luce la porta via, il cancello si apre e si può prendere il frammento. Il premio da 200 monete vale solo la prima volta: nelle partite successive lo scontro resta, ma il piedistallo è vuoto.

### La miniera sotterranea (livello 3)

A metà del livello 3 la strada in superficie finisce in una fossa: Alex ci cade per forza, senza perdere cuori, e si ritrova in una piccola miniera illuminata da lanterne, con qualche pipistrello. Lì sono nascosti **10 blocchi d'oro** (3–5 monete ciascuno, circa 40 in tutto), in posizioni diverse a ogni partita: sulle sporgenze di roccia o sul soffitto, da raggiungere con un salto. Una scala in fondo riporta al resto del livello.

Il tesoro c'è finché il livello 3 non viene completato la prima volta; dopo, la miniera resta ma l'oro non compare più. Le monete raccolte in tentativi falliti si tengono comunque.

## Negozio

Dalla schermata iniziale → **NEGOZIO**. Piccone, Invincibilità e Piccone-boomerang hanno 3 livelli, Guadagno ne ha 5; si comprano in ordine. Si compra con due tocchi: COMPRA e poi CONFERMA.

| | Livello 1 | Livello 2 | Livello 3 |
|---|---|---|---|
| **Piccone** | 50 — pietra rotta con un colpo | 200 — raggio del colpo di 2 blocchi | 500 — mostri eliminati con un colpo |
| **Invincibilità** | 30 — durata 10 s | 300 — durata 15 s | 500 — distrugge i blocchi che ostacolano Alex |
| **Piccone-boomerang** | 50 — gittata +50% | 200 — due picconi per lancio | 300 — ritorno più veloce |

Il potenziamento **Guadagno** ha 5 livelli e aumenta tutte le monete accreditate a fine tentativo (blocchi + punteggio, arrotondate per difetto):

| Livello | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Aumento | +10% | +20% | +35% | +50% | +75% |
| Costo | 40 | 120 | 300 | 600 | 1.000 |

Una partita completa ai 10 livelli frutta circa 390 monete senza Guadagno (circa 140 dal punteggio e circa 250 nascoste), fino a circa 680 con Guadagno al massimo. Per comprare tutto (4.190 monete) servono circa 8–9 partite complete.

## I 10 livelli

| # | Ambiente | Novità |
|---|---|---|
| 1 | La Foresta | tutorial, zombie lenti |
| 2 | Tramonto nel Bosco | piattaforme sospese, tronchi rotolanti |
| 3 | Ingresso della Miniera | buio, lava, muri da scavare, pipistrelli, massi, miniera sotterranea con tesoro |
| 4 | Il Deserto | mummie e scorpioni, la piramide con il boss |
| 5 | Le Dune | spuntoni, ghigliottine |
| 6 | Miniera Profonda | zombie da 2 colpi, presse, massi |
| 7 | La Foresta di Notte | spuntoni a scomparsa, fantasmi, zombie con elmetto |
| 8 | La Tomba Perduta | mummie da 3 colpi, golem, pendoli, dardi |
| 9 | Miniera di Lava | lava ovunque, salamandre, getti di fuoco |
| 10 | L'Abisso | tutto insieme |

I livelli completati restano sbloccati sul dispositivo, insieme a miglior tempo e punteggio.

> **Nota per i tester su iPhone:** se l'interruttore laterale "silenzioso" è attivo, il gioco non emette suoni (comportamento standard di Safari).

---

## Pubblicazione (GitHub Pages)

Il gioco è un sito statico e non richiede alcuna fase di compilazione.

1. Su GitHub aprire **Settings → Pages**.
2. In **Source** scegliere *Deploy from a branch*, poi il branch desiderato e la cartella `/ (root)`.
3. Dopo circa un minuto il gioco è disponibile all'indirizzo `https://<utente>.github.io/<repository>/`.

**Sul telefono:**
- **iPhone (Safari)**: tocca *Condividi* e poi *Aggiungi alla schermata Home*. Il gioco si apre a schermo intero e funziona anche offline.
- **Android (Chrome)**: il gioco va a schermo intero da solo quando si tocca "Gioca". In alternativa, dal menu ⋮ scegli *Installa app*.

## Prova in locale

```bash
python3 -m http.server 8080
```

Poi aprire `http://localhost:8080` nel browser. Per simulare un telefono si usa la modalità dispositivo degli strumenti per sviluppatori, in orientamento orizzontale.

Parametri utili per i test:
- `?level=N&autostart=1` apre direttamente il livello N.
- `?bot=1` fa giocare il personaggio automatico.

## Test

```bash
npm test
```

Questo comando esegue i test automatici: fisica, generatore e validatore dei livelli, minatore, nemici, regole di gioco, comandi, salvataggi e bilanciamento.

Test nel browser (richiedono Playwright e il server locale sulla porta 8765):

```bash
node tests/e2e/flow.mjs <cartella-screenshot>
```

```bash
node tests/e2e/shop.mjs
```

```bash
node tests/e2e/lifecycle.mjs
```

```bash
node tests/e2e/enemy-death.mjs
```

```bash
node tests/e2e/offline.mjs
```

```bash
node tests/e2e/render-check.mjs <cartella-screenshot> 1 2 3
```

Rapporto di bilanciamento, con durata di ogni livello percorso dal giocatore automatico:

```bash
node tools/balance-report.mjs
```

## Modificare la difficoltà

Tutti i parametri dei livelli si trovano in `src/world/levels.js`:

| Parametro | Cosa regola |
|---|---|
| `length` | lunghezza del livello in blocchi |
| `maxGap` | larghezza massima delle buche (al massimo 4) |
| `enemyRate`, `enemyMix`, `enemySpeed` | quantità, tipo e velocità dei nemici |
| `zombieHp`, `mummyHp` | colpi necessari per eliminare zombie e mummie (gli altri mostri sono in `src/game/enemies.js`) |
| `traps` | trappole del livello e loro frequenza (ognuna compare almeno una volta) |
| `bonusRate`, `powerTable` | frequenza dei blocchi bonus e probabilità di ciascun potenziamento |
| `weights` | frequenza dei tratti di percorso (buche, lava, muri, gallerie…) |
| `seed` | variante del percorso: cambiandolo si ottiene un livello diverso |

Dopo ogni modifica si eseguono `npm test` e `node tools/balance-report.mjs`.

Prezzi ed effetti del negozio sono in `src/game/upgrades.js`; le monete per punto in `src/game/economy.js`.

Il generatore scarta da solo i percorsi impossibili e rigenera il livello. Il test di bilanciamento verifica che il giocatore automatico completi ogni livello in 75–95 s (85–100 s nei livelli 8–10). Per un giocatore medio questo corrisponde a circa 100–115 s.

I valori di fisica e regole (velocità, salto, durata dei potenziamenti, timer) sono in `src/config.js`, insieme al titolo del gioco.

## Pubblicare un aggiornamento per i tester

Il gioco funziona offline, quindi i telefoni conservano una copia della versione precedente. A ogni rilascio:

1. aumentare `GAME_VERSION` in `src/config.js` (es. `0.9.1-beta`);
2. eseguire `node tools/update-sw.mjs`, che aggiorna il nome della cache e la lista dei file in `sw.js`;
3. eseguire `npm test`: un test segnala se i due valori non coincidono o se manca un file nella lista della cache.

I tester ricevono la nuova versione alla seconda apertura del gioco. La versione in uso è indicata nella schermata iniziale.

## Struttura del codice

```
index.html, css/style.css     pagina e interfaccia
src/config.js                 titolo, fisica, regole, punteggi
src/core/                     PRNG, comandi, audio sintetizzato, salvataggi
src/world/                    blocchi, griglia, ricette, generatore, validatore
src/game/                     fisica, minatore, nemici, trappole, proiettili, boomerang, power-up,
                              potenziamenti, monete, sessione, bot
src/render/                   texture pixel, blocchi 3D, personaggi voxel, particelle, scena
src/ui/                       HUD, schermate, pulsanti touch
vendor/three.module.min.js    Three.js 0.187 (licenza MIT)
sw.js, manifest.webmanifest   funzionamento offline e installazione
```

La logica di gioco (`src/world`, `src/game`) non dipende dalla grafica e viene testata in Node. Grafica, texture, personaggi e suoni sono generati via codice e sono originali.
