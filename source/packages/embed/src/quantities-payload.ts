// The lf-quantity event payload of <layout-foundry-quantities>. Pure functions, so the documented shape is
// unit-tested in Node; README.md documents every field. It imports types only: the result view
// (quantities-view.ts) brings it, and the element names the event itself (src/quantities.ts).

import type { QuantityResult } from "./quantities-core";

export interface QuantityDetail {
  version: 1;
  product: QuantityResult["product"];
  unit: QuantityResult["unit"];
  quantity: number;             // whole packs, rolls, tins, boards, panels or bags: put this in the host's quantity field
  confirmed: boolean;           // true when the shopper pressed the confirm button
  method: QuantityResult["method"];
  areaMm2: number;
  allowancePercent: number;
  piecesPerPack: number | null;
  piecesBought: number | null;
  summary: string;
  // Paint only: tins of each size, largest first. With more than one size, add each size's own product
  // or variant rather than `quantity` of one.
  tins?: { volumeMl: number; quantity: number }[];
}

export function buildQuantityDetail(result: QuantityResult, confirmed: boolean): QuantityDetail {
  const detail: QuantityDetail = {
    version: 1,
    product: result.product,
    unit: result.unit,
    quantity: result.quantity,
    confirmed,
    method: result.method,
    areaMm2: result.areaMm2,
    allowancePercent: result.allowancePercent,
    piecesPerPack: result.piecesPerPack,
    piecesBought: result.piecesBought,
    summary: result.summary,
  };
  if (result.tins) detail.tins = result.tins.map((t) => ({ volumeMl: t.volumeMl, quantity: t.quantity }));
  return detail;
}
