// Italiano: testi di <layout-foundry-gang-sheet>.
//
// REDATTO A MACCHINA (machine-drafted). A native Italian speaker must check this file before it is
// promoted to shops or a listing names Italian. Register: "tu", as Shopify's Italian admin and Italian
// web shops write; plain and friendly, as COPY-STYLE.md asks in English. Italian quotes: « ».
// Percentages take no space (10%), as Italian usually writes them.
//
// Glossary (checked 12 October 2026):
//   gang sheet        il foglio DTF, il foglio. Italian DTF printers sell "stampa DTF al metro" on
//                     "pellicola DTF"; "gang sheet" appears only in English-language app listings, so the
//                     plain word is used
//   builder           il configuratore (the usual Italian word for a product builder on a shop)
//   sheet (fixed size) il foglio
//   film              la pellicola (pellicola DTF)
//   design            la grafica, le grafiche ("carica le tue grafiche"); spacing la spaziatura;
//                     edge margin il margine
//   approve           approvare
//   faint pixels      pixel semitrasparenti
//   cut line          la linea di taglio; sticker l'adesivo
//   basket            il carrello
//   efficient layout  disposizione efficiente (never "ottimale")
// Units stay as the shop set them: cm or in. Decimals use a comma (0,5 cm).

import type { GangSheetMessages } from "./en";

