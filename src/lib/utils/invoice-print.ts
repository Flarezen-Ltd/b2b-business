import { PLATFORM_CONTACT } from "@/config/platform";
import { formatDate, isHexColor, resolveAsset } from "@/lib/utils/format";
import { toMinor } from "@/lib/utils/money";
import type { InvoiceDetail } from "@/types/api";

const FOOT = "#2e3191";
/** A4 at 96 dpi. The header and footer are the same size on every invoice and every page. */
const HEAD_H = 96;
const FOOT_H = 100;
const GAP = 16;
const ALIGNS = ["left", "center", "right"] as const;
const BACKDROPS = ["top", "center", "bottom"] as const;
const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.find((a) => a === value) ?? fallback;

const esc = (value: string | null | undefined) => (value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const plain = (amount: string) => (toMinor(amount) / 100).toFixed(2);

const stamp = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(new Date(value))
    .replace(",", "")
    .replace(/\b(am|pm)\b/, (m) => m.toUpperCase());

const row = (label: string, value: string) => `<tr><td>${esc(label)}</td><td><b>${value}</b></td></tr>`;

/**
 * The invoice as a standalone A4 page. Its colours and images are the issuer's own design, not the app theme.
 * `preview` also accepts blob: URLs, for files picked but not yet saved.
 */
export function invoiceHtml(invoice: InvoiceDetail, preview = false): string {
  const design = invoice.branding ?? ({} as Partial<InvoiceDetail["branding"]>);
  const asset = (url: string | null | undefined) => (preview && url?.startsWith("blob:") ? url : resolveAsset(url));
  const accent = isHexColor(design.brand_color) ? design.brand_color : "#2e3192";
  const headColor = isHexColor(design.invoice_header_color) ? design.invoice_header_color : accent;
  const footColor = isHexColor(design.invoice_footer_color) ? design.invoice_footer_color : FOOT;
  const paper = isHexColor(design.invoice_background_color) ? design.invoice_background_color : "#ffffff";
  const headOpacityRaw =
    design.invoice_header_opacity === null || design.invoice_header_opacity === ""
      ? NaN
      : Number(design.invoice_header_opacity);
  const headOpacity = headOpacityRaw >= 5 && headOpacityRaw <= 100 ? Math.round(headOpacityRaw) : 100;
  const banner = asset(design.invoice_header);
  const ownLogo = asset(design.invoice_logo);
  // On a banner only a logo chosen for the invoice is drawn; the portal logo belongs to the plain bar.
  const logo = ownLogo ?? (banner ? null : asset(design.logo));
  const extra = asset(design.invoice_extra_logo);
  const spot = (x: unknown, y: unknown) => {
    const [a, b] = [x, y].map((v) => (v === null || v === "" || v === undefined ? NaN : Number(v)));
    return a >= 0 && a <= 100 && b >= 0 && b <= 100 ? { x: a, y: b } : null;
  };
  type Logo = { id: string; src: string; side: (typeof ALIGNS)[number]; at: { x: number; y: number } | null };
  const logos: Logo[] = [
    ...(logo
      ? [
          {
            id: "logo",
            src: logo,
            side: pick(design.invoice_logo_position, ALIGNS, "left"),
            at: spot(design.invoice_logo_x, design.invoice_logo_y),
          },
        ]
      : []),
    ...(extra
      ? [
          {
            id: "extra",
            src: extra,
            side: pick(design.invoice_extra_logo_position, ALIGNS, "right"),
            at: spot(design.invoice_extra_logo_x, design.invoice_extra_logo_y),
          },
        ]
      : []),
  ];
  const tag = (l: (typeof logos)[number], style = "") =>
    `<img${l.at ? ' class="free"' : ""} src="${esc(l.src)}" alt=""${preview ? ` data-drag="${l.id}" draggable="false"` : ""}${style}>`;
  const flow = logos.filter((l) => !l.at);
  const slots =
    (flow.length
      ? `<div class="slots">${ALIGNS.map(
          (side) =>
            `<div class="s ${side}">${flow
              .filter((l) => l.side === side)
              .map((l) => tag(l))
              .join("")}</div>`,
        ).join("")}</div>`
      : "") +
    logos
      .filter((l) => l.at)
      .map((l) => tag(l, ` style="left:${l.at!.x}%;top:${l.at!.y}%;transform:translate(-${l.at!.x}%,-${l.at!.y}%)"`))
      .join("");
  const backdrop = asset(design.invoice_background);
  const opacity = Math.min(100, Math.max(5, Number(design.invoice_background_opacity) || 15)) / 100;
  const size = Math.min(100, Math.max(20, Number(design.invoice_background_size) || 100));
  const named = pick(design.invoice_background_position, BACKDROPS, "center");
  const backdropAt = spot(design.invoice_background_x, design.invoice_background_y) ?? {
    x: 50,
    y: named === "top" ? 0 : named === "bottom" ? 100 : 50,
  };
  // The platform's own background is a full footer (arcs, brands, address, blue bar); drawing ours too would double it.
  const artFooter = invoice.is_b2b && Boolean(backdrop);
  const issuer = invoice.issuer;
  const to = invoice.bill_to;
  const cur = invoice.currency;
  const void_ = invoice.status === "void";
  const receipt = invoice.kind === "deposit_receipt";
  const price = (amount: string) => (cur === "BDT" ? `Tk\u00a0${plain(amount)}` : `${plain(amount)} ${esc(cur)}`);
  const title = issuer.tax_id ? "Mushak-6.3 Tax Invoice" : receipt ? "Receipt" : "Invoice";
  const paid = void_ ? "0.00" : plain(invoice.total);
  const pay = invoice.payment;
  // VAT is already inside the total, so it is shown as a breakdown, never added.
  const vat =
    invoice.vat?.type === "inclusive"
      ? `<tr class="sum"><td colspan="3">Subtotal (excl. VAT)</td><td>${price(invoice.vat.subtotal)}</td></tr><tr class="sum"><td colspan="3">VAT (${esc(plain(invoice.vat.percent))}%, included)</td><td>${price(invoice.vat.amount)}</td></tr>`
      : "";

  const items = invoice.lines
    .map((l) => {
      const period = l.start ? `${formatDate(`${l.start}T00:00`, false)} – ${formatDate(`${l.end}T00:00`, false)}` : "";
      const note = [l.detail, period].filter(Boolean).join(" · ");
      return `<tr><td>${esc(l.description)}${note ? `<div class="sub">${esc(note)}</div>` : ""}</td><td class="r">1.00</td><td class="r">${price(
        l.amount,
      )}</td><td class="r">${price(l.amount)}</td></tr>`;
    })
    .join("");

  // A handful of specs sit in one row, as before; a long list (OS, IPs, bandwidth…) wraps into rows of four instead of running off the page.
  const cells =
    invoice.server?.specs.map((spec) => `<td><span>${esc(spec.label)}</span><b>${esc(spec.value)}</b></td>`) ?? [];
  const perRow = cells.length > 5 ? 4 : Math.max(cells.length, 1);
  const specRows = Array.from({ length: Math.ceil(cells.length / perRow) }, (_, i) => {
    const row = cells.slice(i * perRow, (i + 1) * perRow);
    return `<tr>${row.concat(Array(perRow - row.length).fill("<td></td>")).join("")}</tr>`;
  }).join("");
  const specs = invoice.server
    ? `<h3>Server · ${esc(invoice.server.name)}</h3><table class="grid specs${cells.length > 5 ? " wrap" : ""}">${specRows}</table>`
    : "";

  const toLines = [to.address, [to.phone, to.email].filter(Boolean).join(", ")].filter(Boolean);
  const fallback = invoice.is_b2b && !issuer.address ? PLATFORM_CONTACT : null;
  const reach = [
    issuer.phone || fallback?.phone ? `Phone: ${issuer.phone || fallback?.phone}` : "",
    issuer.email,
    ...(fallback?.sites ?? []),
  ].filter(Boolean);
  const contact = [issuer.address || fallback?.address, reach.join(" | ")].filter(Boolean);

  const arcs = `<svg class="shape" viewBox="584 694 340 614" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><path d="M584 1035C590 880 740 730 924 694V812C800 850 718 930 703 1035Z"/><path d="M600 1308C610 1130 740 990 924 958V1075C820 1100 740 1180 722 1308Z"/></svg>`;
  const note = "This is a computer generated invoice. No seal or signature is required.";
  // Our own arcs only stand in for a background the platform has not uploaded.
  const footer = artFooter
    ? ""
    : `<div class="ftr">${invoice.is_b2b && !backdrop ? arcs : ""}<div class="foot"><p>${note}</p>${contact
        .map((l) => `<p class="ink pre" style="white-space:pre-line">${esc(l)}</p>`)
        .join("")}</div><div class="bar"></div></div>`;

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(invoice.number)}</title><style>
:root{--head:${headColor};--ink:#1f2937;--mute:#4b5563;--foot:${footColor};--shape:#f1f2f2;--panel:#e5e7eb;--paper:${paper}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;overflow-wrap:anywhere;background:var(--paper);color:var(--ink);font:12.5px/1.55 "Inter",system-ui,-apple-system,"Segoe UI",sans-serif}
.page{position:relative;background:var(--paper);width:100%;max-width:794px;min-height:1123px;margin:0 auto;overflow:hidden}
.sheet{width:100%;border-collapse:collapse;table-layout:fixed}.sheet>*>tr>td{padding:0;vertical-align:top}.sp.t{height:${HEAD_H + GAP}px}.sp.b{height:${FOOT_H + GAP}px}
.hdr{position:absolute;top:0;left:0;right:0;height:${HEAD_H}px;overflow:hidden}.ftr{position:absolute;bottom:0;left:0;right:0;height:${FOOT_H}px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
.shape{position:absolute;right:0;bottom:0;height:240px;width:auto;fill:var(--shape);pointer-events:none}
${headOpacity < 100 ? ".hero{background:var(--head)}\n" : ""}.hero,.banner,.plain,.body,.foot,.bar{position:relative}.hero,.plain{height:100%}
.bg{position:absolute;left:${backdropAt.x}%;top:${backdropAt.y}%;transform:translate(-${backdropAt.x}%,-${backdropAt.y}%);width:${size}%;height:auto;max-height:100%;object-fit:contain;opacity:${opacity};pointer-events:none}
.free{position:absolute;max-height:52px;max-width:220px}${preview ? "\n[data-drag]{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.page{cursor:move}" : ""}
.banner{display:block;width:100%;${headOpacity < 100 ? `opacity:${headOpacity / 100};` : ""}height:100%;object-fit:cover}
.plain{background:var(--head)}
.slots{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;height:100%;padding:0 48px}.hero .slots{position:absolute;inset:0}
.s{display:flex;align-items:center;gap:14px;min-width:0}.s.center{justify-content:center}.s.right{justify-content:flex-end}.s img{max-height:52px;max-width:220px}
.body{padding:0 48px}
.head{display:flex;justify-content:space-between;gap:24px;margin-top:0;padding:22px 20px;background:var(--panel)}
.head h1{margin:0 0 12px;font-size:20px;line-height:1.2;letter-spacing:-.01em}.head p{margin:2px 0}
.head>div,.two>div{min-width:0}.head .r{text-align:right}.head .tt{margin:0 0 6px;font-size:16px;font-weight:700}
.two{display:grid;grid-template-columns:1.1fr 1fr;gap:28px;margin-top:26px}
h3{break-after:avoid;margin:22px 0 8px;font-size:11px;letter-spacing:.1em;text-transform:uppercase}.two h3{margin-top:0}
.name{margin:10px 0 4px;font-size:14px;font-weight:700}
.kv td{padding:2px 14px 2px 0}.kv td:first-child{color:var(--mute);white-space:nowrap}
.badge{display:inline-block;padding:1px 12px;border-radius:999px;background:#2f7d32;color:#fff;font-size:10px;font-weight:700;letter-spacing:.06em}
.badge.void{background:#6b7280}
table.grid{width:100%;max-width:100%;margin-top:24px;border-collapse:collapse;border:1px solid #111}
.grid th,.grid td{padding:7px 10px;border:1px solid #111;text-align:left}.grid th{font-size:12px}
.grid:not(.tx):not(.specs){table-layout:fixed}.grid thead{display:table-header-group}.grid tfoot{display:table-row-group}
.grid col.d{width:50%}.grid col.q{width:12%}.grid col.u{width:19%}.grid col.t{width:19%}.grid .r{text-align:right}.grid .c{text-align:center}.grid tr{break-inside:avoid}
.sub{margin-top:1px;font-size:11px;color:var(--mute)}
.sum td{padding:8px 10px;font-weight:700;text-align:right}.sum td:first-child{border-right:1px solid #111}.big td{font-size:14px;padding:11px 10px}
.tx{margin-top:8px}.tx th{background:var(--panel);text-align:center}.tx td{text-align:center}
.specs{margin-top:0}.specs.wrap{table-layout:fixed}.specs td{padding:9px 12px}.specs span{overflow-wrap:normal;display:block;font-size:10px;color:var(--mute);text-transform:uppercase;letter-spacing:.06em}
.note{margin:14px 0 0;text-align:center;font-size:11px;color:var(--mute)}
.void-note{margin:18px 0 0;padding:10px 12px;border:1px solid #9ca3af;background:#f3f4f6}
.foot{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding:0 120px;text-align:center;color:var(--mute);font-size:11px;line-height:1.45}.foot p{margin:1px 0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.foot .ink{margin-top:6px;color:var(--ink);font-weight:500}
.bar{flex:none;height:12px;background:var(--foot)}
.fit1 .head{padding:16px 20px}.fit1 .two{margin-top:18px}.fit1 h3{margin:14px 0 6px}.fit1 table.grid{margin-top:16px}.fit1 table.specs{margin-top:0}.fit1 .grid th,.fit1 .grid td{padding:5px 10px}
.fit2 .head{padding:12px 16px}.fit2 .two{margin-top:12px}.fit2 h3{margin:10px 0 4px}.fit2 table.grid{margin-top:12px}.fit2 table.specs{margin-top:0}.fit2 .grid th,.fit2 .grid td{padding:3px 8px}
@page{size:A4;margin:0}
@media print{.page{max-width:none;min-height:297mm;overflow:visible}.hdr,.ftr,.bg{position:fixed}}
@media (max-width:640px){.two{grid-template-columns:1fr}}
</style></head><body><div class="page">
${backdrop ? `<img class="bg" src="${esc(backdrop)}" alt=""${preview ? ' data-drag="bg" draggable="false"' : ""}>` : ""}
<div class="hdr">${banner ? `<div class="hero"><img class="banner" src="${esc(banner)}" alt="">${slots}</div>` : `<div class="plain">${slots}</div>`}</div>
<table class="sheet"><thead><tr><td><div class="sp t"></div></td></tr></thead><tfoot><tr><td><div class="sp b"></div></td></tr></tfoot><tbody><tr><td><div class="body">
<div class="head"><div><h1>Invoice # ${esc(invoice.number)}</h1><p>Date Issued: <b>${esc(
    formatDate(invoice.issued_at, false),
  )}</b></p></div><div class="r"><p class="tt">${esc(title)}</p><p>${esc(issuer.name)}</p>${
    issuer.tax_id ? `<p>BIN: ${esc(issuer.tax_id.replace(/^BIN:?\s*/i, ""))}</p>` : ""
  }</div></div>
${void_ && invoice.void_reason ? `<p class="void-note">${esc(invoice.void_reason)}</p>` : ""}
<div class="two"><div><h3>Invoice to:</h3><p class="name">${esc(to.name)}</p>${toLines
    .map((l) => `<p class="pre" style="margin:2px 0;white-space:pre-line">${esc(l)}</p>`)
    .join("")}${to.tax_id ? `<p style="margin:2px 0">BIN: ${esc(to.tax_id)}</p>` : ""}</div>
<div><h3>Payment details:</h3><table class="kv">${row("Invoice Amount:", `${plain(invoice.total)} ${esc(cur)}`)}${row(
    "Total Due:",
    `0.00 ${esc(cur)}`,
  )}${row("Paid Amount:", `${paid} ${esc(cur)}`)}<tr><td>Invoice Status:</td><td><span class="badge${void_ ? " void" : ""}">${
    void_ ? "VOID" : "PAID"
  }</span></td></tr></table></div></div>
${specs}
<table class="grid"><colgroup><col class="d"><col class="q"><col class="u"><col class="t"></colgroup><thead><tr><th>Description</th><th class="c">Quantity</th><th class="c">Unit Price</th><th class="c">Total</th></tr></thead><tbody>${items}</tbody>
<tfoot>${vat}<tr class="sum"><td colspan="3">${vat ? "Total" : "Subtotal"}</td><td>${price(invoice.total)}</td></tr><tr class="sum"><td colspan="3">Paid</td><td>(-) ${price(
    paid,
  )}</td></tr><tr class="sum big"><td colspan="3">Total Due</td><td>${price("0")}</td></tr></tfoot></table>
<h3>Transactions</h3>
<table class="grid tx"><thead><tr><th>Transaction Date</th><th>Gateway</th><th>Transaction ID</th><th>Amount</th></tr></thead><tbody><tr><td>${esc(
    stamp(invoice.issued_at),
  )}</td><td>${esc(pay?.method || "—")}</td><td>${esc(pay?.transaction_id || pay?.reference || "—")}</td><td>${plain(paid)} ${esc(
    cur,
  )}</td></tr></tbody></table>
${artFooter ? `<p class="note">${note}</p>` : ""}
</div></td></tr></tbody></table>
${footer}
</div></body></html>`;
}

/**
 * An invoice that runs only a little past one A4 sheet would print its footer bar alone on a second page.
 * Tighten the spacing in steps until it fits; a genuinely longer invoice keeps the normal layout and flows over.
 */
function fitToPage(doc: Document) {
  const page = doc.querySelector<HTMLElement>(".page");
  if (!page) return;
  const sheet = 1123;
  if (page.offsetHeight <= sheet || page.offsetHeight > sheet * 1.2) return;
  for (const step of ["fit1", "fit2"]) {
    page.classList.add(step);
    if (page.offsetHeight <= sheet) return;
  }
  page.classList.remove("fit1", "fit2");
}

/** Opens the browser's print dialog for the invoice; "Save as PDF" is one of its printers. */
export function printInvoice(invoice: InvoiceDetail) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  // A4-sized and off screen: some browsers lay a printed frame out at its own size, and a 0 x 0 or hidden one prints wrong.
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0";
  frame.srcdoc = invoiceHtml(invoice);
  // Browsers name the saved PDF after the page title.
  const title = document.title;
  const done = () => {
    document.title = title;
    frame.remove();
  };
  frame.onload = () => {
    const win = frame.contentWindow;
    if (!win) return done();
    fitToPage(win.document);
    document.title = invoice.number;
    win.addEventListener("afterprint", done);
    win.focus();
    win.print();
    // A browser that never fires afterprint must not leave the frame behind.
    setTimeout(done, 60_000);
  };
  document.body.append(frame);
}
