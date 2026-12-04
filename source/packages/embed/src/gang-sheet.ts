// <layout-foundry-gang-sheet>: a gang sheet builder for a shop's product page.
// Shoppers add PNG or JPG designs, see an efficient layout on the shop's film with a text version beside it,
// approve the preview, and the element fires `lf-sheet-ready` with the print file and the quantity to buy.
// The element never uploads anything: the host page decides what to do with the files (see README.md).

import type { FixedSheetOption, FixedSheetPlan } from "../../engine/fixed-sheets";
import type { StripItemInput, StripPackResult } from "../../engine/strip";
import {
  BACKGROUND_TOLERANCE_DEFAULT,
  BACKGROUND_TOLERANCE_OPTIONS,
  cleanUpApplied,
  cleanUpChanges,
  cleanUpTotals,
  FAINT_THRESHOLD_DEFAULT,
  FAINT_THRESHOLD_OPTIONS,
  faintMatters,
  NO_CLEAN_UP,
  type CleanUpChoice,
  type CleanUpState,
} from "../../../lib/gangsheet/clean-up-rules";
import type { CutPath } from "../../../lib/gangsheet/cut-rules";
import type { DesignAsset } from "../../../lib/gangsheet/types";
import { acceptAttribute, GANG_SHEET_ATTRIBUTES, parseGangSheetConfig, quantityForLength, type GangSheetConfig } from "./config";
import { fromInputValue, toInputValue } from "./format";
import { ENGLISH_TEXT, SheetText } from "./gang-sheet-text";
import type { GangSheetKey } from "./i18n/gang-sheet/en";
import { LANGUAGES, SUPPORTED_LANGUAGES } from "./i18n/gang-sheet/index";
import { chooseLanguage } from "./i18n/translate";
import { buildSheetReadyDetail, EVENT_ERROR, EVENT_SHEET_READY, EVENT_SHEET_RESET, type PrintFile, type SheetDesignSummary } from "./payload";
import { applyStyles, baseStyles, el, template } from "./styles";
import { resolveWorkerUrl, startWorker, WorkerClient } from "./worker-client";
import type { EmbedSheetRequest, EmbedSheetResponse } from "./worker-protocol";

type Reply<T extends EmbedSheetResponse["type"]> = Extract<EmbedSheetResponse, { type: T }>;

export const WORKER_FILE = "lf-gang-sheet.worker.js";
export const PRINT_DPI = 300;
const PREVIEW_WIDTH_PX = 480;
const PREVIEW_MAX_HEIGHT_PX = 2_400;
const LIB_DPI_WARNING = /^Effective resolution is /;
/** Wait after the last clean-up answer before packing again, so a run of ticks gives one new layout. */
const CLEAN_UP_PACK_DELAY_MS = 600;
// The element's own styles, beside the shared ones in styles.ts:
// - before and after pictures for clean-up, on a checkerboard so see-through parts show;
// - the design list as block flow, with each design laid out only while near the screen. As a grid,
//   a change to one design re-laid out all of them: on the phone check, 400 clean-up ticks on 200
//   designs spent 24 s in layout and left about 230 MB of layout garbage; as block flow, 5 s and 40 MB.
const ELEMENT_STYLES =
  ".pictures canvas{max-width:64px;max-height:64px;background:repeating-conic-gradient(#d4d4d4 0 25%,#fff 0 50%) 0 0/12px 12px}" +
  "[data-designs]{display:block}[data-designs]>li+li{margin-top:8px}[data-designs]>li{content-visibility:auto;contain-intrinsic-size:auto 160px}";
/** Cut lines on the preview: process magenta, as decoration beside the written result. */
const CUT_LINE_COLOUR = "#b8155f";

interface Design {
  asset: DesignAsset;
  copies: number;
  // Clean-up (lib/gangsheet/clean-up.ts), offered when the shop sets `clean-up`. `cleanUp` is what the
  // worker last reported; `choice` changes at once when the shopper ticks a box.
  cleanUp: CleanUpState | null;
  choice: CleanUpChoice;
  cleaning: boolean;
  request: number;
  before: Blob | null;
  after: Blob | null;
}

// The parts of a design's list item that change in place, so a focused control is never replaced.
interface DesignView {
  size: HTMLElement;
  width: HTMLInputElement;
  warnings: HTMLElement;
  clean: CleanUpView | null;
}

interface CleanUpOption {
  row: HTMLElement;
  box: HTMLInputElement;
  label: HTMLElement;
  field: HTMLElement;
  select: HTMLSelectElement;
}

interface CleanUpView {
  root: HTMLElement;
  background: CleanUpOption;
  faint: CleanUpOption;
  status: HTMLElement;
  pictures: HTMLElement;
  canvases: [HTMLCanvasElement, HTMLCanvasElement];
}

interface Layout {
  packer: "rectangles" | "shapes";
  // cutPaths: a sticker sheet's cut paths in sheet mm, for the preview; null without cut lines.
  sheets: { variantId: string | null; result: StripPackResult; thumbnail: Blob; cutPaths: CutPath[] | null }[];
  unplaced: string[];
  // How fixed sheet sizes were chosen (a message key); null when the shop sells by length.
  note: "note.prices" | "note.shortest" | null;
}

