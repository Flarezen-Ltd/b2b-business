"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatDate } from "@/lib/utils/format";
import { formatMoney, formatMoneyShort, toMinor } from "@/lib/utils/money";
import type { WalletTransaction } from "@/types/api";

const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 26, left: 58 };

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Rounds a step up to 1, 2 or 5 times a power of ten. */
function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** Balance after each transaction, as a step line: the balance holds until the next one. */
export function BalanceChart({ transactions, currency }: { transactions: WalletTransaction[]; currency: string }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  // The API lists newest first; time runs left to right.
  const points = [...transactions].reverse().map((t) => ({ ...t, value: toMinor(t.balance_after) }));
  const count = points.length;

  const values = points.map((p) => p.value);
  const low = Math.min(0, ...values);
  const high = Math.max(...values);
  const step = niceStep(Math.max(100, high - low) / 3);
  const min = Math.floor(low / step) * step;
  const max = Math.max(min + step, Math.ceil(high / step) * step);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);

  const inner = Math.max(0, width - PAD.left - PAD.right);
  // Every balance gets an equally wide step, so that the current one is as visible as the rest.
  const slot = inner / count;
  const x = (i: number) => PAD.left + i * slot;
  const middle = (i: number) => x(i) + slot / 2;
  const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * (HEIGHT - PAD.top - PAD.bottom);

  const steps = points.map((p, i) => (i ? `V${y(p.value)}` : `M${x(0)},${y(p.value)}`) + `H${x(i + 1)}`);
  const line = steps.join("");
  const area = `${line}V${y(min)}H${x(0)}Z`;

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const offset = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left;
    setHover(Math.min(count - 1, Math.max(0, Math.floor(offset / (slot || 1)))));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    setHover((i) => Math.min(count - 1, Math.max(0, (i ?? count - 1) + delta)));
  };

  const index = hover !== null && hover < count ? hover : null;
  const active = index === null ? null : points[index];
  const at = index === null ? 0 : middle(index);

  return (
    <Card>
      <CardHeader title="Balance history" description={`After each of your last ${count} transactions`} />
      <CardBody>
        <div ref={ref} className="relative" style={{ height: HEIGHT }}>
          {width > 0 && (
            <svg
              width={width}
              height={HEIGHT}
              role="img"
              aria-label={`Balance history, now ${formatMoney(points[count - 1].value, currency)}. Use the arrow keys to step through it.`}
              tabIndex={0}
              onPointerMove={move}
              onPointerDown={move}
              onPointerLeave={() => setHover(null)}
              onBlur={() => setHover(null)}
              onKeyDown={onKeyDown}
              className="block touch-pan-y overflow-visible"
            >
              <defs>
                <linearGradient id="balance-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: "var(--brand-ink)", stopOpacity: 0.28 }} />
                  <stop offset="1" style={{ stopColor: "var(--brand-ink)", stopOpacity: 0 }} />
                </linearGradient>
              </defs>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-line" />
                  <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" className="fill-muted text-[11px]">
                    {formatMoneyShort(tick, currency)}
                  </text>
                </g>
              ))}
              <text x={PAD.left} y={HEIGHT - 6} className="fill-muted text-[11px]">
                {formatDate(points[0].created_at, false)}
              </text>
              <text x={width - PAD.right} y={HEIGHT - 6} textAnchor="end" className="fill-muted text-[11px]">
                {formatDate(points[count - 1].created_at, false)}
              </text>
              <g className="animate-[wipe_1s_ease-out_backwards]">
                <path d={area} fill="url(#balance-area)" />
                <path d={line} fill="none" strokeWidth="2" strokeLinejoin="round" className="stroke-brand-ink" />
              </g>
              {active && (
                <g>
                  <line
                    x1={at}
                    x2={at}
                    y1={PAD.top}
                    y2={HEIGHT - PAD.bottom}
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <circle
                    cx={at}
                    cy={y(active.value)}
                    r="5"
                    strokeWidth="2"
                    className="fill-brand-ink stroke-surface"
                  />
                </g>
              )}
            </svg>
          )}
          {active && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute top-0 w-48 max-w-full rounded-xl border border-line bg-surface p-3 text-xs shadow-card"
              // Sits beside the crosshair, flipping sides past the middle so it never leaves the card.
              style={{ left: at > width / 2 ? Math.max(0, at - 204) : Math.min(width - 192, at + 12) }}
            >
              <p className="font-display text-base font-semibold tabular-nums">{formatMoney(active.value, currency)}</p>
              <p className="mt-0.5 truncate">{active.description}</p>
              <p className="mt-0.5 text-muted">
                {formatMoney(toMinor(active.amount), currency, { signed: true })} · {formatDate(active.created_at)}
              </p>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
