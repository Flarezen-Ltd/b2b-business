"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { FormError, SelectField } from "@/components/shared/fields";
import { FileField } from "@/components/shared/file-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useObjectUrl } from "@/hooks/use-object-url";
import { brandApi } from "@/lib/api/endpoints";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";
import { isHexColor, resolveAsset } from "@/lib/utils/format";
import { invoiceHtml } from "@/lib/utils/invoice-print";
import { FILE_RULES } from "@/lib/validation";
import type { Branding, Company, InvoiceAlign, InvoiceBackdrop, InvoiceDetail } from "@/types/api";

const FILES = ["invoice_header", "invoice_logo", "invoice_extra_logo", "invoice_background"] as const;
type FileKey = (typeof FILES)[number];

const FIELDS = [
  "invoice_header_color",
  "invoice_footer_color",
  "invoice_background_color",
  "invoice_header_height",
  "invoice_footer_height",
  "invoice_header_opacity",
  "invoice_logo_position",
  "invoice_extra_logo_position",
  "invoice_background_position",
  "invoice_background_opacity",
  "invoice_background_size",
  "invoice_logo_x",
  "invoice_logo_y",
  "invoice_extra_logo_x",
  "invoice_extra_logo_y",
  "invoice_background_x",
  "invoice_background_y",
] as const;

interface Draft {
  invoice_header_color: string;
  invoice_footer_color: string;
  invoice_background_color: string;
  /** px, or "" for the automatic size. */
  invoice_header_height: string;
  invoice_footer_height: string;
  invoice_header_opacity: number;
  invoice_logo_position: InvoiceAlign;
  invoice_extra_logo_position: InvoiceAlign;
  invoice_background_position: InvoiceBackdrop;
  invoice_background_opacity: number;
  invoice_background_size: number;
  /** Dragged positions in %, or "" to use the named position. */
  invoice_logo_x: string;
  invoice_logo_y: string;
  invoice_extra_logo_x: string;
  invoice_extra_logo_y: string;
  invoice_background_x: string;
  invoice_background_y: string;
}

type Item = "logo" | "extra" | "bg";
const AT = {
  logo: ["invoice_logo_x", "invoice_logo_y"],
  extra: ["invoice_extra_logo_x", "invoice_extra_logo_y"],
  bg: ["invoice_background_x", "invoice_background_y"],
} as const;

const coord = (x: unknown, y: unknown): [string, string] => {
  const [a, b] = [x, y].map((v) => (v === null || v === "" || v === undefined ? NaN : Number(v)));
  const ok = a >= 0 && a <= 100 && b >= 0 && b <= 100;
  return ok ? [String(Math.round(a * 10) / 10), String(Math.round(b * 10) / 10)] : ["", ""];
};

const ALIGN = [
  ["left", "Left"],
  ["center", "Centre"],
  ["right", "Right"],
] as const;
const BACKDROP = [
  ["top", "Top"],
  ["center", "Centre"],
  ["bottom", "Bottom"],
] as const;

const oneOf = <T extends string>(value: unknown, allowed: readonly (readonly [T, string])[], fallback: T): T =>
  allowed.find(([v]) => v === value)?.[0] ?? fallback;

function savedDesign(b: Branding): Draft {
  const opacity = Number(b.invoice_background_opacity);
  const size = Number(b.invoice_background_size);
  const [lx, ly] = coord(b.invoice_logo_x, b.invoice_logo_y);
  const [ex, ey] = coord(b.invoice_extra_logo_x, b.invoice_extra_logo_y);
  const [bx, by] = coord(b.invoice_background_x, b.invoice_background_y);
  return {
    invoice_background_size: size >= 20 && size <= 100 ? Math.round(size) : 100,
    invoice_logo_x: lx,
    invoice_logo_y: ly,
    invoice_extra_logo_x: ex,
    invoice_extra_logo_y: ey,
    invoice_background_x: bx,
    invoice_background_y: by,
    invoice_header_color: isHexColor(b.invoice_header_color) ? b.invoice_header_color : "",
    invoice_footer_color: isHexColor(b.invoice_footer_color) ? b.invoice_footer_color : "",
    invoice_background_color: isHexColor(b.invoice_background_color) ? b.invoice_background_color : "",
    invoice_header_height: sized(b.invoice_header_height, 60, 300),
    invoice_footer_height: sized(b.invoice_footer_height, 4, 80),
    invoice_header_opacity: Number(sized(b.invoice_header_opacity, 5, 100)) || 100,
    invoice_logo_position: oneOf(b.invoice_logo_position, ALIGN, "left"),
    invoice_extra_logo_position: oneOf(b.invoice_extra_logo_position, ALIGN, "right"),
    invoice_background_position: oneOf(b.invoice_background_position, BACKDROP, "center"),
    invoice_background_opacity: opacity >= 5 && opacity <= 100 ? Math.round(opacity) : 15,
  };
}

