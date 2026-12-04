// Español: textos de <layout-foundry-gang-sheet>.
//
// REDACTADO POR MÁQUINA (machine-drafted). A native Spanish speaker must check this file before it is
// promoted to shops or a listing names Spanish. Register: "tú", as Shopify's Spanish admin and Spanish
// shops write; plain and friendly, as COPY-STYLE.md asks in English. Spanish quotes: « ».
// A no-break space goes before "%" (10 %), as the RAE and Fundéu advise.
//
// Glossary (checked 12 October 2026):
//   gang sheet        la hoja DTF, la hoja. Spanish DTF printers sell "DTF por metros" with designs
//                     "montados" on film (emprendedores.es and moncloa.com on DTF Barcelona); "gang sheet"
//                     shows up only on machine-translated US shops, so the plain word is used
//   builder           el creador (de hojas)
//   sheet (fixed size) la hoja
//   film              el film ("film de 80 micras", DTF Barcelona; "film DTF de 58 cm", tissus-print.com)
//   design            el diseño; spacing la separación; edge margin el margen
//   approve           aprobar
//   faint pixels      píxeles semitransparentes
//   cut line          la línea de corte; sticker la pegatina
//   basket            el carrito (the word Shopify's Spanish themes use: "Agregar al carrito")
//   efficient layout  distribución eficiente (never "óptima")
// Units stay as the shop set them: cm or in. Decimals use a comma (0,5 cm).

import type { GangSheetMessages } from "./en";