const markup = `
<section class="lf" part="container" aria-labelledby="lf-title" lang="en">
  <h2 id="lf-title" part="heading" data-t="heading">Build your gang sheet</h2>
  <p class="muted" data-intro></p>
  <p class="warning" role="alert" data-config-error hidden></p>
  <div class="stack">
    <div class="row">
      <button type="button" data-add part="button" data-t="add">Add designs</button>
      <input type="file" multiple data-file class="visually-hidden" tabindex="-1" aria-hidden="true">
    </div>
    <p class="muted small" data-accept-note></p>
  </div>
  <div class="stack" data-designs-wrap hidden>
    <h3 data-t="yourDesigns">Your designs</h3>
    <ul class="stack plain-list" data-designs></ul>
  </div>
  <p role="status" aria-live="polite" data-status class="muted"></p>
  <div class="result" data-result hidden>
    <div class="stack" data-previews></div>
    <div class="stack" data-text>
      <h3 data-t="yourSheet">Your sheet</h3>
      <p class="answer" data-answer></p>
      <dl data-facts></dl>
      <div class="warning" data-unplaced hidden></div>
      <details>
        <summary data-t="positions">Position of every design</summary>
        <div class="table-wrap"><table data-positions></table></div>
      </details>
      <h4 data-t="assumptions">Assumptions and rounding</h4>
      <ul class="small" data-assumptions></ul>
    </div>
  </div>
  <div class="panel stack" data-approve hidden>
    <label class="check"><input type="checkbox" data-approve-box><span data-t="approve.label">I have checked the preview, the sizes and any warnings, and I approve this sheet for printing.</span></label>
    <div class="row"><button type="button" data-use part="button" disabled>Use this sheet</button></div>
  </div>
</section>`;

const setText = (node: Element, text: string) => {
  if (node.textContent !== text) node.textContent = text;
};
const setHidden = (node: HTMLElement, hidden: boolean) => {
  if (node.hidden !== hidden) node.hidden = hidden;
};

export class LayoutFoundryGangSheet extends HTMLElement {
  static observedAttributes = [...GANG_SHEET_ATTRIBUTES, "action-label", "lang"];

