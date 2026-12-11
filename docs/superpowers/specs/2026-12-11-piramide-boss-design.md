# Alex the Miner — La piramide e la Regina delle Sabbie (boss del livello 4)

Data: 2026-12-11 · Stato: in approvazione · Estende i design precedenti

## 1. Intento

Il primo **boss** del gioco: un momento-spettacolo nel deserto che mostri il potenziale del
prototipo (regia di telecamera, nemico a fasi, ricompensa speciale). Alla fine del livello 4 una
piramide custodisce un **frammento con venature viola** da 200 monete; la sua padrona emerge dal
terreno e va sconfitta con 15 colpi in tre fasi d'attacco.

## 2. Obiettivi, non-obiettivi, anti-obiettivi

**Obiettivi**
- Sala della piramide alla fine del livello 4, con inquadratura iniziale sul frammento, comparsa
  spettacolare del boss, combattimento a 3 fasi, uscita di scena con fascio di luce, frammento da raccogliere.
- Timer fermo per tutto il combattimento; ogni attacco subito nello scontro toglie **mezzo cuore**.
- Ricompensa da 200 monete alla prima vittoria.

**Non-obiettivi**
- Boss negli altri livelli; dialoghi o filmati; scelta della difficoltà.

**Anti-obiettivi**
- Attacchi senza preavviso o impossibili da evitare; boss che non si capisce quando colpire.
- Riferimenti ad altri giochi: il boss è un design originale (figura stilizzata con copricapo egizio).
- Un premio ripetibile che renda inutile il negozio.

## 3. Vincoli

- Stessi vincoli del progetto (statico, offline, < 2 MB, telefoni in orizzontale, 60 fps su telefono medio).
- Logica del boss senza dipendenze da DOM o grafica, testata in Node.
- Il livello 4 resta completabile (validatore) e, senza contare lo scontro (timer fermo), dura ~2 minuti.
- Versione `0.13.0-beta`.

## 4. Approcci considerati

| Approccio | Pro | Contro | Esito |
|---|---|---|---|
| **A. Sala del boss come segmento finale del livello 4 + entità Boss + modalità "scontro" nella sessione** | percorso continuo nel deserto; verifiche automatiche e bot invariati | — | **Scelto** |
| B. Livello separato solo per il boss | isolato | spezza il livello, complica timer, salvataggi e menu | scartato |

## 5. Decisioni del committente

- Piramide nel deserto; all'ingresso la telecamera si concentra ~1 s sul **frammento viola (200 monete)**, poi torna normale.
- Al primo passo avanti, con un'**esplosione sotterranea**, emerge il boss: **figura a stecchini con testa ispirata a Cleopatra**.
- **15 colpi** per sconfiggerlo; **3 fasi**, che cambiano ogni **5 colpi**:
  1. vola e lancia **pozioni di veleno**, una ogni **2 s**; dopo **3** torna a terra per **5 s**; poi riprende.
  2. vola e manda **3 mummie** (eliminabili con **1 colpo**) per **2 volte** a **3 s** di distanza; poi torna a terra.
  3. fa cadere **sabbia dal soffitto** per **3 volte** a **2 s** di distanza; poi torna a terra per **5 s**.
- Ogni attacco subito durante lo scontro toglie **mezzo cuore**.
- Alla sconfitta un **fascio di luce** porta via il boss; si può prendere il frammento viola.
- **Timer fermo** per tutto il combattimento.

## 6. Proposte (mie, da confermare con l'approvazione)

- **Dove:** sala finale del livello 4 (Il Deserto), prima dell'uscita; l'uscita è chiusa da un cancello che si apre alla vittoria.
- **Nome del boss:** "La Regina delle Sabbie" (mostrato sulla barra della vita).
- **Quando si colpisce:** solo mentre è **a terra** (bagliore dorato attorno a lei); in volo è irraggiungibile e intoccabile. Al 5° e al 10° colpo riprende subito il volo e passa alla fase successiva; se la finestra a terra scade prima, ripete la stessa fase.
- **Fase 2:** dopo le mummie resta a terra 5 s come nelle altre fasi. Le mummie restano finché non vengono eliminate.
- **Contatto** con il boss a terra: mezzo cuore (come gli altri attacchi).
- **Sabbia:** ogni caduta colpisce una striscia larga 2 blocchi sopra la posizione di Alex, preceduta da 0,7 s di polvere che cade (preavviso).
- **Pozioni:** traiettoria ad arco verso Alex; all'impatto una piccola nube verde (1,2 blocchi) che dura 0,3 s. Si possono distruggere col piccone.
- **Se si perdono tutti i cuori:** il livello ricomincia come sempre (anche lo scontro).
- **Frammento solo una volta:** vale 200 monete (più il bonus Guadagno) alla prima vittoria; nelle partite successive lo scontro c'è lo stesso ma il piedistallo è vuoto e l'inquadratura iniziale salta il frammento.
- **Mezzi cuori:** l'HUD mostra cuori pieni, a metà e vuoti; i cuori raccolti nei blocchi continuano a valere 1 cuore intero.
- **Barra della vita del boss** in alto al centro durante lo scontro (15 tacche, in 3 colori per le fasi).
- **Durata della regia:** inquadratura sul frammento 1 s (comandi fermi), esplosione e uscita del boss 1,2 s, fascio di luce 2 s.