const sized = (v: unknown, min: number, max: number) => {
  const n = v === null || v === "" || v === undefined ? NaN : Number(v);
  return n >= min && n <= max ? String(Math.round(n)) : "";
};

const colorError = (value: string) => (value === "" || isHexColor(value) ? undefined : "Use a colour like #2E3192");

function SizeField({
  label,
  value,
  min,
  max,
  auto,
  hint,
  onChange,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  /** Where the slider rests, and what an empty value means. */
  auto: number;
  hint: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <Field className="gap-2">
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <span className="flex items-center gap-1">
          <span className="text-xs tabular-nums text-muted-foreground">
            {value ? `${value} px` : `Auto · ${auto} px`}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onChange("")}
            disabled={value === ""}
            aria-label={`Reset ${label.toLowerCase()} to automatic`}
            title="Reset to automatic"
          >
            <RotateCcw />
          </Button>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={2}
        value={Math.min(max, Math.max(min, value ? Number(value) : auto))}
        onChange={(e) => onChange(e.target.value)}
        className="w-full accent-primary"
      />
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Field>
  );
}

function ColorField({
  label,
  value,
  fallback,
  hint,
  onChange,
}: {
  label: string;
  value: string;
  /** Shown on the swatch while the field is empty. */
  fallback: string;
  hint: string;
  onChange: (value: string) => void;
}) {
  const error = colorError(value);
  return (
    <Field data-invalid={error ? true : undefined} className="gap-2">
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder={fallback.toUpperCase()}
          maxLength={7}
          spellCheck={false}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          className="flex-1"
        />
        <input
          type="color"
          aria-label={`Pick ${label.toLowerCase()}`}
          value={isHexColor(value) ? value : fallback}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border bg-muted p-1"
        />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onChange("")}
          disabled={value === ""}
          aria-label={`Reset ${label.toLowerCase()} to default`}
          title="Reset to default"
        >
          <RotateCcw />
        </Button>
      </div>
      {error ? <FieldError role="alert">{error}</FieldError> : <p className="text-xs text-muted-foreground">{hint}</p>}
    </Field>
  );
}

/**
 * The real invoice page, scaled to fit, so the preview can't drift from what gets printed.
 * Logos can be dragged inside the header and the background anywhere on the page.
 */
