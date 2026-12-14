/**
 * The API sends money as decimal strings. It is handled here in whole minor units (poisha), so
 * that adding amounts up can't drift the way floating point does.
 */
export const toMinor = (value: string | null | undefined) => parseDecimal(value, 2);

/** Hourly costs come with four decimals, so package prices are compared in ten-thousandths. */
export const toFine = (value: string | null | undefined) => parseDecimal(value, 4);

function parseDecimal(value: string | null | undefined, places: number): number {
  const match = /^\s*(-?)(\d+)(?:\.(\d*))?\s*$/.exec(value ?? "");
  if (!match) return 0;
  const [, sign, whole, fraction = ""] = match;
  const units = Number(whole) * 10 ** places + Number(fraction.padEnd(places, "0").slice(0, places));
  return sign ? -units : units;
}

export const sumMinor = <T>(items: readonly T[], amount: (item: T) => string) =>
  items.reduce((total, item) => total + toMinor(amount(item)), 0);

// Indian digit grouping (5,00,000) is what Bangladesh uses.
const full = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

const fine = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const symbol = (currency: string) => (currency === "BDT" ? "৳" : `${currency} `);

export function formatMoney(minor: number, currency = "BDT", { signed = false } = {}) {
  const sign = minor < 0 ? "−" : signed && minor > 0 ? "+" : "";
  return `${sign}${symbol(currency)}${full.format(Math.abs(minor) / 100)}`;
}

/** Short form for axis labels, e.g. ৳1.5K. */
export const formatMoneyShort = (minor: number, currency = "BDT") =>
  `${symbol(currency)}${compact.format(minor / 100)}`;

/**
 * A unique payment id of at most 32 characters. `randomUUID` only exists on secure origins and
 * portals may be opened over plain http, hence `getRandomValues`.
 */
export function newTranId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return `WEB-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** Like `formatMoney` for `toFine` values: keeps the third and fourth decimal when there is one. */
export function formatPrice(units: number, { signed = false } = {}) {
  const sign = units < 0 ? "−" : signed && units > 0 ? "+" : "";
  return `${sign}${symbol("BDT")}${fine.format(Math.abs(units) / 10_000)}`;
}