## 7. Progetto

### 7.1 Sala della piramide (generatore)
- Segmento `pyramidArena`, solo nel livello 4 (`recipe.boss = 'sandQueen'`), come ultimo tratto prima della zona d'uscita.
- Facciata della piramide all'aperto (sfondo) con un ingresso; all'interno una sala chiusa larga ~24 colonne,
  pavimento piano, soffitto a 8 blocchi (il boss vola a 4–5 blocchi d'altezza), pareti di mattoni indistruttibili.
- Piedistallo del frammento verso il fondo della sala; **cancello** (`T.GATE`, solido) all'uscita della sala.
- Il validatore tratta il cancello come attraversabile (si apre a fine scontro).
- `level.boss = { type, x0, x1, floor, ceil, entryX, spawnX, pedestalX, gateX }`.

### 7.2 Sessione: modalità scontro
- Stati: `intro` (inquadratura 1 s, comandi fermi) → `waiting` (aspetta un passo avanti) → `emerge` (esplosione, 1,2 s) → `fight` → `defeated` (fascio di luce 2 s) → `done` (frammento da raccogliere, cancello aperto).
- Timer fermo da `intro` a `done`; riparte uscendo dallo stato `defeated`.
- Durante lo scontro ogni danno = 0,5 cuori (`player.hearts` diventa frazionario, a passi di 0,5).
- Evento per la telecamera: `cameraFocus {x, y, until}`.

### 7.3 Boss (logica)
- Entità `SandQueen` con `hp = 15`, `phase = 1..3` (da colpi subiti), stati `rise` / `attack` / `land` / `ground` (vulnerabile 5 s).
- Fase 1: 3 pozioni (proiettile ad arco, nube all'impatto), intervallo 2 s.
- Fase 2: 2 ondate di 3 mummie (1 colpo), intervallo 3 s, comparsa dal pavimento ai lati della sala.
- Fase 3: 3 cadute di sabbia (preavviso 0,7 s), intervallo 2 s.
- Colpibile solo in `ground`; piccone, boomerang e potenziamenti funzionano normalmente (il piccone livello 3 non la uccide in un colpo: toglie 1 colpo).

### 7.4 Ricompensa e salvataggio
- `save.bosses: number[]` (livelli il cui boss è già stato sconfitto almeno una volta).
- Frammento: oggetto raccoglibile da 200 monete (contano come monete del tentativo, quindi ricevono il bonus Guadagno).

### 7.5 Grafica e audio
- Facciata e interni della piramide (arenaria, geroglifici), torce.
- Boss: corpo a stecchini scuro, testa con caschetto nero, copricapo a righe blu e oro, cobra dorato sulla fronte, occhi luminosi; fluttua; bagliore dorato quando è vulnerabile.
- Pozioni (fiaschette verdi), nube di veleno, mummie che emergono dalla sabbia, colonne di sabbia, esplosione sotterranea con frammenti e scossa, fascio di luce verticale, frammento viola con venature luminose.
- Barra della vita del boss nell'HUD; suoni dedicati (emersione, lancio, vetro, richiamo, sabbia, colpo, sconfitta, fascio di luce).

## 8. Verifica
- Test della logica: sequenza della regia e comandi bloccati 1 s; comparsa al primo passo; fasi ai colpi 5 e 10; tempi di pozioni/mummie/sabbia; vulnerabilità solo a terra; mezzo cuore per ogni attacco; timer fermo; cancello aperto e frammento da 200 solo alla prima vittoria; salvataggio `bosses`; livello 4 completabile e bot che sconfigge il boss.
- Test nel browser: scontro completo senza errori; screenshot di regia, fasi e sconfitta.
- Revisione indipendente finale.

## 9. Lasciato al costruttore
- Tempi esatti di volo, atterraggio, velocità delle pozioni e posizioni di comparsa entro i valori indicati.
- Aspetto di boss, sala ed effetti.