export const messages: GangSheetMessages = {
  "heading": "Crea tu hoja DTF",
  "add": "Añadir diseños",
  "yourDesigns": "Tus diseños",
  "yourSheet": "Tu hoja",
  "positions": "Posición de cada diseño",
  "assumptions": "Supuestos y redondeo",
  "approve.label": "He revisado la vista previa, los tamaños y los avisos, y apruebo esta hoja para imprimir.",
  "approve.button": "Usar esta hoja",

  "intro.film": "Film de {width} de ancho. Los diseños llevan {spacing} de separación entre sí y {margin} hasta cada borde.",
  "intro.sticker": "Es una hoja de pegatinas: cada diseño lleva una línea de corte a {margin} mm por fuera de su contorno.",
  "intro.privacy": "Tus archivos se leen en este navegador, y la tienda solo recibe la hoja cuando la apruebas.",
  "accept.note": "Archivos {kinds}. Los PNG transparentes a {dpi} DPI dan la mejor impresión. También puedes soltar los archivos aquí.",
  "config.error": "Este creador de hojas no está bien configurado: {errors}",

  "n.designs": { one: "{count} diseño", other: "{count} diseños" },
  "n.files": { one: "{count} archivo", other: "{count} archivos" },
  "n.units": { one: "{count} unidad", other: "{count} unidades" },
  "n.sheets": { one: "{count} hoja", other: "{count} hojas" },
  "n.copies": { one: "{count} copia", other: "{count} copias" },
  "n.stickers": { one: "{count} pegatina", other: "{count} pegatinas" },

  "file.notAccepted": "{name} no es un archivo {kinds}.",
  "file.tooMany": "Este creador admite hasta {designs}. Sin añadir: {files}.",
  "file.failed": "{name}: {message}",
  "status.reading": { one: "Leyendo {count} diseño…", other: "Leyendo {count} diseños…" },
  "status.removed": "Se ha quitado {name}.",
  "status.arranging": "Colocando tus diseños…",
  "status.making": "Creando tu archivo de impresión…",
  "status.ready": "Tu hoja está lista. Sigue el siguiente paso de la tienda para añadirla al carrito.",

  "design.size": "{width} × {height}, {dpi} DPI",
  "design.width": "Ancho ({unit})",
  "design.copies": "Copias",
  "design.remove": "Quitar",
  "design.removeName": "Quitar {name}",
  "warning.lowDpi":
    "La resolución efectiva es de {dpi} DPI a este tamaño, por debajo de los {suggested} DPI que recomienda esta tienda. La impresión puede verse borrosa o pixelada. Usa un original más grande o imprímelo más pequeño.",

  "cleanUp.removeWhite": "Quitar el fondo blanco",
  "cleanUp.removeBlack": "Quitar el fondo negro",
  "cleanUp.removePlain": "Quitar el fondo liso",
  "cleanUp.ofDesign": "de {name}",
  "cleanUp.faint": "Hacer opacos o transparentes los píxeles semitransparentes",
  "cleanUp.inDesign": "en {name}",
  "cleanUp.tolerance": "Tolerancia",
  "cleanUp.solidFrom": "Opaco a partir de",
  "cleanUp.forDesign": "para {name}",
  "cleanUp.percent": "{value} %",
  "cleanUp.percentOpacity": "{value} % de opacidad",
  "cleanUp.default": "{option} (predeterminado)",
  "cleanUp.before": "Antes",
  "cleanUp.after": "Después",
  "cleanUp.faintWarning":
    "El {percent} % de este diseño es tenue: {count} píxeles en parte transparentes, que en DTF pueden imprimirse moteados o débiles.",
  "cleanUp.working": "Limpiando en este dispositivo.",
  "cleanUp.check": "Revisa la imagen «después» antes de hacer el pedido.",
  "cleanUp.edgesOnly": "Solo se quita el fondo unido a los bordes, así que el mismo color dentro del diseño se mantiene.",
  "cleanUp.whiteRemoved": "Fondo blanco quitado",
  "cleanUp.blackRemoved": "Fondo negro quitado",
  "cleanUp.plainRemoved": "Fondo liso quitado",
  "cleanUp.nothingRemoved": "No hay fondo unido a los bordes, así que no se ha quitado nada",
  "cleanUp.faintFixed": {
    one: "{count} píxel semitransparente hecho opaco o transparente",
    other: "{count} píxeles semitransparentes hechos opacos o transparentes",
  },
  "cleanUp.noFaint": "No quedan píxeles semitransparentes que cambiar",
  "cleanUp.assumption":
    "Limpieza en este dispositivo: {parts}. Los tamaños y el film usado son de lo que queda por imprimir, y tus archivos originales no cambian. Revisa la imagen «después» de cada diseño antes de hacer el pedido.",
  "cleanUp.partBackground": { one: "fondo liso quitado en {count} diseño", other: "fondo liso quitado en {count} diseños" },
  "cleanUp.partFaint": {
    one: "{count} píxel semitransparente hecho opaco o transparente en {designs}",
    other: "{count} píxeles semitransparentes hechos opacos o transparentes en {designs}",
  },
  "cleanUp.designsIn": { one: "{count} diseño", other: "{count} diseños" },
  "cleanUp.both": "{first} y {second}",

  "pricing.per": "por {amount}",
  "note.prices": "Los tamaños de hoja se eligen para el total más bajo con los precios de la tienda.",
  "note.shortest": "Los tamaños de hoja se eligen para gastar el menor film en total.",
  "sheet.preview": "Vista previa de la hoja",
  "sheet.ofTotal": "Hoja {index} de {total}",
  "sheet.image": "{label}: {designs} en {width} por {length} de film. El texto de al lado da cada posición.",
  "sheet.caption": "{label}, {width} × {length}",
  "sheet.captionVariant": "{label}, {width} × {length} ({variant})",
  "answer.length": "Tu hoja mide {length} de largo. Son {units} {per}.",
  "answer.sheets": "Tus diseños caben en {sheets}: {list}.",
  "sheets.item": "{count} × {id}",
  "fact.filmWidth": "Ancho del film",
  "fact.lengthUsed": "Largo usado",
  "fact.minimumLength": "Largo mínimo",
  "fact.quantity": "Cantidad",
  "fact.quantityValue": "{quantity} ({length})",
  "fact.sheets": "Hojas",
  "fact.totalFilm": "Film total",
  "fact.placed": "Diseños colocados",
  "fact.noInk": "Film sin tinta",
  "fact.percent": "{percent} %",
  "fact.layout": "Distribución",
  "fact.shapes": "Distribución eficiente según la forma",
  "fact.rectangles": "Distribución eficiente en rectángulos",
  "fact.cutLines": "Líneas de corte",
  "fact.cutLinesValue": "{stickers}, margen de {margin} mm",
  "unplaced": {
    one: "El diseño {names} no cabe en el film, ni siquiera girado. Hazlo más pequeño para continuar.",
    other: "Los diseños {names} no caben en el film, ni siquiera girados. Hazlos más pequeños para continuar.",
  },
  "table.design": "Diseño",
  "table.across": "Desde la izquierda",
  "table.down": "Desde arriba",
  "table.size": "Tamaño",
  "table.turned": "Girado",
  "table.yes": "Sí",
  "table.no": "No",
  "table.onSheet": "Hoja {index}: {name}",
  "table.copy": "{name} (copia {copy})",
  "size.pair": "{width} × {height}",
  "assume.rounding": "Los tamaños se redondean al milímetro más cercano. Los diseños mantienen {spacing} entre sí y {margin} hasta cada borde.",
  "assume.trim": "Los bordes transparentes se recortan, así que cada tamaño es la parte visible del diseño.",
  "assume.shapes":
    "La distribución según la forma encaja los diseños por su contorno visible, y aquí ha dado una hoja más corta que con rectángulos. Es una distribución eficiente, no la más corta demostrada.",
  "assume.rectangles": "Los diseños se colocan como rectángulos. Es una distribución eficiente, no la más corta demostrada.",
  "assume.length": "El largo se redondea hacia arriba a unidades enteras {per}. El film sin tinta es film que pagas y que no lleva ningún diseño.",
  "assume.lengthMinimum":
    "El largo se redondea hacia arriba a unidades enteras {per}, con un mínimo de {minimum}. El film sin tinta es film que pagas y que no lleva ningún diseño.",
  "assume.sheets": "{note} Cada hoja se cobra por su largo completo. El film sin tinta es film que pagas y que no lleva ningún diseño.",
  "assume.cutLines":
    "Las líneas de corte pasan a {margin} mm por fuera del contorno impreso de cada diseño, redondeadas hacia fuera. Los huecos dentro de un diseño no se cortan, y las partes separadas de un mismo diseño se cortan como una sola pegatina. Entre diseños hay al menos {spacing}, el doble del margen más 1 mm, para que dos líneas de corte nunca se toquen.",
  "assume.cutPdf": "El PDF lleva las líneas de corte en el color directo CutContour, que leen los programas de impresión y corte.",
  "assume.cutSvg": "Las líneas de corte van en un archivo SVG aparte, al tamaño exacto de la hoja.",

  "shared.cannotStart": "La herramienta de distribución no ha podido iniciarse en este navegador.",
  "shared.somethingWrong": "Algo ha fallado.",
  "shared.closed": "La herramienta de distribución se ha cerrado.",
  "shared.onlyPngJpg": "Solo se admiten archivos PNG y JPG.",
  "shared.transparent": "Esta imagen es totalmente transparente, así que no hay nada que imprimir.",
  "shared.jpgDamaged": "El archivo JPG está dañado o incompleto.",
  "shared.notPng": "Este archivo no es un PNG.",
  "shared.pngIncomplete": "El archivo PNG está incompleto.",
  "shared.pngNoHeader": "El archivo PNG no tiene cabecera.",
  "shared.cannotRead": "Este navegador no puede leer la imagen.",
  "shared.fileTooLarge": "El archivo supera los {mb} MB, así que el creador no puede abrirlo.",
  "shared.noSize": "El archivo no indica un tamaño de imagen válido.",
  "shared.imageTooLarge":
    "La imagen mide {width} × {height} px ({megapixels} megapíxeles). El creador abre imágenes de hasta {side} px por lado y {limit} megapíxeles.",
  "shared.widthTooSmall": "El ancho debe ser de al menos 1 mm.",
  "shared.jpgNoTransparency":
    "Los archivos JPG no tienen transparencia, así que el fondo se imprimirá como un bloque sólido. Usa un PNG transparente si puedes.",
  "shared.pngNoTransparency": "Este PNG no tiene píxeles transparentes, así que se imprimirá todo su rectángulo. Comprueba que se quitó el fondo.",
  "shared.assumedDpi": "El archivo no indica su resolución, así que hemos supuesto {dpi} DPI. Indica el ancho que quieras en cm o pulgadas.",
  "shared.largeFile": "Es un archivo muy grande ({mb} MB, {megapixels} megapíxeles). Puede ir lento en móviles y ordenadores antiguos.",
  "shared.tooWideBoth":
    "A {width} × {height} mm, este diseño es más ancho que el film imprimible ({film} mm) en los dos sentidos, así que no se puede colocar. Hazlo más pequeño.",
  "shared.tooWide": "A {width} mm de ancho, este diseño es más ancho que el film imprimible ({film} mm). Solo cabe si se gira.",
  "shared.keptBackground": "Quitar el fondo no dejaría nada que imprimir, así que lo hemos mantenido.",
  "shared.keptFaint": "Hacer transparentes los píxeles semitransparentes no dejaría nada que imprimir, así que los hemos mantenido.",
  "shared.cleanUpInvalid": "Los ajustes de limpieza no son válidos.",
  "shared.notImported": "El diseño «{id}» no se ha importado.",
  "shared.missing": "Faltan algunos diseños: {ids}.",
  "shared.cutMargin": "El margen de la línea de corte debe estar entre {min} y {max} mm.",
  "shared.noImage": "No se ha recibido ninguna imagen para el diseño «{id}».",
  "shared.notPngJpg": "El diseño «{id}» no es un PNG ni un JPG.",
  "shared.cannotDraw": "Este navegador no puede dibujar la hoja. Prueba a exportar en PDF.",
  "shared.tooWideSheet": "La hoja mide {width} px de ancho, más que el límite de {max} px del navegador. Exporta en PDF.",
  "shared.wholePixels": "El tamaño de la hoja debe ser en píxeles enteros, de al menos 1 × 1.",
  "shared.notLength": "El ajuste {name} «{value}» no es una longitud entre {min} y {max} mm.",
  "shared.notWhole": "El ajuste {name} «{value}» debe ser un número entero de {min} a {max}.",
  "shared.notNumber": "El ajuste {name} «{value}» debe ser un número de {min} a {max}.",
  "shared.notOneOf": "El ajuste {name} «{value}» debe ser uno de estos: {options}.",
  "shared.cleanUpSetting": "El ajuste clean-up «{value}» solo puede incluir background y faint.",
  "shared.cutLinesSetting": "El ajuste cut-lines «{value}» debe ser un margen de 0 a {max} mm, por ejemplo 1.5.",
  "shared.noPrintableWidth": "Los márgenes de los bordes no dejan ancho imprimible.",
  "shared.acceptSetting": "El ajuste accept «{value}» solo puede incluir png y jpg.",
  "shared.variantsSetting": "El ajuste sheet-variants «{value}» debe tener la forma «small:50, large:100:1500».",
  "shared.pricingSetting": "El ajuste pricing-unit «{value}» debe tener la forma «per 10 cm» o «per 12 in».",
};
