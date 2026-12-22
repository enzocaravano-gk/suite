/* Guida della Suite Allenatore: pulsante "?" accanto a Home e quaderno sfogliabile dell'app.
   Uso: <script src="../guida/guida.js" data-app="lavagna"></script> prima di </body>.
   Le immagini sono in guida/img (funziona anche senza internet).
   Per rifare le schermate: .claude/imgwork/manuali.js (vedi memoria del progetto). */
(function () {
  var me = document.currentScript;
  if (!me) return;
  var app = me.getAttribute('data-app');
  var base = new URL('.', me.src).href;
  var BOOKS = {"lavagna":[{"img":"img/lav-1.webp","t":"Imposta la seduta","d":"Data, categoria, numero della seduta, durata, obiettivo e materiale: li scrivi una volta in alto e finiscono nell’intestazione del PDF.","hl":{"x":0.0409,"y":0.3532,"w":0.9182,"h":0.2238}},{"img":"img/lav-2.webp","t":"Trascina giocatori e attrezzi","d":"Pedine colorate, giocatori di fronte, di spalle e in corsa, coni, porte, scale e ostacoli: li trascini sul campo, li ruoti e li ridimensioni. La maglia dei giocatori cambia colore con un tocco.","hl":{"x":0.0427,"y":0.128,"w":0.1106,"h":0.8831}},{"img":"img/lav-3.webp","t":"Disegna i movimenti","d":"Scegli passaggio, corsa, conduzione o tiro e tira la freccia sul campo: con le maniglie la allunghi o la curvi. Linee e zone servono a delimitare gli spazi.","hl":{"x":0.0427,"y":0.0107,"w":0.9146,"h":0.1173}},{"img":"img/lav-4.webp","t":"Esercizio solo testo","d":"Se vai di fretta scrivi l’esercizio a parole, con durata e materiale. Nel PDF esce come riquadro di testo al posto del campo.","hl":{"x":0.1683,"y":0.1608,"w":0.7889,"h":0.5407}},{"img":"img/lav-5.webp","t":"Salva e stampa","d":"«Salva» mette la seduta in Home Suite, nella cartella Lavagna. «Salva PDF» crea il documento da inviare e lo mette nella stessa cartella, «Stampa» lo manda alla stampante.","hl":{"x":0.5093,"y":0.2369,"w":0.4498,"h":0.0799}},{"img":"img/lav-6.webp","t":"Logo, firma e colori","d":"Dal menu ☰ carichi il logo della squadra, aggiungi la tua firma e scegli il colore: valgono per tutte le app della suite.","hl":{"x":0.73,"y":0.1584,"w":0.2291,"h":0.4869}},{"img":"img/lav-7.webp","t":"Le mie sedute","d":"Ogni seduta resta in elenco: la tocchi per riaprirla, la invii o la elimini. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.2618,"y":0.2623,"w":0.4764,"h":0.4754}}],"posizionamenti":[{"img":"img/pos-1.webp","t":"Dati della gara","d":"Avversario, data, tipo di gara, sede e modulo. In alto scegli calcio a 11 o a 9: ognuno ha le sue tabelle.","hl":{"x":0.0264,"y":0.4448,"w":0.9473,"h":0.1105}},{"img":"img/pos-2.webp","t":"Formazione","d":"Titolari e panchina con i numeri di maglia. Con il roster della squadra scegli i nomi da un elenco e il numero si mette da solo.","hl":{"x":0.0243,"y":0.0188,"w":0.3138,"h":0.9812}},{"img":"img/pos-3.webp","t":"Tabelle a misura tua","d":"Rinomini titoli e voci, aggiungi righe con ＋ e con ↕ Sposta le metti dove servono. Le tabelle che non usi si nascondono.","hl":{"x":0.3431,"y":0.0322,"w":0.3138,"h":0.6742}},{"img":"img/pos-4.webp","t":"Lo schieramento in campo","d":"I giocatori della formazione compaiono sul campo secondo il modulo: li trascini dove vuoi e aggiungi frecce.","hl":{"x":0.0846,"y":0.0858,"w":0.8308,"h":0.8993}},{"img":"img/pos-5.webp","t":"Gli schemi delle palle inattive","d":"Corner e punizioni si disegnano da soli con i nomi delle tabelle. Sposti le pedine, aggiungi note e frecce.","hl":{"x":0.0762,"y":0.0189,"w":0.8476,"h":0.8126}},{"img":"img/pos-6.webp","t":"PDF per lo spogliatoio","d":"Nell’anteprima scegli le pagine da salvare: la scheda, lo schieramento e uno schema per pagina. Il PDF va in Home Suite, nella cartella Posizionamenti.","hl":{"x":0,"y":0.0844,"w":1,"h":0.1688}},{"img":"img/pos-7.webp","t":"Le mie partite","d":"Ogni partita resta in elenco: la tocchi per riaprirla, la invii o la elimini. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.2618,"y":0.2623,"w":0.4764,"h":0.4754}}],"report":[{"img":"img/rep-1.webp","t":"Dati della gara","d":"Data, avversario, tipo di gara, sede e gol. Scegli il formato (a 11, 9, 7 o 5), il modulo e quanti tempi da quanti minuti: il totale si calcola da solo.","hl":{"x":0.0521,"y":0.0033,"w":0.8958,"h":0.4642}},{"img":"img/rep-2.webp","t":"Chi era in campo","d":"Tocchi un posto vuoto (+) sul campo e scegli il giocatore: il numero di maglia viene dalla posizione. In panchina il secondo portiere prende il 12, gli altri 13, 14… e puoi cambiarli toccando il numero.","hl":{"x":0.0698,"y":0.171,"w":0.8604,"h":0.829}},{"img":"img/rep-3.webp","t":"Il cambio sulla pedina","d":"Tocchi la pedina di chi esce, scrivi il minuto del tempo e scegli chi entra: i minuti si calcolano da soli (45' + 30' = 75'). Con «Togli dal campo» lasci il posto vuoto, ↶ Annulla toglie l’ultimo cambio.","hl":{"x":0.5219,"y":0.171,"w":0.4083,"h":0.7651}},{"img":"img/rep-4.webp","t":"La pagella","d":"Solo chi ha giocato, con i minuti di ogni tempo. Per ognuno il ruolo nella partita, il voto a pallino (verde, giallo, rosso) e una nota.","hl":{"x":0.0698,"y":0.0669,"w":0.8604,"h":0.9331}},{"img":"img/rep-5.webp","t":"Marcatori, note e file","d":"Marcatori, assist e gol subiti dai portieri, poi le note sulla gara. La partita si salva da sola: «Nuova partita» ne comincia un’altra senza perdere quella di prima.","hl":{"x":0.05,"y":0.0388,"w":0.9,"h":0.6368}},{"img":"img/rep-6.webp","t":"Il PDF della gara","d":"Nell’anteprima vedi il report con risultato, formazione iniziale, cambi, marcatori e la tabella dei minuti per tempo. Con «Conferma e salva» il PDF, con logo e colori del club, va in Home Suite, nella cartella Report.","hl":{"x":0.0802,"y":0.1383,"w":0.8396,"h":0.8617}},{"img":"img/rep-7.webp","t":"Le mie partite","d":"Ogni partita resta in elenco: la tocchi per riaprirla, la invii o la elimini. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.238,"y":0.2383,"w":0.524,"h":0.5233}}],"match":[{"img":"img/mat-1.webp","t":"Squadre e data","d":"Scrivi le squadre, la data e il risultato: finiscono nel report e nello storico.","hl":{"x":0.0645,"y":0.3358,"w":0.8709,"h":0.0814}},{"img":"img/mat-2.webp","t":"Quattro modi di lavorare","d":"Modalità video per registrare dal filmato, Live in tribuna durante la partita, Analisi video per rivedere, Storico per confrontare le partite.","hl":{"x":0.0455,"y":0.4535,"w":0.9091,"h":0.0785}},{"img":"img/mat-3.webp","t":"Il campo a zone","d":"Tocchi una delle 16 zone del campo e scegli l’evento dalla lista, compresi quelli che aggiungi tu. Ogni evento ha il suo minuto.","hl":{"x":0.5025,"y":0.272,"w":0.4548,"h":0.4769}},{"img":"img/mat-4.webp","t":"Analisi video","d":"Rivedi il video con zoom fermo, laser e testi che compaiono a tempo, e tagli le clip delle azioni con i testi compresi. Le clip vanno in Home Suite, nella cartella Match.","hl":{"x":0.4504,"y":0.0322,"w":0.1785,"h":0.0549}},{"img":"img/mat-7.webp","t":"Analisi tattica","d":"In Analisi video ferma il filmato sull’azione e tocca «Analisi tattica»: segni direttamente sul video e i comandi compaiono sotto. Se fai ripartire il video i segni spariscono; tornando su quel momento ricompaiono, e li ritrovi tra gli eventi.","hl":{"x":0.4107,"y":0.0782,"w":0.1205,"h":0.0581}},{"img":"img/mat-8.webp","t":"Segna i giocatori","d":"«Trova giocatori» li cerca da solo, oppure segni a mano solo quelli che ti interessano: scegli la squadra e tocca i piedi. Segni anche portiere e palla. Con tre giocatori compare la forma della squadra. Controlla sempre il conteggio.","hl":{"x":0.0582,"y":0.7048,"w":0.5418,"h":0.1453}},{"img":"img/mat-10.webp","t":"Correggi un giocatore","d":"Con una squadra scelta in alto, tocca il segno: sotto il video lo passi all’altra squadra, o premi «Togli» se non è un giocatore. Se è fuori posto, trascinalo fino ai piedi. «Annulla ultimo» toglie l’ultimo segno aggiunto.","hl":{"x":0.0582,"y":0.7891,"w":0.3169,"h":0.0756}},{"img":"img/mat-9.webp","t":"Distanze in metri","d":"«Aggiungi i metri» chiede 4 tocchi sull’area di rigore, una volta per video: negli altri momenti li riprende da sola, e le righe gialle ti fanno vedere se combaciano. Con «Distanza» tocchi giocatori o punti qualsiasi del campo. Da «Mostra» vedi solo la tua squadra; «Salva immagine» va in Home Suite.","hl":{"x":0.0473,"y":0.7005,"w":0.5636,"h":0.1003}},{"img":"img/mat-5.webp","t":"Salva e PDF","d":"A fine partita salvi la sessione o il PDF del report: vanno in Home Suite, nella cartella Match. Prima di toccare «Nuova partita» salva quella aperta.","hl":{"x":0.0455,"y":0.428,"w":0.9091,"h":0.1177}},{"img":"img/mat-6.webp","t":"Home Suite","d":"Una cartella per ogni app. Da «Documenti» invii o elimini PDF e clip. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.3181,"y":0.0824,"w":0.3639,"h":0.8353}}],"postura":[{"img":"img/pst-1.webp","t":"Tre foto","d":"Carichi una foto di fronte, una di spalle e una di lato. L’app trova i punti del corpo sul dispositivo: le foto non vengono inviate a nessuno.","hl":{"x":0.0084,"y":0.005,"w":0.9832,"h":0.7652}},{"img":"img/pst-2.webp","t":"Scheletro e angoli","d":"Con gli interruttori mostri o nascondi scheletro e angoli; con Zoom atleta ingrandisci la persona.","hl":{"x":0.0227,"y":0.3085,"w":0.9545,"h":0.0669}},{"img":"img/pst-3.webp","t":"Valori di riferimento e report","d":"I colori confrontano le misure con valori di riferimento per la persona in piedi. Sotto scrivi le tue conclusioni.","hl":{"x":0.0084,"y":0.604,"w":0.9832,"h":0.2767}},{"img":"img/pst-4.webp","t":"Salva e PDF","d":"Scrivi il nome dell’atleta e la data, poi salvi il file o crei il PDF: vanno in Home Suite, nella cartella Postura. Strumento per l’allenamento, non una valutazione medica.","hl":{"x":0.0227,"y":0.3725,"w":0.9545,"h":0.1032}},{"img":"img/pst-5.webp","t":"Le mie analisi","d":"Ogni analisi resta in elenco: la tocchi per riaprirla, la invii o la elimini. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.2618,"y":0.3066,"w":0.4764,"h":0.3867}}],"movimento":[{"img":"img/mov-1.webp","t":"Carica il gesto","d":"Carichi un video o una foto e scegli cosa misurare: tutto, gambe, busto o nessun segno sul corpo. C’è anche il cronometro al millesimo, che serve pure per i test di corsa: «Avvia» sul fotogramma della partenza, «Ferma» su quello dell’arrivo.","hl":{"x":0.0209,"y":0.0251,"w":0.66,"h":0.134}},{"img":"img/mov-2.webp","t":"Fotogramma per fotogramma","d":"Fermi il video, vai avanti e indietro di un fotogramma e vedi scheletro e angoli nel punto esatto del gesto.","hl":{"x":0.0209,"y":0.1591,"w":0.66,"h":0.6968}},{"img":"img/mov-3.webp","t":"Misure e fotogrammi per il PDF","d":"A destra leggi gli angoli del fotogramma. Con «Aggiungi al PDF» metti da parte i momenti chiave, con «Foto PNG» li salvi come immagini nella cartella Movimento.","hl":{"x":0.6968,"y":0.005,"w":0.2948,"h":0.3288}},{"img":"img/mov-4.webp","t":"Report e PDF","d":"Scrivi le conclusioni sul gesto e crei il PDF con i fotogrammi scelti: va in Home Suite, nella cartella Movimento. Strumento per l’allenamento, non una valutazione medica.","hl":{"x":0.0227,"y":0.3725,"w":0.9545,"h":0.1032}},{"img":"img/mov-5.webp","t":"Le mie analisi","d":"Ogni analisi resta in elenco: la tocchi per riaprirla, la invii o la elimini. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.2618,"y":0.3066,"w":0.4764,"h":0.3867}}],"scouting":[{"img":"img/sco-1.webp","t":"Si comincia","d":"Scrivi il tuo nome e tocca «Comincia»: l’app ti guida a scegliere dove tenere i dati. Se hai già una copia, tocca «Ho già un archivio».","hl":{"x":0.1708,"y":0.2005,"w":0.6583,"h":0.7438}},{"img":"img/sco-2.webp","t":"Nuovo giocatore","d":"Basta il cognome. Squadra, anno e ruolo aiutano a ritrovarlo: scegli il reparto con un tocco o il ruolo preciso dal menu.","hl":{"x":0.0104,"y":0.2371,"w":0.9792,"h":0.3748}},{"img":"img/sco-3.webp","t":"Cosa hai visto","d":"Partita, voto, giudizio e una nota. Con «Detta» parli e il testo si scrive da solo: la voce la trascrive il servizio del tuo browser.","hl":{"x":0.0104,"y":0.0236,"w":0.9792,"h":0.6331}},{"img":"img/sco-4.webp","t":"Voci da 1 a 10","d":"Sono facoltative: tocca solo quelle che hai potuto valutare. Le altre restano fuori dalla media. Per i portieri le voci sono diverse.","hl":{"x":0.0104,"y":0.0234,"w":0.9792,"h":0.9766}},{"img":"img/sco-5.webp","t":"Ritrovare un giocatore","d":"Cerchi per nome o squadra, filtri per reparto e giudizio, ordini per voto, età o data. «PDF elenco» crea la lista da inviare.","hl":{"x":0.0104,"y":0.4638,"w":0.9792,"h":0.5362}},{"img":"img/sco-6.webp","t":"La scheda del giocatore","d":"Dati, andamento del voto e tutte le osservazioni. Con «＋ Osservazione» ne aggiungi una quando lo rivedi; con due o tre spuntate fai il confronto. «PDF» crea la scheda da inviare.","hl":{"x":0.0104,"y":0.2405,"w":0.9792,"h":0.6829}},{"img":"img/sco-7.webp","t":"Shadow Team","d":"La tua squadra ideale con i giocatori osservati. Tocchi un nome e va nel posto più adatto, oppure tocchi un posto e scegli. Nello stesso posto puoi mettere più nomi, uno sotto l’altro: il primo è la prima scelta.","hl":{"x":0.0344,"y":0,"w":0.4896,"h":1}},{"img":"img/sco-8.webp","t":"Distinte","d":"Segna numeri e cognomi delle due squadre direttamente sul campo, tempo per tempo. Tocca una pedina per segnare l’interesse o per creare la scheda del giocatore.","hl":{"x":0.0104,"y":0.0235,"w":0.9792,"h":0.9765}},{"img":"img/sco-9.webp","t":"Home Suite","d":"L’archivio, una tabella Excel e i PDF stanno nella cartella Scouting. Da «Documenti» li invii o li elimini. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.3181,"y":0.0824,"w":0.3639,"h":0.8353}}],"team":[{"img":"img/tea-1.webp","t":"Si comincia","d":"Scrivi il nome della società e tocca «Crea archivio». Se vuoi solo provare, «Prova con dati di esempio» mette dati inventati che poi elimini con un tocco.","hl":{"x":0.1708,"y":0.2005,"w":0.6583,"h":0.7207}},{"img":"img/tea-2.webp","t":"La società","d":"Logo, categoria, campionato e campo di casa: li scrivi una volta e compaiono già in ogni nuova distinta.","hl":{"x":0.0104,"y":0.2605,"w":0.9792,"h":0.7182}},{"img":"img/tea-3.webp","t":"I giocatori","d":"Per ognuno data di nascita, tessera e documento, una volta sola. Se manca qualcosa o la visita medica è scaduta lo leggi sotto il nome.","hl":{"x":0.0104,"y":0.3505,"w":0.9792,"h":0.6495}},{"img":"img/tea-4.webp","t":"Caricare da una tabella","d":"Hai già l’elenco in Excel? Con «Carica da tabella» l’app riconosce le colonne da sola: controlli, correggi se serve e salvi tutti insieme.","hl":{"x":0.0104,"y":0.4524,"w":0.9792,"h":0.5476}},{"img":"img/tea-5.webp","t":"Lo staff","d":"Dirigenti, allenatori, medico e massaggiatore con la loro funzione. Nella distinta vanno da soli al posto giusto.","hl":{"x":0.0104,"y":0.3505,"w":0.9792,"h":0.2792}},{"img":"img/tea-6.webp","t":"Nuova distinta","d":"Avversario, data e ora: il resto è già scritto. In alto un avviso ti dice se la distinta è completa o cosa c’è da controllare.","hl":{"x":0.0104,"y":0.3343,"w":0.9792,"h":0.3748}},{"img":"img/tea-7.webp","t":"Chi gioca","d":"Tocca i nomi della rosa: prendono il primo numero libero. Per un numero preciso tocca prima la riga della distinta. Toccando un giocatore in distinta lo fai capitano o vice.","hl":{"x":0.0281,"y":0.106,"w":0.9437,"h":0.894}},{"img":"img/tea-8.webp","t":"La distinta in PDF","d":"Controlli l’anteprima, poi «Salva o condividi PDF»: la invii, la stampi e la trovi in Home Suite, nella cartella Team Manager.","hl":{"x":0.7888,"y":0.0067,"w":0.2029,"h":0.09}},{"img":"img/tea-9.webp","t":"Home Suite","d":"Archivio e distinte stanno nella cartella Team Manager. Dentro ci sono documenti, anche di minori: conservala con cura. Il posto di Home Suite lo scegli una volta sola: con Chrome ed Edge si aggiorna da sola, su iPad e Safari tocchi «Aggiorna copia» quando compare.","hl":{"x":0.3181,"y":0.0695,"w":0.3639,"h":0.861}}]};
  var NAMES = { lavagna: 'Lavagna', posizionamenti: 'Posizionamenti', report: 'Report', match: 'Match', postura: 'Postura', movimento: 'Movimento', scouting: 'Scouting', team: 'Team Manager' };
  var NOTES = { match: 'Video e dati di esempio.', postura: 'Schermate dell’app senza foto di esempio.', movimento: 'Schermate dell’app senza video di esempio.' };
  var pages = BOOKS[app];
  if (!pages) return;

  var accent = '#7a1f2b';
  try { var c = JSON.parse(localStorage.getItem('clubAccentColor') || 'null'); c = typeof c === 'string' ? c : (c && (c.accent || c.color)); if (c) accent = c; } catch (e) {}

  var css = document.createElement('style');
  css.textContent = [
    '#suite-guida{position:fixed;left:126px;bottom:14px;z-index:2147483000;width:44px;height:44px;box-sizing:border-box;margin:0;border-radius:50%;border:2px solid #fff;touch-action:manipulation;-webkit-tap-highlight-color:transparent;',
    'background:var(--gd-accent);color:#fff;font:700 21px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;cursor:pointer;',
    'box-shadow:0 4px 16px rgba(0,0,0,.28);transition:transform .15s;padding:0}',
    '#suite-guida:hover{transform:scale(1.07)}',
    '#suite-guida.gd-new{animation:gdPulse 1.6s ease-in-out 4}',
    '@keyframes gdPulse{50%{box-shadow:0 0 0 9px color-mix(in srgb,var(--gd-accent) 30%,transparent),0 4px 16px rgba(0,0,0,.28)}}',
    'body.scrive #suite-guida{display:none}',
    '@media print{#suite-guida,#gd-ov{display:none!important}}',
    /* finestra fatta con un semplice livello sopra la pagina: si apre allo stesso modo su ogni versione di Safari */
    '#gd-ov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483600;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}',
    '#gd-ov.open{display:flex}',
    '#gd-dlg{box-sizing:border-box;margin:0;border:1px solid #e2ded6;border-radius:22px;padding:0;width:900px;width:max(520px,min(900px,calc((100vh - 310px)*1.6)));max-width:100%;max-height:100%;overflow:hidden;background:#fff;color:#1b1b1b;',
    'font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.35)}',
    '#gd-dlg .gd-in{display:grid;gap:14px;padding:18px;overflow:auto;-webkit-overflow-scrolling:touch;max-height:calc(100vh - 24px);box-sizing:border-box}',
    '#gd-dlg .gd-head{display:flex;align-items:center;gap:12px}',
    '#gd-dlg .gd-head h3{margin:0;font-size:21px;flex:1}',
    '#gd-dlg .gd-count{color:#6b6b6b;font-size:14px;font-variant-numeric:tabular-nums}',
    '#gd-dlg .gd-x,#gd-dlg .gd-arrow{width:44px;height:44px;border-radius:50%;border:1px solid #e2ded6;background:#fff;color:#1b1b1b;font-size:18px;cursor:pointer;flex:none;padding:0}',
    '#gd-dlg .gd-x:hover,#gd-dlg .gd-arrow:hover:not(:disabled){border-color:var(--gd-accent);color:var(--gd-accent)}',
    '#gd-dlg .gd-arrow:disabled{opacity:.35;cursor:default}',
    '#gd-dlg .gd-stage{position:relative;border-radius:12px;overflow:hidden;border:1px solid #e2ded6;background:#fff;perspective:1400px;touch-action:pan-y;user-select:none;-webkit-user-select:none}',
    '#gd-dlg .gd-page{position:relative}',
    '#gd-dlg .gd-page img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;object-position:top left;max-width:100%}',
    '#gd-dlg .gd-page.gd-next{animation:gdNext .45s ease both;transform-origin:left center}',
    '#gd-dlg .gd-page.gd-prev{animation:gdPrev .45s ease both;transform-origin:right center}',
    '@keyframes gdNext{from{transform:rotateY(-14deg) translateX(18px);opacity:.25}}',
    '@keyframes gdPrev{from{transform:rotateY(14deg) translateX(-18px);opacity:.25}}',
    '#gd-dlg .gd-hl{position:absolute;border:3px solid var(--gd-accent);border-radius:12px;box-shadow:0 0 0 9999px rgba(20,10,12,.38);pointer-events:none;animation:gdHl 1.8s ease-in-out infinite}',
    '@keyframes gdHl{50%{border-color:#fff}}',
    '#gd-dlg .gd-cap{display:grid;gap:4px;min-height:5.2em}',
    '#gd-dlg .gd-cap h4{margin:0;font-size:19px}',
    '#gd-dlg .gd-cap p{margin:0;color:#6b6b6b;max-width:70ch}',
    '#gd-dlg .gd-nav{display:flex;align-items:center;gap:12px}',
    '#gd-dlg .gd-dots{flex:1;display:flex;justify-content:center;gap:7px}',
    '#gd-dlg .gd-dot{width:9px;height:9px;border-radius:50%;border:0;padding:0;background:#e2ded6;cursor:pointer}',
    '#gd-dlg .gd-dot[aria-current="true"]{background:var(--gd-accent);width:22px;border-radius:5px}',
    '#gd-dlg .gd-note{margin:0;font-size:13px;color:#6b6b6b}',
    '@media (prefers-reduced-motion:reduce){#gd-dlg .gd-page.gd-next,#gd-dlg .gd-page.gd-prev,#gd-dlg .gd-hl,#suite-guida.gd-new{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'suite-guida'; btn.textContent = '?';
  btn.title = 'Guida di ' + NAMES[app]; btn.setAttribute('aria-label', 'Guida di ' + NAMES[app]);
  btn.style.setProperty('--gd-accent', accent);
  var seenKey = 'suiteGuidaVista_' + app, seen = false;
  try { seen = localStorage.getItem(seenKey) === '1'; } catch (e) {}
  if (!seen) btn.classList.add('gd-new');
  document.body.appendChild(btn);

  // subito a destra del pulsante Home, alla stessa altezza: si parte dalla posizione fissa di Home
  // (non dall'altezza della finestra, che su iPad cambia con la barra di Safari)
  function place() {
    var h = document.getElementById('suite-home');
    if (!h || !h.offsetWidth) return;
    var cs = getComputedStyle(h), left = parseFloat(cs.left), bottom = parseFloat(cs.bottom);
    if (isNaN(left)) left = 14; if (isNaN(bottom)) bottom = 14;
    btn.style.left = Math.round(left + h.offsetWidth + 8) + 'px';
    btn.style.bottom = Math.round(bottom + (h.offsetHeight - btn.offsetHeight) / 2) + 'px';
  }
  place(); window.addEventListener('resize', place); window.addEventListener('load', place); setTimeout(place, 500);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  var ov = document.createElement('div');
  ov.id = 'gd-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Guida di ' + NAMES[app]);
  var dlg = document.createElement('div');
  dlg.id = 'gd-dlg'; dlg.style.setProperty('--gd-accent', accent);
  dlg.innerHTML =
    '<div class="gd-in">' +
      '<div class="gd-head"><h3>Guida · ' + NAMES[app] + '</h3><span class="gd-count"></span><button type="button" class="gd-x" aria-label="Chiudi">×</button></div>' +
      '<div class="gd-stage"><div class="gd-page"><img alt=""><div class="gd-hl"></div></div></div>' +
      '<div class="gd-cap"><h4></h4><p></p></div>' +
      '<div class="gd-nav"><button type="button" class="gd-arrow gd-prevb" aria-label="Pagina precedente">←</button><div class="gd-dots"></div><button type="button" class="gd-arrow gd-nextb" aria-label="Pagina successiva">→</button></div>' +
      '<p class="gd-note">' + (NOTES[app] || 'Schermate con dati di esempio.') + ' Sfoglia con le frecce o col dito.</p>' +
    '</div>';
  ov.appendChild(dlg);
  document.body.appendChild(ov);
  function apri() { ov.classList.add('open'); var x = q('.gd-x'); if (x) try { x.focus({ preventScroll: true }); } catch (e) {} }
  function chiudi() { ov.classList.remove('open'); }
  var q = function (s) { return dlg.querySelector(s); };
  var page = 0;
  function show(dir) {
    var pg = pages[page], img = q('.gd-page img'), hl = q('.gd-hl'), h = pg.hl;
    img.src = base + pg.img; img.alt = NAMES[app] + ': ' + pg.t;
    hl.style.display = h ? '' : 'none';
    if (h) { hl.style.left = h.x * 100 + '%'; hl.style.top = h.y * 100 + '%'; hl.style.width = h.w * 100 + '%'; hl.style.height = h.h * 100 + '%'; }
    q('.gd-cap h4').textContent = pg.t; q('.gd-cap p').textContent = pg.d;
    q('.gd-count').textContent = (page + 1) + ' / ' + pages.length;
    q('.gd-prevb').disabled = page === 0; q('.gd-nextb').disabled = page === pages.length - 1;
    q('.gd-dots').innerHTML = pages.map(function (_, i) { return '<button type="button" class="gd-dot" data-i="' + i + '" aria-label="Pagina ' + (i + 1) + '"' + (i === page ? ' aria-current="true"' : '') + '></button>'; }).join('');
    var el = q('.gd-page'); el.classList.remove('gd-next', 'gd-prev');
    if (dir) { void el.offsetWidth; el.classList.add(dir > 0 ? 'gd-next' : 'gd-prev'); }
  }
  function go(d) { var n = Math.max(0, Math.min(pages.length - 1, page + d)); if (n !== page) { page = n; show(d); } }
  btn.addEventListener('click', function () {
    page = 0; show(0);
    btn.classList.remove('gd-new'); try { localStorage.setItem(seenKey, '1'); } catch (e) {}
    apri();
  });
  q('.gd-x').addEventListener('click', chiudi);
  q('.gd-prevb').addEventListener('click', function () { go(-1); });
  q('.gd-nextb').addEventListener('click', function () { go(1); });
  q('.gd-dots').addEventListener('click', function (e) { var d = e.target.closest('.gd-dot'); if (!d) return; var n = +d.getAttribute('data-i'); if (n !== page) { var dir = n > page ? 1 : -1; page = n; show(dir); } });
  ov.addEventListener('click', function (e) { if (e.target === ov) chiudi(); });
  // i tasti restano nella guida: non arrivano all'app sotto (es. Canc in Lavagna)
  ov.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape') { e.preventDefault(); chiudi(); }
    e.stopPropagation();
  });
  var sx = null, st = q('.gd-stage');
  st.addEventListener('pointerdown', function (e) { sx = e.clientX; });
  st.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
})();