function Preview({
  html,
  onMove,
  onHeader,
}: {
  html: string;
  onMove: (item: Item, x: number, y: number) => void;
  /** The header's real height in px, so an automatic size can still be shown on its slider. */
  onHeader: (px: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [doc, setDoc] = useState(html);
  // A long address or a tall header makes the page longer than A4; show all of it, footer included.
  const [page, setPage] = useState(1123);
  const move = useRef(onMove);
  const header = useRef(onHeader);
  useEffect(() => {
    move.current = onMove;
    header.current = onHeader;
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reloading the frame on every colour-picker tick would flicker.
  useEffect(() => {
    const timer = setTimeout(() => setDoc(html), 200);
    return () => clearTimeout(timer);
  }, [html]);

  // The frame is same-origin (srcdoc), so dragging is wired from here; inline scripts are not allowed by the CSP.
  const attach = (frame: HTMLIFrameElement) => {
    const d = frame.contentDocument;
    if (!d) return;
    const sheet = d.querySelector<HTMLElement>(".page");
    if (sheet) {
      const top = d.querySelector<HTMLElement>(".plain, .hero");
      const fit = () => {
        setPage(Math.max(1123, Math.ceil(sheet.offsetHeight)));
        if (top) header.current(Math.round(top.offsetHeight));
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(sheet);
      if (top) observer.observe(top);
    }
    d.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const hit = (e.target as Element).closest<HTMLElement>("[data-drag]");
      const kind = (hit?.dataset.drag ?? "bg") as Item;
      const el = hit ?? d.querySelector<HTMLElement>('[data-drag="bg"]');
      const holder = kind === "bg" ? d.querySelector(".page") : el?.closest(".plain, .hero");
      if (!el || !holder) return;
      e.preventDefault();
      const c = holder.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const slackX = c.width - r.width;
      const slackY = c.height - r.height;
      // Dragging the background by an empty spot keeps the image where it is under the pointer.
      const grabX = hit ? e.clientX - r.left : r.width / 2;
      const grabY = hit ? e.clientY - r.top : r.height / 2;
      const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
      let x = slackX > 1 ? clamp(((r.left - c.left) / slackX) * 100) : 50;
      let y = slackY > 1 ? clamp(((r.top - c.top) / slackY) * 100) : 50;
      let moved = false;
      d.body.setPointerCapture(e.pointerId);
      const drag = (ev: PointerEvent) => {
        moved = true;
        if (slackX > 1) x = clamp(((ev.clientX - grabX - c.left) / slackX) * 100);
        if (slackY > 1) y = clamp(((ev.clientY - grabY - c.top) / slackY) * 100);
        el.style.cssText += `;position:absolute;left:${x}%;top:${y}%;transform:translate(-${x}%,-${y}%)`;
      };
      const end = () => {
        d.removeEventListener("pointermove", drag);
        d.removeEventListener("pointerup", end);
        d.removeEventListener("pointercancel", end);
        if (moved) move.current(kind, x, y);
      };
      d.addEventListener("pointermove", drag);
      d.addEventListener("pointerup", end);
      d.addEventListener("pointercancel", end);
    });
  };

  const scale = width ? Math.min(1, width / 794) : 0;
  return (
    <div ref={box} className="overflow-hidden rounded-xl border bg-white shadow-xs" style={{ height: page * scale }}>
      {scale > 0 && (
        <iframe
          title="Invoice preview"
          srcDoc={doc}
          scrolling="no"
          onLoad={(e) => attach(e.currentTarget)}
          className="block border-0"
          style={{ width: 794, height: page, transform: `scale(${scale})`, transformOrigin: "top left" }}
        />
      )}
    </div>
  );
}

/** What owners see on their own invoices; Billing details above fills in the rest of the page. */
export function InvoiceDesignCard({ branding, company }: { branding: Branding; company: Company }) {
  const qc = useQueryClient();
  const saved = savedDesign(branding);
  const [draft, setDraft] = useState<Draft>(saved);
  // A File replaces the saved one, "" removes it, and null or nothing leaves it alone.
  const [files, setFiles] = useState<Partial<Record<FileKey, File | "" | null>>>({});
  const [fileErrors, setFileErrors] = useState<Partial<Record<FileKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [headerPx, setHeaderPx] = useState(96);

  // Choosing a named position drops any dragged one.
  const place = <K extends "invoice_logo_position" | "invoice_extra_logo_position" | "invoice_background_position">(
    item: Item,
    key: K,
    value: Draft[K],
  ) => setDraft((d) => ({ ...d, [key]: value, [AT[item][0]]: "", [AT[item][1]]: "" }));
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const picked = (key: FileKey) => files[key] || null;
  const pickFile = (key: FileKey) => (file: File | null) => setFiles((f) => ({ ...f, [key]: file }));
  const remove = (key: FileKey) => (removed: boolean) => setFiles((f) => ({ ...f, [key]: removed ? "" : null }));

  const urls = {
    invoice_header: useObjectUrl(picked("invoice_header")),
    invoice_logo: useObjectUrl(picked("invoice_logo")),
    invoice_extra_logo: useObjectUrl(picked("invoice_extra_logo")),
    invoice_background: useObjectUrl(picked("invoice_background")),
  };
  const shown = (key: FileKey) => urls[key] ?? (files[key] === "" ? null : resolveAsset(branding[key]));

  const changed = FIELDS.filter((key) => draft[key] !== saved[key]);
  const hasFiles = FILES.some((key) => files[key] != null);
  const invalid =
    colorError(draft.invoice_header_color) ||
    colorError(draft.invoice_footer_color) ||
    colorError(draft.invoice_background_color);
  const dirty = changed.length > 0 || hasFiles;

  const save = useAppMutation({
    mutationFn: brandApi.updateBranding,
    successMessage: "Invoice design saved.",
    silent: true,
  });

  const submit = () => {
    setFormError(null);
    setFileErrors({});
    // Partial update: only send what actually changed.
    const form = new FormData();
    for (const key of changed) form.set(key, String(draft[key]));
    for (const key of FILES) {
      const file = files[key];
      if (file != null) form.set(key, file);
    }
    save.mutate(form, {
      onSuccess: async () => {
        setFiles({});
        await qc.invalidateQueries({ queryKey: qk.brand });
      },
      onError: (e) => {
        if (!(e instanceof ApiError)) return setFormError(errorMessage(e));
        setFileErrors(e.fieldErrors);
        const others = Object.entries(e.fieldErrors).filter(([key]) => !(FILES as readonly string[]).includes(key));
        // Colour and position errors have no field of their own to sit under.
        setFormError(
          others.length || !Object.keys(e.fieldErrors).length
            ? [e.message, ...others.map(([, m]) => m)].join(" ")
            : null,
        );
      },
    });
  };

  const sample: InvoiceDetail = {
    id: 0,
    number: "INV-2026-000001",
    kind: "customer_charge",
    status: "issued",
    description: "Pro 4 · web1.example.com",
    bill_to: {
      name: "Sample Customer",
      email: "customer@example.com",
      phone: "+8801700000000",
      address: "House 1, Road 2, Dhaka",
    },
    total: "4500.00",
    currency: "BDT",
    issued_at: new Date().toISOString(),
    vm_id: null,
    void_reason: null,
    server: {
      id: 0,
      name: "Pro 4",
      specs: [
        { label: "Hostname", value: "web1.example.com" },
        { label: "CPU", value: "4 vCPU" },
        { label: "Memory", value: "8 GB" },
      ],
    },
    deposit_id: null,
    issuer: {
      name: company.name,
      address: company.billing_address,
      phone: company.billing_phone,
      email: branding.support_email ?? "",
      tax_id: company.tax_id,
    },
    branding: {
      name: branding.portal_name ?? company.name,
      logo: resolveAsset(branding.logo),
      brand_color: branding.brand_color ?? "",
      invoice_header: shown("invoice_header"),
      invoice_header_color: draft.invoice_header_color,
      invoice_footer_color: draft.invoice_footer_color,
      invoice_background_color: draft.invoice_background_color,
      invoice_header_height: draft.invoice_header_height,
      invoice_footer_height: draft.invoice_footer_height,
      invoice_header_opacity: draft.invoice_header_opacity,
      invoice_logo: shown("invoice_logo"),
      invoice_logo_position: draft.invoice_logo_position,
      invoice_extra_logo: shown("invoice_extra_logo"),
      invoice_extra_logo_position: draft.invoice_extra_logo_position,
      invoice_background: shown("invoice_background"),
      invoice_background_position: draft.invoice_background_position,
      invoice_background_opacity: draft.invoice_background_opacity,
      invoice_background_size: draft.invoice_background_size,
      invoice_logo_x: draft.invoice_logo_x,
      invoice_logo_y: draft.invoice_logo_y,
      invoice_extra_logo_x: draft.invoice_extra_logo_x,
      invoice_extra_logo_y: draft.invoice_extra_logo_y,
      invoice_background_x: draft.invoice_background_x,
      invoice_background_y: draft.invoice_background_y,
    },
    is_b2b: false,
    payment: { method: "Account credit", reference: "", transaction_id: "TXN-000001" },
    lines: [
      {
        description: "Pro 4 · monthly",
        detail: "web1.example.com",
        start: "2026-01-01",
        end: "2026-01-31",
        amount: "4500.00",
      },
    ],
  };

  const file = (key: FileKey, label: string, hint: string, dark = false) => (
    <FileField
      label={label}
      rule={FILE_RULES.logo}
      file={picked(key)}
      error={fileErrors[key]}
      onChange={pickFile(key)}
      hint={hint}
      current={resolveAsset(branding[key])}
      removed={files[key] === ""}
      onRemovedChange={remove(key)}
      dark={dark}
    />
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoice design</CardTitle>
        <CardDescription>
          Colours and images on the invoices and receipts you issue to customers. The layout stays the same, and a new
          design also applies when you print past invoices.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!invalid) submit();
          }}
          className="space-y-5"
        >
          <FormError message={formError} />

          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-semibold">Header</legend>
            <ColorField
              label="Header colour"
              value={draft.invoice_header_color}
              fallback={isHexColor(branding.brand_color) ? branding.brand_color : "#2e3192"}
              hint="Empty uses your brand colour. A header image covers it."
              onChange={(v) => set("invoice_header_color", v)}
            />
            <SizeField
              label="Header height"
              value={draft.invoice_header_height}
              min={60}
              max={300}
              auto={headerPx}
              hint="Makes the bar or the header image taller or shorter. A header image is cropped to fit."
              onChange={(v) => set("invoice_header_height", v)}
            />
            {file("invoice_header", "Header image", "Full width, about 1588 × 220 px. Replaces the coloured bar.")}
            <Field className="gap-2">
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="invoice-header-opacity">Header image opacity</FieldLabel>
                <span className="text-xs tabular-nums text-muted-foreground">{draft.invoice_header_opacity}%</span>
              </div>
              <input
                id="invoice-header-opacity"
                type="range"
                min={5}
                max={100}
                step={5}
                value={draft.invoice_header_opacity}
                onChange={(e) => set("invoice_header_opacity", Number(e.target.value))}
                className="w-full accent-primary"
              />
              <p className="text-xs text-muted-foreground">Lower it to let the header colour show through the image.</p>
            </Field>
            {file(
              "invoice_logo",
              "Invoice logo",
              "Empty uses your portal logo. PNG with a transparent background works best.",
            )}
            <SelectField
              label="Logo position"
              value={draft.invoice_logo_x ? "custom" : draft.invoice_logo_position}
              onChange={(e) => place("logo", "invoice_logo_position", oneOf(e.target.value, ALIGN, "left"))}
            >
              {draft.invoice_logo_x && <option value="custom">Custom (dragged)</option>}
              {ALIGN.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
            {file(
              "invoice_extra_logo",
              "Extra logo",
              "A second logo or badge, such as a partner or certification mark.",
            )}
            <SelectField
              label="Extra logo position"
              value={draft.invoice_extra_logo_x ? "custom" : draft.invoice_extra_logo_position}
              onChange={(e) => place("extra", "invoice_extra_logo_position", oneOf(e.target.value, ALIGN, "right"))}
            >
              {draft.invoice_extra_logo_x && <option value="custom">Custom (dragged)</option>}
              {ALIGN.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
          </fieldset>

          <fieldset className="space-y-4 border-t pt-5">
            <legend className="mb-3 text-sm font-semibold">Background</legend>
            <ColorField
              label="Background colour"
              value={draft.invoice_background_color}
              fallback="#ffffff"
              hint="Empty keeps the page white. Keep it light so the text stays readable."
              onChange={(v) => set("invoice_background_color", v)}
            />
            {file("invoice_background", "Background image", "Drawn faintly behind the page, such as a watermark.")}
            <SelectField
              label="Background position"
              value={draft.invoice_background_x ? "custom" : draft.invoice_background_position}
              onChange={(e) => place("bg", "invoice_background_position", oneOf(e.target.value, BACKDROP, "center"))}
            >
              {draft.invoice_background_x && <option value="custom">Custom (dragged)</option>}
              {BACKDROP.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
            <Field className="gap-2">
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="invoice-bg-size">Background size</FieldLabel>
                <span className="text-xs tabular-nums text-muted-foreground">{draft.invoice_background_size}%</span>
              </div>
              <input
                id="invoice-bg-size"
                type="range"
                min={20}
                max={100}
                step={5}
                value={draft.invoice_background_size}
                onChange={(e) => set("invoice_background_size", Number(e.target.value))}
                className="w-full accent-primary"
              />
            </Field>
            <Field className="gap-2">
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="invoice-bg-opacity">Background opacity</FieldLabel>
                <span className="text-xs tabular-nums text-muted-foreground">{draft.invoice_background_opacity}%</span>
              </div>
              <input
                id="invoice-bg-opacity"
                type="range"
                min={5}
                max={100}
                step={5}
                value={draft.invoice_background_opacity}
                onChange={(e) => set("invoice_background_opacity", Number(e.target.value))}
                className="w-full accent-primary"
              />
            </Field>
          </fieldset>

          <fieldset className="space-y-4 border-t pt-5">
            <legend className="mb-3 text-sm font-semibold">Footer</legend>
            <ColorField
              label="Footer colour"
              value={draft.invoice_footer_color}
              fallback="#2e3191"
              hint="The bar along the bottom of every page."
              onChange={(v) => set("invoice_footer_color", v)}
            />
            <SizeField
              label="Footer height"
              value={draft.invoice_footer_height}
              min={4}
              max={80}
              auto={14}
              hint="The thickness of the bar along the bottom."
              onChange={(v) => set("invoice_footer_height", v)}
            />
          </fieldset>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={save.isPending} disabled={!dirty || !!invalid}>
              Save invoice design
            </Button>
            {dirty && (
              <Button
                variant="ghost"
                onClick={() => {
                  setDraft(saved);
                  setFiles({});
                  setFileErrors({});
                  setFormError(null);
                }}
              >
                Discard changes
              </Button>
            )}
          </div>
        </form>

        <div className="xl:sticky xl:top-20 xl:self-start">
          <p className="mb-1.5 text-xs font-medium">Live preview with sample data</p>
          <Preview
            html={invoiceHtml(sample, true)}
            onHeader={setHeaderPx}
            onMove={(item, x, y) => setDraft((d) => ({ ...d, [AT[item][0]]: String(x), [AT[item][1]]: String(y) }))}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Drag a logo to place it in the header, or drag anywhere else to move the background.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
