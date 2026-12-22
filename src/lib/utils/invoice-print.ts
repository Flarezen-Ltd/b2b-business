import { contrastOn, formatDate, isHexColor, resolveAsset } from "@/lib/utils/format";
import { formatMoney, toMinor } from "@/lib/utils/money";
import type { InvoiceDetail, InvoiceParty } from "@/types/api";

const esc = (value: string | null | undefined) => (value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const party = (title: string, p: InvoiceParty) => {
  const lines = [p.address, p.email, p.phone].filter((v) => v && v !== p.name);
  return `<section class="card"><h4>${esc(title)}</h4><p class="name">${esc(p.name)}</p>${lines
    .map((l) => `<p class="mute pre">${esc(l)}</p>`)
    .join("")}${p.tax_id ? `<p class="mute">BIN / VAT: ${esc(p.tax_id)}</p>` : ""}</section>`;
};

const cell = (label: string, value: string) =>
  `<div><span>${esc(label)}</span><b>${value ? esc(value) : "—"}</b></div>`;

/** The invoice as a standalone A4 page. Its colours are the issuer's own brand, not the app theme. */
function invoiceHtml(invoice: InvoiceDetail): string {
  const accent = isHexColor(invoice.branding?.brand_color) ? invoice.branding.brand_color : "#1f2937";
  const logo = resolveAsset(invoice.branding?.logo);
  const brand = invoice.branding?.name || invoice.issuer.name;
  const money = (amount: string) => formatMoney(toMinor(amount), invoice.currency);
  const void_ = invoice.status === "void";
  const receipt = invoice.kind === "deposit_receipt";
  const title = receipt ? "Receipt" : "Invoice";
  const pay = invoice.payment;

  const rows = invoice.lines
    .map((l) => {
      const period = l.start ? `${formatDate(`${l.start}T00:00`, false)} – ${formatDate(`${l.end}T00:00`, false)}` : "";
      return `<tr><td><p class="item">${esc(l.description)}</p>${l.detail ? `<p class="mute">${esc(l.detail)}</p>` : ""}</td><td class="mute nowrap">${esc(
        period,
      )}</td><td class="num">${esc(money(l.amount))}</td></tr>`;
    })
    .join("");

  const specs = invoice.server
    ? `<section class="server"><h4>Server · ${esc(invoice.server.name)}</h4><div class="specs">${invoice.server.specs
        .map((spec) => `<div><span>${esc(spec.label)}</span><b>${esc(spec.value)}</b></div>`)
        .join("")}</div></section>`
    : "";

  const note = void_
    ? "Nothing is owed on this document."
    : receipt
      ? "This amount was credited to the wallet."
      : "Paid in full from the wallet balance. Nothing more is due.";

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(invoice.number)}</title><style>
:root{--accent:${accent};--on:${contrastOn(accent)};--tint:${accent}14;--ink:#111827;--mute:#6b7280;--line:#e5e7eb}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#fff;color:var(--ink);font:13px/1.55 "Inter",system-ui,-apple-system,"Segoe UI",sans-serif}
.page{position:relative;max-width:794px;margin:0 auto;padding:0 44px 40px;overflow:hidden}
.bar{height:10px;margin:0 -44px 28px;background:var(--accent)}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:24px}
.brand img{display:block;max-height:52px;max-width:200px;margin-bottom:10px}
.doc{text-align:right}
.doc h1{margin:0;font-size:34px;line-height:1;letter-spacing:.04em;text-transform:uppercase;color:var(--accent)}
.doc .no{margin:8px 0 0;font:600 15px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.pill{display:inline-block;margin-top:10px;padding:3px 12px;border:1.5px solid var(--accent);border-radius:999px;color:var(--accent);font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.pill.void{border-color:#9ca3af;color:#6b7280}
.meta{display:grid;grid-template-columns:repeat(4,1fr);margin:26px 0 22px;border:1px solid var(--line);border-radius:10px;background:var(--tint)}
.meta>div{padding:12px 14px;min-width:0}.meta>div+div{border-left:1px solid var(--line)}
.meta span,.specs span{display:block;font-size:10px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--mute)}
.meta b{display:block;margin-top:2px;font-size:13px;overflow-wrap:anywhere}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.card{padding:16px 18px;border:1px solid var(--line);border-radius:10px}
h4{margin:0 0 8px;font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--mute)}
.name{margin:0 0 2px;font-size:15px;font-weight:700}p{margin:2px 0}.mute{color:var(--mute)}.pre{white-space:pre-line}.nowrap{white-space:nowrap}
.server{margin-top:18px}.specs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:14px 16px;border:1px solid var(--line);border-radius:10px}
.specs b{display:block;margin-top:1px}
table{width:100%;margin-top:22px;border-collapse:collapse}
thead th{padding:10px 12px;background:var(--accent);color:var(--on);font-size:10px;font-weight:700;letter-spacing:.08em;text-align:left;text-transform:uppercase}
thead th:first-child{border-radius:8px 0 0 8px}thead th:last-child{border-radius:0 8px 8px 0}
tbody td{padding:13px 12px;border-bottom:1px solid var(--line);vertical-align:top}tbody tr{break-inside:avoid}
.item{margin:0;font-weight:600}.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}th.num{text-align:right}
.totals{display:flex;justify-content:flex-end;margin-top:18px;break-inside:avoid}
.total{min-width:280px;padding:16px 20px;border-radius:12px;background:var(--accent);color:var(--on)}
.total span{display:block;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;opacity:.85}
.total b{display:block;margin-top:2px;font-size:26px;line-height:1.15;font-variant-numeric:tabular-nums}
.total.void b{text-decoration:line-through;opacity:.7}
.voidnote{margin:0 0 16px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:#f3f4f6}
.pay{margin-top:22px;break-inside:avoid}
footer{margin-top:34px;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:16px;font-size:11px;color:var(--mute)}
.mark{position:absolute;top:44%;left:50%;transform:translate(-50%,-50%) rotate(-24deg);font-size:130px;font-weight:800;letter-spacing:.12em;color:#9ca3af;opacity:.14;pointer-events:none}
@page{size:A4;margin:0}
@media print{.page{max-width:none;padding:0 14mm 12mm}.bar{margin:0 -14mm 8mm}}
@media (max-width:640px){.meta{grid-template-columns:1fr 1fr}.specs{grid-template-columns:1fr 1fr}.parties{grid-template-columns:1fr}}
</style></head><body><div class="page">
<div class="bar"></div>
${void_ ? '<div class="mark">VOID</div>' : ""}
<header><div class="brand">${logo ? `<img src="${esc(logo)}" alt="">` : ""}</div><div class="doc"><h1>${title}</h1><p class="no">${esc(invoice.number)}</p><span class="pill${void_ ? " void" : ""}">${
    void_ ? "Void" : receipt ? "Received" : "Paid"
  }</span></div></header>
<div class="meta">${cell("Issued", formatDate(invoice.issued_at, false))}${cell("Payment method", pay?.method ?? "")}${cell(
    "Reference",
    pay?.reference ?? "",
  )}${cell("Transaction", pay?.transaction_id ?? "")}</div>
${void_ && invoice.void_reason ? `<p class="voidnote">${esc(invoice.void_reason)}</p>` : ""}
<div class="parties">${party("From", invoice.issuer)}${party(receipt ? "Received from" : "Billed to", invoice.bill_to)}</div>
${specs}
<table><thead><tr><th>Description</th><th>Period</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<div class="totals"><div class="total${void_ ? " void" : ""}"><span>${void_ ? "Total (void)" : "Total paid"}</span><b>${esc(
    money(invoice.total),
  )}</b></div></div>
<p class="pay mute">${esc(note)}</p>
<footer><span>${esc(brand)} · ${esc(invoice.number)}</span><span>${esc(invoice.currency)}${void_ ? "" : " · Thank you for your business"}</span></footer>
</div></body></html>`;
}

/** Opens the browser's print dialog for the invoice; "Save as PDF" is one of its printers. */
export function printInvoice(invoice: InvoiceDetail) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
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
    document.title = invoice.number;
    win.addEventListener("afterprint", done);
    win.focus();
    win.print();
    // A browser that never fires afterprint must not leave the frame behind.
    setTimeout(done, 60_000);
  };
  document.body.append(frame);
}