export const messages: GangSheetMessages = {
  "heading": "Crea il tuo foglio DTF",
  "add": "Aggiungi grafiche",
  "yourDesigns": "Le tue grafiche",
  "yourSheet": "Il tuo foglio",
  "positions": "Posizione di ogni grafica",
  "assumptions": "Ipotesi e arrotondamenti",
  "approve.label": "Ho controllato l'anteprima, le misure e gli eventuali avvisi, e approvo questo foglio per la stampa.",
  "approve.button": "Usa questo foglio",

  "intro.film": "Pellicola larga {width}. Le grafiche sono distanziate di {spacing}, a {margin} da ogni bordo.",
  "intro.sticker": "È un foglio di adesivi: ogni grafica ha una linea di taglio a {margin} mm fuori dal suo contorno.",
  "intro.privacy": "I tuoi file vengono letti in questo browser, e il negozio riceve il foglio solo dopo che lo approvi.",
  "accept.note": "File {kinds}. I PNG trasparenti a {dpi} DPI danno la stampa migliore. Puoi anche trascinare i file qui.",
  "config.error": "Questo configuratore non è impostato correttamente: {errors}",

  "n.designs": { one: "{count} grafica", other: "{count} grafiche" },
  "n.files": { one: "{count} file", other: "{count} file" },
  "n.units": { one: "{count} unità", other: "{count} unità" },
  "n.sheets": { one: "{count} foglio", other: "{count} fogli" },
  "n.copies": { one: "{count} copia", other: "{count} copie" },
  "n.stickers": { one: "{count} adesivo", other: "{count} adesivi" },

  "file.notAccepted": "{name} non è un file {kinds}.",
  "file.tooMany": "Questo configuratore accetta fino a {designs}. Non aggiunti: {files}.",
  "file.failed": "{name}: {message}",
  "status.reading": { one: "Lettura di {count} grafica…", other: "Lettura di {count} grafiche…" },
  "status.removed": "Rimosso: {name}.",
  "status.arranging": "Disposizione delle tue grafiche…",
  "status.making": "Creazione del file di stampa…",
  "status.ready": "Il tuo foglio è pronto. Segui il passaggio successivo del negozio per aggiungerlo al carrello.",

  "design.size": "{width} × {height}, {dpi} DPI",
  "design.width": "Larghezza ({unit})",
  "design.copies": "Copie",
  "design.remove": "Rimuovi",
  "design.removeName": "Rimuovi {name}",
  "warning.lowDpi":
    "La risoluzione effettiva è di {dpi} DPI a questa misura, sotto i {suggested} DPI consigliati da questo negozio. La stampa potrebbe risultare sfocata o sgranata. Usa un originale più grande o stampala più piccola.",

  "cleanUp.removeWhite": "Rimuovi lo sfondo bianco",
  "cleanUp.removeBlack": "Rimuovi lo sfondo nero",
  "cleanUp.removePlain": "Rimuovi lo sfondo uniforme",
  "cleanUp.ofDesign": "di {name}",
  "cleanUp.faint": "Rendi pieni o trasparenti i pixel semitrasparenti",
  "cleanUp.inDesign": "nella grafica {name}",
  "cleanUp.tolerance": "Tolleranza",
  "cleanUp.solidFrom": "Pieni da",
  "cleanUp.forDesign": "per {name}",
  "cleanUp.percent": "{value}%",
  "cleanUp.percentOpacity": "{value}% di opacità",
  "cleanUp.default": "{option} (predefinito)",
  "cleanUp.before": "Prima",
  "cleanUp.after": "Dopo",
  "cleanUp.faintWarning":
    "Il {percent}% di questa grafica è tenue: {count} pixel in parte trasparenti, che in DTF possono stamparsi a chiazze o sbiaditi.",
  "cleanUp.working": "Pulizia su questo dispositivo.",
  "cleanUp.check": "Controlla l'immagine «dopo» prima di ordinare.",
  "cleanUp.edgesOnly": "Viene rimosso solo lo sfondo collegato ai bordi, quindi lo stesso colore all'interno della grafica resta.",
  "cleanUp.whiteRemoved": "Sfondo bianco rimosso",
  "cleanUp.blackRemoved": "Sfondo nero rimosso",
  "cleanUp.plainRemoved": "Sfondo uniforme rimosso",
  "cleanUp.nothingRemoved": "Nessuno sfondo collegato ai bordi, quindi non è stato rimosso nulla",
  "cleanUp.faintFixed": {
    one: "{count} pixel semitrasparente reso pieno o trasparente",
    other: "{count} pixel semitrasparenti resi pieni o trasparenti",
  },
  "cleanUp.noFaint": "Nessun pixel semitrasparente rimasto da cambiare",
  "cleanUp.assumption":
    "Pulizia su questo dispositivo: {parts}. Le misure e la pellicola usata si riferiscono a ciò che resta da stampare, e i tuoi file originali non cambiano. Controlla l'immagine «dopo» di ogni grafica prima di ordinare.",
  "cleanUp.partBackground": { one: "sfondo uniforme rimosso da {count} grafica", other: "sfondo uniforme rimosso da {count} grafiche" },
  "cleanUp.partFaint": {
    one: "{count} pixel semitrasparente reso pieno o trasparente in {designs}",
    other: "{count} pixel semitrasparenti resi pieni o trasparenti in {designs}",
  },
  "cleanUp.designsIn": { one: "{count} grafica", other: "{count} grafiche" },
  "cleanUp.both": "{first} e {second}",

  "pricing.per": "per {amount}",
  "note.prices": "Le misure dei fogli sono scelte per il totale più basso con i prezzi del negozio.",
  "note.shortest": "Le misure dei fogli sono scelte per usare meno pellicola in totale.",
  "sheet.preview": "Anteprima del foglio",
  "sheet.ofTotal": "Foglio {index} di {total}",
  "sheet.image": "{label}: {designs} su {width} per {length} di pellicola. Il testo accanto indica ogni posizione.",
  "sheet.caption": "{label}, {width} × {length}",
  "sheet.captionVariant": "{label}, {width} × {length} ({variant})",
  "answer.length": "Il tuo foglio è lungo {length}. Sono {units} {per}.",
  "answer.sheets": "Le tue grafiche stanno su {sheets}: {list}.",
  "sheets.item": "{count} × {id}",
  "fact.filmWidth": "Larghezza della pellicola",
  "fact.lengthUsed": "Lunghezza usata",
  "fact.minimumLength": "Lunghezza minima",
  "fact.quantity": "Quantità",
  "fact.quantityValue": "{quantity} ({length})",
  "fact.sheets": "Fogli",
  "fact.totalFilm": "Pellicola totale",
  "fact.placed": "Grafiche posizionate",
  "fact.noInk": "Pellicola senza inchiostro",
  "fact.percent": "{percent}%",
  "fact.layout": "Disposizione",
  "fact.shapes": "Disposizione efficiente per forma",
  "fact.rectangles": "Disposizione efficiente a rettangoli",
  "fact.cutLines": "Linee di taglio",
  "fact.cutLinesValue": "{stickers}, margine {margin} mm",
  "unplaced": {
    one: "La grafica {names} non entra nella pellicola, nemmeno ruotata. Riducila per continuare.",
    other: "Le grafiche {names} non entrano nella pellicola, nemmeno ruotate. Riducile per continuare.",
  },
  "table.design": "Grafica",
  "table.across": "Da sinistra",
  "table.down": "Dall'alto",
  "table.size": "Misura",
  "table.turned": "Ruotata",
  "table.yes": "Sì",
  "table.no": "No",
  "table.onSheet": "Foglio {index}: {name}",
  "table.copy": "{name} (copia {copy})",
  "size.pair": "{width} × {height}",
  "assume.rounding": "Le misure sono arrotondate al millimetro più vicino. Le grafiche mantengono {spacing} tra loro e {margin} da ogni bordo.",
  "assume.trim": "I bordi trasparenti vengono rifilati, quindi ogni misura è la parte visibile della grafica.",
  "assume.shapes":
    "La disposizione per forma incastra le grafiche secondo il loro contorno visibile, e qui ha dato un foglio più corto rispetto ai rettangoli. È una disposizione efficiente, non la più corta dimostrata.",
  "assume.rectangles": "Le grafiche sono posizionate come rettangoli. È una disposizione efficiente, non la più corta dimostrata.",
  "assume.length": "La lunghezza è arrotondata per eccesso a unità intere {per}. La pellicola senza inchiostro è pellicola che paghi ma che non porta nessuna grafica.",
  "assume.lengthMinimum":
    "La lunghezza è arrotondata per eccesso a unità intere {per}, con un minimo di {minimum}. La pellicola senza inchiostro è pellicola che paghi ma che non porta nessuna grafica.",
  "assume.sheets": "{note} Ogni foglio è fatturato per tutta la sua lunghezza. La pellicola senza inchiostro è pellicola che paghi ma che non porta nessuna grafica.",
  "assume.cutLines":
    "Le linee di taglio passano a {margin} mm fuori dal contorno stampato di ogni grafica, arrotondate verso l'esterno. I fori all'interno di una grafica non vengono tagliati, e le parti separate di una stessa grafica vengono tagliate come un solo adesivo. Le grafiche distano almeno {spacing}, il doppio del margine più 1 mm, così due linee di taglio non si toccano mai.",
  "assume.cutPdf": "Il PDF contiene le linee di taglio nel colore spot CutContour, che i software di stampa e taglio leggono.",
  "assume.cutSvg": "Le linee di taglio arrivano in un file SVG separato, alla misura esatta del foglio.",

  "shared.cannotStart": "Lo strumento di disposizione non è riuscito ad avviarsi in questo browser.",
  "shared.somethingWrong": "Qualcosa è andato storto.",
  "shared.closed": "Lo strumento di disposizione è stato chiuso.",
  "shared.onlyPngJpg": "Sono supportati solo file PNG e JPG.",
  "shared.transparent": "Questa immagine è completamente trasparente, quindi non c'è niente da stampare.",
  "shared.jpgDamaged": "Il file JPG è danneggiato o incompleto.",
  "shared.notPng": "Questo file non è un PNG.",
  "shared.pngIncomplete": "Il file PNG è incompleto.",
  "shared.pngNoHeader": "Il file PNG non ha un'intestazione.",
  "shared.cannotRead": "Questo browser non riesce a leggere l'immagine.",
  "shared.fileTooLarge": "Il file supera i {mb} MB, quindi il configuratore non può aprirlo.",
  "shared.noSize": "Il file non indica una dimensione d'immagine utilizzabile.",
  "shared.imageTooLarge":
    "L'immagine misura {width} × {height} px ({megapixels} megapixel). Il configuratore apre immagini fino a {side} px per lato e {limit} megapixel.",
  "shared.widthTooSmall": "La larghezza deve essere di almeno 1 mm.",
  "shared.jpgNoTransparency":
    "I file JPG non hanno trasparenza, quindi lo sfondo verrà stampato come un blocco pieno. Se puoi, usa un PNG trasparente.",
  "shared.pngNoTransparency": "Questo PNG non ha pixel trasparenti, quindi verrà stampato tutto il suo rettangolo. Controlla che lo sfondo sia stato rimosso.",
  "shared.assumedDpi": "Il file non indica la sua risoluzione, quindi abbiamo ipotizzato {dpi} DPI. Imposta la larghezza che vuoi in cm o pollici.",
  "shared.largeFile": "È un file molto grande ({mb} MB, {megapixels} megapixel). Potrebbe essere lento su telefoni e computer meno recenti.",
  "shared.tooWideBoth":
    "A {width} × {height} mm questa grafica è più larga della pellicola stampabile ({film} mm) in entrambe le direzioni, quindi non può essere posizionata. Riducila.",
  "shared.tooWide": "A {width} mm di larghezza questa grafica è più larga della pellicola stampabile ({film} mm). Entra solo se ruotata.",
  "shared.keptBackground": "Rimuovere lo sfondo non lascerebbe niente da stampare, quindi l'abbiamo tenuto.",
  "shared.keptFaint": "Rendere trasparenti i pixel semitrasparenti non lascerebbe niente da stampare, quindi li abbiamo tenuti.",
  "shared.cleanUpInvalid": "Le impostazioni di pulizia non sono valide.",
  "shared.notImported": "La grafica «{id}» non è stata importata.",
  "shared.missing": "Mancano alcune grafiche: {ids}.",
  "shared.cutMargin": "Il margine della linea di taglio deve essere tra {min} e {max} mm.",
  "shared.noImage": "Nessuna immagine fornita per la grafica «{id}».",
  "shared.notPngJpg": "La grafica «{id}» non è un PNG né un JPG.",
  "shared.cannotDraw": "Questo browser non riesce a disegnare il foglio. Prova invece l'esportazione in PDF.",
  "shared.tooWideSheet": "Il foglio è largo {width} px, oltre il limite del browser di {max} px. Esporta invece in PDF.",
  "shared.wholePixels": "La dimensione del foglio deve essere in pixel interi, almeno 1 × 1.",
  "shared.notLength": "L'impostazione {name} «{value}» non è una lunghezza tra {min} e {max} mm.",
  "shared.notWhole": "L'impostazione {name} «{value}» deve essere un numero intero da {min} a {max}.",
  "shared.notNumber": "L'impostazione {name} «{value}» deve essere un numero da {min} a {max}.",
  "shared.notOneOf": "L'impostazione {name} «{value}» deve essere una di queste: {options}.",
  "shared.cleanUpSetting": "L'impostazione clean-up «{value}» può elencare solo background e faint.",
  "shared.cutLinesSetting": "L'impostazione cut-lines «{value}» deve essere un margine da 0 a {max} mm, ad esempio 1.5.",
  "shared.noPrintableWidth": "I margini dei bordi non lasciano larghezza stampabile.",
  "shared.acceptSetting": "L'impostazione accept «{value}» può elencare solo png e jpg.",
  "shared.variantsSetting": "L'impostazione sheet-variants «{value}» deve avere la forma «small:50, large:100:1500».",
  "shared.pricingSetting": "L'impostazione pricing-unit «{value}» deve avere la forma «per 10 cm» o «per 12 in».",
};
