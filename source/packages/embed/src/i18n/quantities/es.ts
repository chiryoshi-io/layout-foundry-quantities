// Español: textos de <layout-foundry-quantities> (ui), de sus resultados (core, en core-es.ts) y de los
// mensajes del código compartido (shared).
//
// REDACTADO POR MÁQUINA (machine-drafted). A native Spanish speaker must check this file and core-es.ts
// before they are promoted to shops or a listing names Spanish. Register: "tú", as Spanish DIY shops
// and Shopify's Spanish admin write; plain and friendly, as COPY-STYLE.md asks in English. Intro
// sentences after the product name stay lower case, as Spanish writes after a colon. A no-break space
// goes before "%" (10 %); quotes are « ».
//
// Glossary (Spanish DIY and building-material wording, checked 12 October 2026):
//   pack              el paquete
//   tile / plank / slab  la baldosa / la lama / la losa
//   wallpaper drop    la tira; pattern repeat el rapport ("la repetición del dibujo", shown on each label);
//                     match el casamiento: straight match casamiento recto, half-drop casamiento desplazado
//                     ("las siguientes tiras tendrán que desplazarse en vertical hasta que encaje el dibujo";
//                     "desplazado" is not confirmed as the trade word: check with a native speaker)
//   paint tin         el bote; spread rate el rendimiento (m²/L); coat la mano
//   deck board        la tabla (tarima exterior); joist el rastrel; joist spacing la separación entre rastreles
//   fence panel       el panel; post el poste; gravel board el zócalo (de hormigón): not confirmed
//   gravel            la grava; density la densidad (t/m³); bag el saco; depth el espesor
//   turf              el césped en rollo; lawn el césped
//   allowance         el margen; waste el sobrante; rounding el redondeo; leftover el sobrante
//   basket            el carrito (Shopify's Spanish themes: "Agregar al carrito")
// Units stay as the shop set them (cm, m, m², L, kg, in, ft). Decimals take a comma (2,5 L).

import type { QuantitiesSharedMessages } from "./shared-en";
import type { QuantitiesUiMessages } from "./ui-en";

export const ui: QuantitiesUiMessages = {
  "title.packs": "Calcula cuántos paquetes necesitas",
  "title.boards": "Calcula cuántas tablas necesitas",
  "title.wallpaper": "Calcula cuántos rollos necesitas",
  "title.paint": "Calcula cuánta pintura necesitas",
  "title.fencing": "Calcula cuántos paneles y postes necesitas",
  "title.gravel": "Calcula cuántos sacos necesitas",
  "title.turf": "Calcula cuántos rollos necesitas",

  "intro.named": "{name}: {intro}",
  "intro.privacy": "Tus medidas se quedan en este navegador.",
  "intro.wallpaper": "cada rollo mide {width} de ancho y {length} de largo.",
  "intro.wallpaperRepeat": "cada rollo mide {width} de ancho y {length} de largo, con un rapport de {repeat} y casamiento {match}.",
  "intro.matchHalfDrop": "desplazado",
  "intro.matchStraight": "recto",
  "intro.pieces": "{pieces} de {width} × {length} por paquete.",
  "intro.coverage": "cada paquete cubre {area}.",
  "intro.paintLitre": "un litro cubre {area} por mano. Botes: {tins}.",
  "intro.paintGallon": "un galón cubre {area} por mano. Botes: {tins}.",
  "intro.decking": "cada tabla mide {width} de ancho y {length} de largo.",
  "intro.deckingPack": "cada tabla mide {width} de ancho y {length} de largo, {boards} por paquete.",
  "intro.fencing": "cada panel mide {panel} de ancho, con postes de {post} de ancho.",
  "intro.gravel": "cada saco contiene {mass}.",
  "intro.turfSize": "cada rollo mide {width} de ancho y {length} de largo.",
  "intro.turfCoverage": "cada rollo cubre {area}.",
  "n.piece": { one: "{count} pieza", other: "{count} piezas" },
  "n.board": { one: "{count} tabla", other: "{count} tablas" },
  "mass.tonnes": { one: "{count} tonelada", other: "{count} toneladas" },
  "config.error": "Esta calculadora no está bien configurada: {errors}",

  "button.addWall": "Añadir una pared",
  "button.removeWall": "Quitar la última pared",
  "assumptions": "Supuestos",
  "field.wallHeight": "Altura de las paredes ({unit})",
  "field.wallWidth": "Ancho de la pared {number} ({unit})",
  "field.doors": "Puertas",
  "field.windows": "Ventanas",
  "field.coats": "Manos",
  "field.run": "Longitud de la valla ({unit})",
  "field.gravelBoards": "Contar zócalos, uno bajo cada panel",
  "field.deckWidth": "Ancho de la tarima, a lo ancho de las tablas ({unit})",
  "field.deckLength": "Largo de la tarima, en el sentido de las tablas ({unit})",
  "field.areaWidth": "Ancho de la zona ({unit})",
  "field.areaLength": "Largo de la zona ({unit})",
  "field.surfaceWidth": "Ancho de la superficie ({unit})",
  "field.surfaceLength": "Largo de la superficie ({unit})",
  "field.floorWidth": "Ancho del suelo ({unit})",
  "field.floorLength": "Largo del suelo ({unit})",
  "field.lawnWidth": "Ancho del césped ({unit})",
  "field.lawnLength": "Largo del césped ({unit})",
  "field.depth": "Espesor ({unit})",
  "field.extraCuts": "Margen para cortes (%)",
  "field.extraBreakages": "Margen para cortes y roturas (%)",
  "field.extraSpreading": "Margen para extendido y asentamiento (%)",
  "field.extraEdges": "Margen para cortes y bordes (%)",

  "status.enter": "Introduce tus medidas para ver la cantidad.",
  "status.cannotStart": "La calculadora de cantidades no ha podido iniciarse en este navegador.",

  "caption.tiles": "Esquema de la colocación. Las piezas sombreadas van cortadas.",
  "caption.tilesPart": "Solo se dibuja parte de la colocación. El texto la cubre entera.",
  "caption.wallpaper": "Esquema de las tiras de cada pared, una al lado de otra.",
  "caption.fence": "Esquema de la valla. Un panel sombreado va cortado.",
  "caption.fencePart": "Solo se dibuja parte de la valla. El texto la cubre entera.",
  "svg.tiles": "Colocación de {width} por {length}: {count} piezas dibujadas, {cut} de ellas cortadas. El texto de al lado da el resultado completo.",
  "svg.wallpaper": "{walls} con {drops} de papel pintado. El texto de al lado da el resultado completo.",
  "svg.fence": "Valla dibujada con {panels} y {posts}. El texto de al lado da el resultado completo.",
  "n.wall": { one: "{count} pared", other: "{count} paredes" },
  "n.drop": { one: "{count} tira", other: "{count} tiras" },
  "n.panel": { one: "{count} panel", other: "{count} paneles" },
  "n.post": { one: "{count} poste", other: "{count} postes" },

  "action.default": "Añadir {quantity} {unit} al carrito",
  "unit.pack": { one: "paquete", other: "paquetes" },
  "unit.roll": { one: "rollo", other: "rollos" },
  "unit.tin": { one: "bote", other: "botes" },
  "unit.board": { one: "tabla", other: "tablas" },
  "unit.panel": { one: "panel", other: "paneles" },
  "unit.bag": { one: "saco", other: "sacos" },
};