  private root: ShadowRoot;
  private config: GangSheetConfig = parseGangSheetConfig({});
  private client: WorkerClient<EmbedSheetRequest, EmbedSheetResponse> | null = null;
  private designs = new Map<string, Design>();
  private views = new Map<string, DesignView>();
  // The picture each before or after canvas shows, so an unchanged one is not drawn again.
  private drawn = new WeakMap<HTMLCanvasElement, Blob>();
  // Clean-up requests still with the worker. The sheet is packed again once none is left.
  private cleaning = 0;
  private layout: Layout | null = null;
  private generation = 0;
  private nextId = 1;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private ready = false;
  private busy = false;
  // The words on screen, in the shopper's language (English until another language has loaded).
  // Event payloads stay in English: hosts read them, not shoppers.
  private text: SheetText = ENGLISH_TEXT;
  private languageWanted = ENGLISH_TEXT.lang;
  private language: Promise<void> = Promise.resolve();
  // Resolves once the worker has started and the shopper's language has loaded; tests and hosts can await it.
  whenReady: Promise<void> = Promise.resolve();

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    applyStyles(this.root, baseStyles + ELEMENT_STYLES);
    this.root.append(template(markup));
    this.q<HTMLButtonElement>("[data-add]").addEventListener("click", () => this.q<HTMLInputElement>("[data-file]").click());
    this.q<HTMLInputElement>("[data-file]").addEventListener("change", (event) => {
      const input = event.currentTarget as HTMLInputElement;
      void this.addFiles([...(input.files ?? [])]);
      input.value = "";
    });
    const section = this.q<HTMLElement>(".lf");
    section.addEventListener("dragover", (event) => event.preventDefault());
    section.addEventListener("drop", (event) => {
      event.preventDefault();
      void this.addFiles([...(event.dataTransfer?.files ?? [])]);
    });
    this.q<HTMLInputElement>("[data-approve-box]").addEventListener("change", () => this.updateApproveButton());
    this.q<HTMLButtonElement>("[data-use]").addEventListener("click", () => void this.approve());
  }

  private q<T extends Element>(selector: string): T {
    return this.root.querySelector(selector) as T;
  }

  connectedCallback() {
    this.loadLanguage();
    this.applyConfig();
    if (!this.client) this.start();
  }

  disconnectedCallback() {
    this.client?.terminate();
    this.client = null;
    this.ready = false;
  }

  attributeChangedCallback(name: string) {
    if (!this.isConnected) return;
    if (name === "lang") return this.loadLanguage();
    const before = JSON.stringify(this.config);
    this.applyConfig();
    if (before !== JSON.stringify(this.config)) {
      this.invalidate();
      // Clean-up options and warnings depend on the settings too.
      this.renderDesigns();
      this.schedulePack();
    }
  }

  private start() {
    const url = resolveWorkerUrl(WORKER_FILE, import.meta.url, this.config.workerSrc);
    try {
      this.client = new WorkerClient(startWorker(url, `lf-gang-sheet-${this.config.printFormat}`));
    } catch {
      this.fail("config", "The layout tool could not start in this browser.");
      return;
    }
    this.whenReady = this.client.ready.then(
      () =>
        this.language.then(() => {
          this.ready = true;
          this.dispatchEvent(new CustomEvent("lf-ready", { bubbles: true, composed: true }));
        }),
      (error: Error) => this.fail("config", error.message),
    );
  }

  // The language: the element's own `lang` attribute (the shop's choice), else the page's
  // <html lang>, else English. Any language but English loads its words from a small file beside
  // the element, during page load. The builder stays hidden until they arrive, and shows English if
  // the file cannot load.
  private loadLanguage() {
    const lang = chooseLanguage([this.getAttribute("lang"), document.documentElement.lang], SUPPORTED_LANGUAGES);
    if (lang === this.languageWanted) return;
    this.languageWanted = lang;
    const load = LANGUAGES[lang];
    if (!load) {
      this.language = Promise.resolve();
      this.useText(ENGLISH_TEXT);
      return;
    }
    const section = this.q<HTMLElement>(".lf");
    section.hidden = true;
    this.language = load()
      .then(
        ({ messages, shared }) => {
          if (this.languageWanted === lang) this.useText(new SheetText(lang, messages, shared));
        },
        () => {
          if (this.languageWanted === lang) this.useText(ENGLISH_TEXT);
        },
      )
      .finally(() => {
        if (this.languageWanted === lang) section.hidden = false;
      });
  }

  private useText(text: SheetText) {
    if (text === this.text) return;
    this.text = text;
    // The language of the words inside, for screen readers (it can differ from the page's).
    this.q<HTMLElement>(".lf").lang = text.lang;
    for (const node of this.root.querySelectorAll<HTMLElement>("[data-t]")) node.textContent = text.t(node.dataset.t as GangSheetKey);
    this.renderConfigText();
    if (this.designs.size) this.renderDesigns();
    if (this.layout) void this.renderResult();
  }

  private applyConfig() {
    const attrs: Record<string, string | null> = {};
    for (const name of GANG_SHEET_ATTRIBUTES) attrs[name] = this.getAttribute(name);
    this.config = parseGangSheetConfig(attrs);
    this.q<HTMLInputElement>("[data-file]").accept = acceptAttribute(this.config.accept);
    this.renderConfigText();
    if (this.config.errors.length) this.emit(EVENT_ERROR, { kind: "config", message: this.configErrors() });
  }

  private configErrors() {
    return this.config.errors.map((error) => this.text.shared(error)).join(" ");
  }

  // The words that depend on the settings: the introduction, the file types, the button and any error.
  private renderConfigText() {
    const c = this.config;
    const x = this.text;
    const u = c.units;
    this.q("[data-intro]").textContent = [
      x.t("intro.film", { width: x.length(c.filmWidthMm, u), spacing: x.length(c.spacingMm, u), margin: x.length(c.edgeMarginMm, u) }),
      c.cutMarginMm === null ? "" : x.t("intro.sticker", { margin: x.number(c.cutMarginMm) }),
      x.t("intro.privacy"),
    ]
      .filter(Boolean)
      .join(" ");
    this.q("[data-accept-note]").textContent = x.t("accept.note", { kinds: x.kinds(c.accept), dpi: String(PRINT_DPI) });
    this.q("[data-use]").textContent = this.getAttribute("action-label") ?? x.t("approve.button");
    const error = this.q<HTMLElement>("[data-config-error]");
    error.hidden = c.errors.length === 0;
    error.textContent = c.errors.length ? x.t("config.error", { errors: this.configErrors() }) : "";
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  // `message` is often English from the worker or the browser: shown in the shopper's language when known.
  private fail(kind: string, english: string) {
    const message = this.text.shared(english);
    this.setStatus(message);
    this.emit(EVENT_ERROR, { kind, message });
  }

  // `quiet` keeps the message for screen readers only, when the same words are already on screen.
  private setStatus(message: string, quiet = false) {
    const status = this.q<HTMLElement>("[data-status]");
    status.textContent = message;
    status.classList.toggle("visually-hidden", quiet);
  }

  // ---------- designs ----------

  private accepted(file: File): boolean {
    const name = file.name.toLowerCase();
    const png = file.type === "image/png" || name.endsWith(".png");
    const jpg = file.type === "image/jpeg" || /\.jpe?g$/.test(name);
    return (png && this.config.accept.includes("png")) || (jpg && this.config.accept.includes("jpg"));
  }

  async addFiles(files: File[]) {
    if (!this.client || files.length === 0) return;
    const problems: string[] = [];
    const x = this.text;
    const room = this.config.maxFiles - this.designs.size;
    const kinds = x.kinds(this.config.accept);
    const wanted = files.filter((f) => {
      if (this.accepted(f)) return true;
      problems.push(x.t("file.notAccepted", { name: f.name, kinds }));
      return false;
    });
    if (wanted.length > room) {
      problems.push(
        x.t("file.tooMany", {
          designs: x.t("n.designs", { count: this.config.maxFiles }),
          files: x.t("n.files", { count: wanted.length - Math.max(0, room) }),
        }),
      );
    }
    const batch = wanted.slice(0, Math.max(0, room));
    this.invalidate();
    this.setStatus(x.t("status.reading", { count: batch.length }));
    try {
      await this.whenReady;
      // The files go to the worker as they are and the worker reads them. Reading 200 files here
      // started 200 reads in one main-thread task: about 230 ms on the 4x-slowed phone check.
      const imports = batch.map((file) => ({ id: `d${this.nextId++}`, fileName: file.name, bytes: file }));
      const reply = await this.client.request<Reply<"imported">>({
        type: "import",
        files: imports,
        film: { filmWidthMm: this.config.filmWidthMm, edgeMarginMm: this.config.edgeMarginMm },
        thumbnails: false,
      });
      for (const asset of reply.assets) {
        this.designs.set(asset.id, { asset, copies: 1, cleanUp: reply.cleanUp[asset.id] ?? null, choice: NO_CLEAN_UP, cleaning: false, request: 0, before: null, after: null });
      }
      for (const failure of reply.failures) problems.push(this.text.t("file.failed", { name: failure.fileName, message: this.text.shared(failure.message) }));
    } catch (error) {
      problems.push(this.text.shared((error as Error).message));
    }
    this.renderDesigns();
    if (problems.length) this.emit(EVENT_ERROR, { kind: "file", message: problems.join(" ") });
    this.setStatus(problems.join(" "));
    this.schedulePack(problems.join(" "));
  }

  // The warnings beside a design, in the shopper's language; in English for the event payload.
  private warningsFor(design: Design, x: SheetText = this.text): string[] {
    const { asset } = design;
    const list = asset.warnings.filter((w) => !LIB_DPI_WARNING.test(w)).map((w) => x.shared(w));
    if (asset.effectiveDpi < this.config.dpiWarning) list.push(x.lowDpi(asset.effectiveDpi, this.config.dpiWarning));
    // Faint pixels are reported only where the shop offers the fix.
    const faint = this.config.cleanUp.faint && design.cleanUp && design.choice.faintThreshold === null ? x.faintWarning({ ...design.cleanUp, choice: NO_CLEAN_UP }) : null;
    if (faint) list.push(faint);
    return list;
  }

  private renderDesigns() {
    const list = this.q<HTMLUListElement>("[data-designs]");
    list.replaceChildren();
    this.views.clear();
    const u = this.config.units;
    const x = this.text;
    for (const [id, design] of this.designs) {
      const { asset } = design;
      const li = el("li", undefined, "panel stack");
      li.dataset.id = id;
      li.append(el("strong", asset.fileName));
      const size = el("span", undefined, "muted small");
      li.append(size);
      const row = el("div", undefined, "row");
      const width = this.numberField(x.t("design.width", { unit: u }), toInputValue(asset.widthMm, u), "0.1", (value) => void this.setWidth(id, value));
      const copies = this.numberField(x.t("design.copies"), String(design.copies), "1", (value) => {
        const n = Number(value);
        if (Number.isInteger(n) && n >= 1 && n <= 1_000) {
          design.copies = n;
          this.invalidate();
          this.schedulePack();
        }
      });
      const remove = el("button", x.t("design.remove"), "secondary");
      remove.type = "button";
      remove.setAttribute("aria-label", x.t("design.removeName", { name: asset.fileName }));
      remove.addEventListener("click", () => void this.removeDesign(id));
      row.append(width, copies, remove);
      li.append(row);
      const warnings = el("ul", undefined, "warning small");
      li.append(warnings);
      const clean = this.cleanUpView(id, design);
      if (clean) li.append(clean.root);
      this.views.set(id, { size, width: width.querySelector("input") as HTMLInputElement, warnings, clean });
      this.updateDesign(id);
      list.append(li);
    }
    this.q<HTMLElement>("[data-designs-wrap]").hidden = this.designs.size === 0;
  }

  // Fills in the parts of a design's item that change, without rebuilding it.
  private updateDesign(id: string) {
    const design = this.designs.get(id);
    const view = this.views.get(id);
    if (!design || !view) return;
    const { asset } = design;
    const u = this.config.units;
    const x = this.text;
    // Only what changed is written: an unchanged write still makes the browser restyle the item.
    setText(view.size, x.t("design.size", { width: x.length(asset.widthMm, u), height: x.length(asset.heightMm, u), dpi: String(asset.effectiveDpi) }));
    const width = toInputValue(asset.widthMm, u);
    if (this.root.activeElement !== view.width && view.width.value !== width) view.width.value = width;
    const warnings = this.warningsFor(design);
    if (warnings.join("\n") !== [...view.warnings.children].map((li) => li.textContent).join("\n")) {
      view.warnings.replaceChildren(...warnings.map((w) => el("li", w)));
    }
    setHidden(view.warnings, warnings.length === 0);
    const clean = view.clean;
    const state = design.cleanUp;
    if (!clean || !state) return;
    const { choice } = design;
    const backgroundOffered = this.config.cleanUp.background && state.background !== null;
    const faintOffered = this.config.cleanUp.faint && (choice.faintThreshold !== null || faintMatters(state));
    const show = (option: CleanUpOption, offered: boolean, value: number | null) => {
      setHidden(option.row, !offered);
      if (option.box.checked !== (value !== null)) option.box.checked = value !== null;
      setHidden(option.field, value === null);
      if (value !== null && option.select.value !== String(value)) option.select.value = String(value);
    };
    show(clean.background, backgroundOffered, choice.backgroundTolerance);
    show(clean.faint, faintOffered, choice.faintThreshold);
    setText(clean.background.label, x.backgroundLabel(state));
    setHidden(clean.root, !backgroundOffered && !faintOffered);
    setText(clean.status, x.status(state, choice, design.cleaning, backgroundOffered));
    const pictures = !design.cleaning && cleanUpApplied(state) && design.before && design.after;
    setHidden(clean.pictures, !pictures);
    if (pictures) {
      void this.drawPicture(clean.canvases[0], design.before as Blob);
      void this.drawPicture(clean.canvases[1], design.after as Blob);
    }
  }

  // The clean-up options for one design, or null when the shop offers none. Rows show only when they apply.
  private cleanUpView(id: string, design: Design): CleanUpView | null {
    if (!design.cleanUp || !(this.config.cleanUp.background || this.config.cleanUp.faint)) return null;
    const name = design.asset.fileName;
    const x = this.text;
    // `joiner` names the design for screen readers ("of logo.png"); `unit` words each choice ("50% opacity").
    const option = (
      label: string,
      joiner: GangSheetKey,
      field: string,
      values: readonly number[],
      fallback: number,
      unit: GangSheetKey,
      key: keyof CleanUpChoice,
    ): CleanUpOption => {
      const row = el("div", undefined, "row");
      const check = el("label", undefined, "check");
      const box = el("input");
      box.type = "checkbox";
      box.dataset.clean = key === "backgroundTolerance" ? "background" : "faint";
      const text = el("span", label);
      const words = el("span");
      words.append(text, el("span", ` ${x.t(joiner, { name })}`, "visually-hidden"));
      check.append(box, words);
      const wrap = el("label", field);
      wrap.append(el("span", ` ${x.t("cleanUp.forDesign", { name })}`, "visually-hidden"));
      const select = el("select");
      for (const value of values) {
        const choice = x.t(unit, { value: String(value) });
        const item = el("option", value === fallback ? x.t("cleanUp.default", { option: choice }) : choice);
        item.value = String(value);
        select.append(item);
      }
      wrap.append(select);
      row.append(check, wrap);
      const choose = (value: number | null) => {
        const current = this.designs.get(id);
        if (current) void this.setCleanUp(id, { ...current.choice, [key]: value });
      };
      box.addEventListener("change", () => choose(box.checked ? fallback : null));
      select.addEventListener("change", () => choose(Number(select.value)));
      return { row, box, label: text, field: wrap, select };
    };
    const root = el("div", undefined, "stack");
    const background = option("", "cleanUp.ofDesign", x.t("cleanUp.tolerance"), BACKGROUND_TOLERANCE_OPTIONS, BACKGROUND_TOLERANCE_DEFAULT, "cleanUp.percent", "backgroundTolerance");
    const faint = option(x.t("cleanUp.faint"), "cleanUp.inDesign", x.t("cleanUp.solidFrom"), FAINT_THRESHOLD_OPTIONS, FAINT_THRESHOLD_DEFAULT, "cleanUp.percentOpacity", "faintThreshold");
    const status = el("p", undefined, "muted small");
    status.setAttribute("role", "status");
    // The status line says what changed, so the pictures are hidden from screen readers.
    const pictures = el("div", undefined, "row pictures");
    pictures.setAttribute("aria-hidden", "true");
    const canvases: [HTMLCanvasElement, HTMLCanvasElement] = [el("canvas"), el("canvas")];
    for (const [i, label] of [x.t("cleanUp.before"), x.t("cleanUp.after")].entries()) {
      const figure = el("figure");
      figure.append(canvases[i], el("figcaption", label, "muted small"));
      pictures.append(figure);
    }
    root.append(background.row, faint.row, status, pictures);
    return { root, background, faint, status, pictures, canvases };
  }

  // Each picture is drawn once. A bitmaprenderer canvas takes the decoded bitmap as it is, with no
  // second copy: 400 small 2D canvases cost about 130 MB on the phone check.
  private async drawPicture(canvas: HTMLCanvasElement, picture: Blob) {
    if (this.drawn.get(canvas) === picture) return;
    this.drawn.set(canvas, picture);
    try {
      const bitmap = await createImageBitmap(picture);
      const context = this.drawn.get(canvas) === picture ? canvas.getContext("bitmaprenderer") : null;
      if (!context) return bitmap.close();
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      context.transferFromImageBitmap(bitmap);
    } catch {
      // The status line still says what changed.
    }
  }

  // Applies a design's clean-up choice in the worker, which always starts from the original file.
  private async setCleanUp(id: string, choice: CleanUpChoice) {
    const design = this.designs.get(id);
    if (!design || !this.client) return;
    const request = ++design.request;
    design.choice = choice;
    design.cleaning = true;
    this.cleaning++;
    this.invalidate();
    this.updateDesign(id);
    try {
      const reply = await this.client.request<Reply<"cleaned">>({ type: "clean-up", id, choice, before: design.before === null });
      if (this.designs.get(id) === design && request === design.request) {
        design.asset = reply.asset;
        design.cleanUp = reply.cleanUp;
        design.choice = reply.cleanUp.choice;
        if (reply.before) design.before = reply.before;
        design.after = reply.after ?? null;
      }
    } catch (error) {
      if (request === design.request) design.choice = design.cleanUp?.choice ?? NO_CLEAN_UP;
      this.fail("file", (error as Error).message);
    } finally {
      this.cleaning--;
      if (request === design.request) design.cleaning = false;
      // A newer layout is needed, and an approval given while this ran is withdrawn.
      this.invalidate();
      this.updateDesign(id);
      // A shopper often ticks several designs in a row: one new layout after a short pause, not one per tick.
      if (this.cleaning === 0) this.schedulePack("", CLEAN_UP_PACK_DELAY_MS);
    }
  }

  private numberField(label: string, value: string, step: string, onChange: (value: string) => void) {
    const wrap = el("label", label);
    const input = el("input");
    input.type = "number";
    input.min = step;
    input.step = step;
    input.inputMode = "decimal";
    input.value = value;
    input.addEventListener("change", () => onChange(input.value));
    wrap.append(input);
    return wrap;
  }

  private async setWidth(id: string, value: string) {
    const widthMm = fromInputValue(value, this.config.units);
    const design = this.designs.get(id);
    if (!design || !this.client || widthMm === null) return;
    this.invalidate();
    try {
      const reply = await this.client.request<Reply<"resized">>({ type: "set-width", id, widthMm });
      design.asset = reply.asset;
    } catch (error) {
      this.fail("file", (error as Error).message);
    }
    this.renderDesigns();
    this.schedulePack();
  }

  private async removeDesign(id: string) {
    const design = this.designs.get(id);
    this.designs.delete(id);
    this.invalidate();
    this.renderDesigns();
    await this.client?.request({ type: "release", ids: [id] }).catch(() => undefined);
    this.setStatus(design ? this.text.t("status.removed", { name: design.asset.fileName }) : "");
    this.schedulePack();
  }

  // Removes every design and clears the result.
  async reset() {
    this.designs.clear();
    this.invalidate();
    this.renderDesigns();
    await this.client?.request({ type: "release" }).catch(() => undefined);
    this.schedulePack();
  }

  // ---------- packing and preview ----------

  // Any change after approval withdraws the approval, and tells the host the earlier sheet is out of date.
  private invalidate() {
    this.generation++;
    const box = this.q<HTMLInputElement>("[data-approve-box]");
    if (box.checked || this.busy) this.emit(EVENT_SHEET_RESET, { reason: "changed" });
    box.checked = false;
    this.updateApproveButton();
  }

  private schedulePack(keepStatus = "", delayMs = 150) {
    clearTimeout(this.timer);
    // While clean-up is still changing designs, the pack waits; the last clean-up answer schedules it.
    this.timer = setTimeout(() => {
      if (this.cleaning === 0) void this.pack(keepStatus);
    }, delayMs);
  }

  private items(): StripItemInput[] {
    return [...this.designs.values()].map(({ asset, copies }) => ({
      id: asset.id,
      widthMm: asset.widthMm,
      heightMm: asset.heightMm,
      quantity: copies,
      allowRotation: this.config.allowRotation,
    }));
  }

  private previewDpi(lengthMm: number): number {
    const byWidth = (PREVIEW_WIDTH_PX * 25.4) / this.config.filmWidthMm;
    const byHeight = (PREVIEW_MAX_HEIGHT_PX * 25.4) / Math.max(1, lengthMm);
    return Math.max(1, Math.floor(Math.min(byWidth, byHeight)));
  }

  private async pack(keepStatus: string) {
    const generation = ++this.generation;
    this.layout = null;
    if (this.designs.size === 0 || !this.client || this.config.errors.length) {
      this.q<HTMLElement>("[data-result]").hidden = true;
      this.q<HTMLElement>("[data-approve]").hidden = true;
      return;
    }
    const c = this.config;
    const input = { filmWidthMm: c.filmWidthMm, spacingMm: c.spacingMm, edgeMarginMm: c.edgeMarginMm, items: this.items() };
    const cutLines = c.cutMarginMm === null ? {} : { cutMarginMm: c.cutMarginMm };
    if (!keepStatus) this.setStatus(this.text.t("status.arranging"));
    try {
      let layout: Omit<Layout, "sheets"> & { results: { variantId: string | null; result: StripPackResult }[] };
      if (c.pricing.mode === "length") {
        const reply = await this.client.request<Reply<"packed">>({ type: "pack", input, ...cutLines });
        layout = { packer: reply.chosen, results: [{ variantId: null, result: reply.result }], unplaced: reply.result.unplaced, note: null };
      } else {
        // Choose sheets by the host's prices when every variant has one, otherwise by the shortest total film.
        const priced = c.pricing.variants.every((v) => v.priceMinor !== null);
        const options: FixedSheetOption[] = c.pricing.variants.map((v) => ({ id: v.id, lengthMm: v.lengthMm, pricePence: priced ? v.priceMinor! : v.lengthMm }));
        const reply = await this.client.request<Reply<"packed-sheets">>({ type: "pack-sheets", input, options, ...cutLines });
        const plan: FixedSheetPlan = reply.plan;
        layout = {
          packer: "rectangles",
          results: plan.sheets.map((s) => ({ variantId: s.optionId, result: s.result })),
          unplaced: plan.unplaced,
          note: priced ? "note.prices" : "note.shortest",
        };
      }
      const sheets: Layout["sheets"] = [];
      for (const { variantId, result } of layout.results) {
        // A newer change has started its own pack: skip the preview work for this one.
        if (generation !== this.generation) return;
        if (result.placements.length === 0) continue;
        const exported = await this.client.request<Reply<"exported">>({ type: "export", format: "png", result, dpi: this.previewDpi(result.lengthMm) });
        const cutPaths =
          c.cutMarginMm === null
            ? null
            : (await this.client.request<Reply<"cut-paths">>({ type: "cut-paths", result, cutMarginMm: c.cutMarginMm })).paths;
        sheets.push({ variantId, result, thumbnail: exported.files[0].blob, cutPaths });
      }
      if (generation !== this.generation) return; // a newer change has started its own pack
      this.layout = { packer: layout.packer, sheets, unplaced: layout.unplaced, note: layout.note };
      await this.renderResult();
      if (generation !== this.generation) return;
      this.setStatus(keepStatus || this.q("[data-answer]").textContent || "", !keepStatus);
    } catch (error) {
      if (generation !== this.generation) return;
      this.q<HTMLElement>("[data-result]").hidden = true;
      this.q<HTMLElement>("[data-approve]").hidden = true;
      this.fail("pack", (error as Error).message);
    }
  }

  private nameOf(id: string) {
    return this.designs.get(id)?.asset.fileName ?? id;
  }

  private async renderResult() {
    const layout = this.layout;
    const c = this.config;
    const u = c.units;
    const x = this.text;
    const len = (mm: number) => x.length(mm, u);
    if (!layout) return;
    const resultBox = this.q<HTMLElement>("[data-result]");
    resultBox.hidden = layout.sheets.length === 0 && layout.unplaced.length === 0;
    const placed = layout.sheets.reduce((n, s) => n + s.result.placements.length, 0);
    const totalLength = layout.sheets.reduce((n, s) => n + s.result.lengthMm, 0);

    // Previews: one canvas per sheet, drawn from the worker's small PNG.
    const previews = this.q<HTMLElement>("[data-previews]");
    previews.replaceChildren();
    for (const [i, sheet] of layout.sheets.entries()) {
      const figure = el("figure");
      const canvas = el("canvas");
      const label = layout.sheets.length > 1 ? x.t("sheet.ofTotal", { index: String(i + 1), total: String(layout.sheets.length) }) : x.t("sheet.preview");
      const width = len(sheet.result.filmWidthMm);
      const length = len(sheet.result.lengthMm);
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", x.t("sheet.image", { label, designs: x.t("n.designs", { count: sheet.result.placements.length }), width, length }));
      try {
        const bitmap = await createImageBitmap(sheet.thumbnail);
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, bitmap.width, bitmap.height);
          ctx.drawImage(bitmap, 0, 0);
          if (sheet.cutPaths) this.drawCutPaths(ctx, sheet.cutPaths, bitmap.width / sheet.result.filmWidthMm, bitmap.height / sheet.result.lengthMm);
        }
        bitmap.close();
      } catch {
        // The text version below still carries the whole result.
      }
      const words = sheet.variantId ? x.t("sheet.captionVariant", { label, width, length, variant: sheet.variantId }) : x.t("sheet.caption", { label, width, length });
      const caption = el("figcaption", words, "muted small");
      figure.append(canvas, caption);
      previews.append(figure);
    }

    // Text version.
    let answer: string;
    const facts: [string, string][] = [[x.t("fact.filmWidth"), len(c.filmWidthMm)]];
    if (c.pricing.mode === "length") {
      const { billedLengthMm, quantity } = quantityForLength(totalLength, c.minLengthMm, c.pricing.stepMicrometres);
      const stepMm = c.pricing.stepMicrometres / 1_000;
      answer = x.t("answer.length", { length: len(totalLength), units: x.t("n.units", { count: quantity }), per: x.per(c.pricing.label) });
      facts.push([x.t("fact.lengthUsed"), len(totalLength)]);
      if (billedLengthMm > totalLength) facts.push([x.t("fact.minimumLength"), len(c.minLengthMm)]);
      facts.push([x.t("fact.quantity"), x.t("fact.quantityValue", { quantity: String(quantity), length: len(quantity * stepMm) })]);
    } else {
      const counts = new Map<string, number>();
      for (const s of layout.sheets) counts.set(s.variantId ?? "", (counts.get(s.variantId ?? "") ?? 0) + 1);
      const list = [...counts].map(([id, n]) => x.t("sheets.item", { count: String(n), id })).join(", ");
      answer = x.t("answer.sheets", { sheets: x.t("n.sheets", { count: layout.sheets.length }), list });
      facts.push([x.t("fact.sheets"), list], [x.t("fact.totalFilm"), len(totalLength)]);
    }
    const usedArea = layout.sheets.reduce((n, s) => n + s.result.usedAreaMm2, 0);
    const filmArea = layout.sheets.reduce((n, s) => n + s.result.filmWidthMm * s.result.lengthMm, 0);
    const wasteShare = filmArea ? Math.round(((filmArea - usedArea) / filmArea) * 100) : 0;
    facts.push(
      [x.t("fact.placed"), x.t("n.copies", { count: placed })],
      [x.t("fact.noInk"), x.t("fact.percent", { percent: String(wasteShare) })],
      [x.t("fact.layout"), x.t(layout.packer === "shapes" ? "fact.shapes" : "fact.rectangles")],
    );
    if (c.cutMarginMm !== null) {
      facts.push([x.t("fact.cutLines"), x.t("fact.cutLinesValue", { stickers: x.t("n.stickers", { count: placed }), margin: x.number(c.cutMarginMm) })]);
    }
    this.q("[data-answer]").textContent = answer;
    const dl = this.q<HTMLDListElement>("[data-facts]");
    dl.replaceChildren(...facts.flatMap(([k, v]) => [el("dt", k), el("dd", v)]));

    const unplacedBox = this.q<HTMLElement>("[data-unplaced]");
    unplacedBox.hidden = layout.unplaced.length === 0;
    unplacedBox.textContent = layout.unplaced.length
      ? x.t("unplaced", { count: layout.unplaced.length, names: layout.unplaced.map((id) => this.nameOf(id)).join(", ") })
      : "";

    const table = this.q<HTMLTableElement>("[data-positions]");
    const head = el("tr");
    for (const key of ["table.design", "table.across", "table.down", "table.size", "table.turned"] as const) {
      const th = el("th", x.t(key));
      th.scope = "col";
      head.append(th);
    }
    const rows: HTMLTableRowElement[] = [head];
    for (const [i, sheet] of layout.sheets.entries()) {
      for (const p of sheet.result.placements) {
        const tr = el("tr");
        const name = p.instance ? x.t("table.copy", { name: this.nameOf(p.itemId), copy: String(p.instance + 1) }) : this.nameOf(p.itemId);
        tr.append(
          el("td", layout.sheets.length > 1 ? x.t("table.onSheet", { index: String(i + 1), name }) : name),
          el("td", len(p.xMm)),
          el("td", len(p.yMm)),
          el("td", x.t("size.pair", { width: len(p.widthMm), height: len(p.heightMm) })),
          el("td", x.t(p.rotated ? "table.yes" : "table.no")),
        );
        rows.push(tr);
      }
    }
    table.replaceChildren(...rows);

    const assumptions = [
      x.t("assume.rounding", { spacing: len(c.spacingMm), margin: len(c.edgeMarginMm) }),
      x.t("assume.trim"),
      x.t(layout.packer === "shapes" ? "assume.shapes" : "assume.rectangles"),
      c.pricing.mode === "length"
        ? c.minLengthMm
          ? x.t("assume.lengthMinimum", { per: x.per(c.pricing.label), minimum: len(c.minLengthMm) })
          : x.t("assume.length", { per: x.per(c.pricing.label) })
        : x.t("assume.sheets", { note: layout.note ? x.t(layout.note) : "" }),
    ];
    const cleanUp = x.assumption(cleanUpTotals([...this.designs.values()].map((d) => d.cleanUp)));
    if (cleanUp) assumptions.push(cleanUp);
    if (c.cutMarginMm !== null) {
      assumptions.push(
        x.t("assume.cutLines", { margin: x.number(c.cutMarginMm), spacing: len(c.spacingMm) }),
        x.t(c.printFormat === "pdf" ? "assume.cutPdf" : "assume.cutSvg"),
      );
    }
    this.q("[data-assumptions]").replaceChildren(...assumptions.map((a) => el("li", a)));

    this.q<HTMLElement>("[data-approve]").hidden = layout.sheets.length === 0;
    this.updateApproveButton();
  }

  // A thin line along each sticker's cut path. The facts list says the same in words.
  private drawCutPaths(ctx: CanvasRenderingContext2D, paths: CutPath[], pxPerMmX: number, pxPerMmY: number) {
    ctx.save();
    ctx.strokeStyle = CUT_LINE_COLOUR;
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const path of paths) {
      path.points.forEach((point, i) => {
        if (i === 0) ctx.moveTo(point.x * pxPerMmX, point.y * pxPerMmY);
        else ctx.lineTo(point.x * pxPerMmX, point.y * pxPerMmY);
      });
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }

  private updateApproveButton() {
    const ok = this.q<HTMLInputElement>("[data-approve-box]").checked && !!this.layout && this.layout.sheets.length > 0 && this.layout.unplaced.length === 0 && !this.busy && this.ready && this.cleaning === 0;
    this.q<HTMLButtonElement>("[data-use]").disabled = !ok;
  }

  // ---------- approval and print files ----------

  private async approve() {
    const layout = this.layout;
    if (!layout || !this.client || this.busy) return;
    const generation = this.generation;
    const c = this.config;
    this.busy = true;
    this.updateApproveButton();
    this.setStatus(this.text.t("status.making"));
    try {
      const sheets: { variantId: string | null; result: StripPackResult; printFiles: PrintFile[]; cutFile: PrintFile | null; thumbnail: Blob }[] = [];
      const cutLines = c.cutMarginMm === null ? {} : { cutMarginMm: c.cutMarginMm };
      // The cut lines' SVG travels beside the print files, so a host that takes one file type still can.
      const isCutFile = (file: PrintFile) => file.blob.type === "image/svg+xml";
      for (const sheet of layout.sheets) {
        const exported = await this.client.request<Reply<"exported">>({ type: "export", format: c.printFormat, result: sheet.result, dpi: PRINT_DPI, ...cutLines });
        sheets.push({
          variantId: sheet.variantId,
          result: sheet.result,
          thumbnail: sheet.thumbnail,
          printFiles: exported.files.filter((file) => !isCutFile(file)),
          cutFile: exported.files.find(isCutFile) ?? null,
        });
      }
      if (generation !== this.generation) return;
      // In English, as before: the host reads these, and a shop's order notes stay in one language.
      const designs: SheetDesignSummary[] = [...this.designs.values()].map((design) => ({
        id: design.asset.id,
        fileName: design.asset.fileName,
        widthMm: design.asset.widthMm,
        heightMm: design.asset.heightMm,
        copies: design.copies,
        effectiveDpi: design.asset.effectiveDpi,
        warnings: this.warningsFor(design, ENGLISH_TEXT),
        changes: design.cleanUp ? cleanUpChanges(design.cleanUp) : [],
      }));
      const detail = buildSheetReadyDetail({ config: c, packer: layout.packer, dpi: PRINT_DPI, sheets, designs });
      this.setStatus(this.text.t("status.ready"));
      this.emit(EVENT_SHEET_READY, detail);
    } catch (error) {
      this.fail("export", (error as Error).message);
    } finally {
      this.busy = false;
      this.updateApproveButton();
    }
  }
}

if (!customElements.get("layout-foundry-gang-sheet")) customElements.define("layout-foundry-gang-sheet", LayoutFoundryGangSheet);
