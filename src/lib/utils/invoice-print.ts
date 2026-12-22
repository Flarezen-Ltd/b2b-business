import { PLATFORM_CONTACT } from "@/config/platform";
import { formatDate, isHexColor, resolveAsset } from "@/lib/utils/format";
import { toMinor } from "@/lib/utils/money";
import type { InvoiceDetail } from "@/types/api";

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

/** The invoice as a standalone A4 page. Its colours are the issuer's own brand, not the app theme. */
function invoiceHtml(invoice: InvoiceDetail): string {
  const accent = isHexColor(invoice.branding?.brand_color) ? invoice.branding.brand_color : "#2e3192";
  const banner = resolveAsset(invoice.branding?.invoice_header);
  const logo = resolveAsset(invoice.branding?.logo);
  const issuer = invoice.issuer;
  const to = invoice.bill_to;
  const cur = invoice.currency;
  const void_ = invoice.status === "void";
  const receipt = invoice.kind === "deposit_receipt";
  const price = (amount: string) => (cur === "BDT" ? `Tk ${plain(amount)}` : `${plain(amount)} ${esc(cur)}`);
  const title = issuer.tax_id ? "Mushak-6.3 Tax Invoice" : receipt ? "Receipt" : "Invoice";
  const paid = void_ ? "0.00" : plain(invoice.total);
  const pay = invoice.payment;

  const items = invoice.lines
    .map((l) => {
      const period = l.start ? `${formatDate(`${l.start}T00:00`, false)} – ${formatDate(`${l.end}T00:00`, false)}` : "";
      const note = [l.detail, period].filter(Boolean).join(" · ");
      return `<tr><td>${esc(l.description)}${note ? `<div class="sub">${esc(note)}</div>` : ""}</td><td class="r">1.00</td><td class="r">${price(
        l.amount,
      )}</td><td class="r">${price(l.amount)}</td></tr>`;
    })
    .join("");

  const specs = invoice.server
    ? `<h3>Server · ${esc(invoice.server.name)}</h3><table class="grid specs"><tr>${invoice.server.specs
        .map((spec) => `<td><span>${esc(spec.label)}</span><b>${esc(spec.value)}</b></td>`)
        .join("")}</tr></table>`
    : "";

  const toLines = [to.address, [to.phone, to.email].filter(Boolean).join(", ")].filter(Boolean);
  const fallback = invoice.is_b2b && !issuer.address ? PLATFORM_CONTACT : null;
  const reach = [
    issuer.phone || fallback?.phone ? `Phone: ${issuer.phone || fallback?.phone}` : "",
    issuer.email,
    ...(fallback?.sites ?? []),
  ].filter(Boolean);
  const contact = [issuer.address || fallback?.address, reach.join(" | ")].filter(Boolean);

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(invoice.number)}</title><style>
:root{--accent:${accent};--ink:#1f2937;--mute:#4b5563;--foot:#2e3191;--shape:#f1f2f2;--panel:#e5e7eb}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#fff;color:var(--ink);font:12.5px/1.55 "Inter",system-ui,-apple-system,"Segoe UI",sans-serif}
.page{position:relative;display:flex;flex-direction:column;width:100%;max-width:794px;min-height:1123px;margin:0 auto;overflow:hidden}
.shape{position:absolute;right:0;bottom:0;height:100%;width:auto;fill:var(--shape);pointer-events:none}
.banner,.plain,.body,.foot,.bar{position:relative}
.banner{display:block;width:100%;height:auto}
.plain{display:flex;align-items:center;min-height:96px;padding:0 48px;background:var(--accent)}.plain img{max-height:52px;max-width:220px}
.body{flex:1;padding:0 48px 24px}
.head{display:flex;justify-content:space-between;gap:24px;margin-top:32px;padding:22px 20px;background:var(--panel)}
.head h1{margin:0 0 12px;font-size:20px;line-height:1.2;letter-spacing:-.01em}.head p{margin:2px 0}
.head .r{text-align:right}.head .tt{margin:0 0 6px;font-size:16px;font-weight:700}
.two{display:grid;grid-template-columns:1.1fr 1fr;gap:28px;margin-top:26px}
h3{margin:22px 0 8px;font-size:11px;letter-spacing:.1em;text-transform:uppercase}.two h3{margin-top:0}
.name{margin:10px 0 4px;font-size:14px;font-weight:700}
.kv td{padding:2px 14px 2px 0}.kv td:first-child{color:var(--mute)}
.badge{display:inline-block;padding:1px 12px;border-radius:999px;background:#2f7d32;color:#fff;font-size:10px;font-weight:700;letter-spacing:.06em}
.badge.void{background:#6b7280}
table.grid{width:100%;margin-top:24px;border-collapse:collapse;border:1px solid #111}
.grid th,.grid td{padding:7px 10px;border:1px solid #111;text-align:left}.grid th{font-size:12px}
.grid col.d{width:50%}.grid col.q{width:12%}.grid col.u{width:19%}.grid col.t{width:19%}.grid .r{text-align:right}.grid .c{text-align:center}.grid tr{break-inside:avoid}
.sub{margin-top:1px;font-size:11px;color:var(--mute)}
.sum td{padding:8px 10px;font-weight:700;text-align:right}.sum td:first-child{border-right:1px solid #111}.big td{font-size:14px;padding:11px 10px}
.tx{margin-top:8px}.tx th{background:var(--panel);text-align:center}.tx td{text-align:center}
.specs{margin-top:0}.specs td{padding:9px 12px}.specs span{display:block;font-size:10px;color:var(--mute);text-transform:uppercase;letter-spacing:.06em}
.void-note{margin:18px 0 0;padding:10px 12px;border:1px solid #9ca3af;background:#f3f4f6}
.foot{padding:0 48px 22px;text-align:center;color:var(--mute);font-size:11.5px}.foot p{margin:2px 0}.foot .ink{margin-top:6px;color:var(--ink);font-weight:500}
.bar{height:14px;background:var(--foot)}
.mark{position:absolute;top:46%;left:50%;transform:translate(-50%,-50%) rotate(-24deg);font-size:150px;font-weight:800;letter-spacing:.12em;color:#9ca3af;opacity:.14;pointer-events:none}
@page{size:A4;margin:0}
@media print{.page{max-width:none;min-height:297mm}}
@media (max-width:640px){.two{grid-template-columns:1fr}}
</style></head><body><div class="page">
${banner ? `<img class="banner" src="${esc(banner)}" alt="">` : `<div class="plain">${logo ? `<img src="${esc(logo)}" alt="">` : ""}</div>`}
<svg class="shape" viewBox="0 0 924 1308" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><path d="M584 1035C590 880 740 730 924 694V812C800 850 718 930 703 1035Z"/><path d="M600 1308C610 1130 740 990 924 958V1075C820 1100 740 1180 722 1308Z"/></svg>
${void_ ? '<div class="mark">VOID</div>' : ""}
<div class="body">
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
<tfoot><tr class="sum"><td colspan="3">Subtotal</td><td>${price(invoice.total)}</td></tr><tr class="sum"><td colspan="3">Paid</td><td>(-) ${price(
    paid,
  )}</td></tr><tr class="sum big"><td colspan="3">Total Due</td><td>${price("0")}</td></tr></tfoot></table>
<h3>Transactions</h3>
<table class="grid tx"><thead><tr><th>Transaction Date</th><th>Gateway</th><th>Transaction ID</th><th>Amount</th></tr></thead><tbody><tr><td>${esc(
    stamp(invoice.issued_at),
  )}</td><td>${esc(pay?.method || "—")}</td><td>${esc(pay?.transaction_id || pay?.reference || "—")}</td><td>${plain(paid)} ${esc(
    cur,
  )}</td></tr></tbody></table>
</div>
<div class="foot"><p>This is a computer generated invoice. No seal or signature is required.</p>${contact
    .map((l) => `<p class="ink pre" style="white-space:pre-line">${esc(l)}</p>`)
    .join("")}</div><div class="bar"></div>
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