export const shared: QuantitiesSharedMessages = {
  "shared.cannotStart": "La calculadora de cantidades no ha podido iniciarse en este navegador.",
  "shared.somethingWrong": "Algo ha fallado.",
  "shared.closed": "La calculadora de cantidades se ha cerrado.",
  "shared.coverage": "El ajuste coverage «{value}» debe ser una superficie, como «1.44» o «1.44 m2».",
  "shared.tileSize": "El ajuste tile-size «{value}» debe tener la forma «30x60».",
  "shared.spreadRateGallon": "El ajuste spread-rate «{value}» debe ser una superficie por galón, como «400 sq ft/gal».",
  "shared.spreadRateLitre": "El ajuste spread-rate «{value}» debe ser una superficie por litro, como «12» o «12 m2/l».",
  "shared.tinSizes": "El ajuste tin-sizes «{value}» debe indicar hasta {max} tamaños de bote de 0,05 a 100 litros, como «1L, 2.5L, 5L».",
  "shared.density": "El ajuste density «{value}» debe ser en toneladas por m³, de 0,1 a 5, como «1.6».",
  "shared.bagSize": "El ajuste bag-size «{value}» debe ser un peso de 0,1 kg a 5 toneladas, como «20kg» o «850kg».",
  "shared.notLength": "El ajuste {name} «{value}» no es una longitud entre {min} y {max} mm.",
  "shared.notWhole": "El ajuste {name} «{value}» debe ser un número entero de {min} a {max}.",
  "shared.notNumber": "El ajuste {name} «{value}» debe ser un número de {min} a {max}.",
  "shared.notOneOf": "El ajuste {name} «{value}» debe ser uno de estos: {options}.",
  "shared.needsWallpaper": "El papel pintado necesita los ajustes roll-width y roll-length.",
  "shared.needsPaint": "La pintura necesita los ajustes spread-rate y tin-sizes.",
  "shared.needsDecking": "La tarima necesita el ajuste tile-size: el ancho que cubre la tabla × su largo, como 14.4x360.",
  "shared.needsFencing": "La valla necesita el ajuste panel-width.",
  "shared.needsGravel": "La grava necesita los ajustes density y bag-size.",
  "shared.needsTurf": "El césped en rollo necesita los ajustes roll-width y roll-length, o coverage (superficie por rollo).",
  "shared.needsPacks": "Indica coverage (superficie por paquete), o tile-size con pieces-per-pack.",
};
