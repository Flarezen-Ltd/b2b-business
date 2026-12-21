"use client";

/* eslint-disable @next/next/no-img-element -- previews are blob: or API-hosted URLs */
import { FileText, ImageIcon, Trash2, Undo2, X } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useObjectUrl } from "@/hooks/use-object-url";
import { cn } from "@/lib/utils/cn";
import { fileError, type FileRule } from "@/lib/validation";

const size = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** A file row with a preview, picked by button or drag-and-drop, checked for type and size before upload. */
export function FileField({
  label,
  rule,
  file,
  onChange,
  error,
  hint,
  current,
  dark,
  removed,
  onRemovedChange,
}: {
  label: string;
  rule: FileRule;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  hint?: string;
  /** The saved file's URL, previewed until a new one is picked. */
  current?: string | null;
  /** Preview on a dark background. */
  dark?: boolean;
  /** The saved file is to be deleted on save. Removing is offered only with `onRemovedChange`. */
  removed?: boolean;
  onRemovedChange?: (removed: boolean) => void;
}) {
  const id = useId();
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const picked = useObjectUrl(file?.type.startsWith("image/") ? file : null);
  const preview = picked ?? (file || removed ? null : current);
  const message = localError ?? error;

  const pick = (next: File | null) => {
    const problem = next ? fileError(next, rule) : null;
    setLocalError(problem);
    onChange(problem ? null : next);
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0] ?? null);
  };

  return (
    <Field data-invalid={message ? true : undefined} className="gap-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-lg border bg-card p-3 transition-colors has-[:focus-visible]:border-ring has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
          dragging && "border-dashed border-primary bg-primary/5",
          message && "border-destructive",
        )}
      >
        <span
          className={cn(
            "grid shrink-0 place-items-center overflow-hidden rounded-md border text-muted-foreground",
            "size-12",
            dark ? "bg-neutral-900" : "bg-muted/50",
          )}
        >
          {preview ? (
            <img src={preview} alt="" className="size-full object-contain p-1.5" />
          ) : file ? (
            <FileText className="size-5" />
          ) : (
            <ImageIcon className="size-5 opacity-60" />
          )}
        </span>
        <div className="min-w-32 flex-1">
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <p className={cn("text-xs text-muted-foreground", file && "truncate")}>
            {file ? `${file.name} · ${size(file.size)}` : removed ? "Will be removed when you save" : hint}
          </p>
          <p className="text-xs text-muted-foreground/80">
            {rule.extensions.join(", ").toUpperCase()} · up to {rule.maxMB} MB
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button variant="outline" size="sm" asChild>
            <label htmlFor={id} className="cursor-pointer">
              {file || (current && !removed) ? "Replace" : "Upload"}
            </label>
          </Button>
          {file && (
            <Button variant="ghost" size="icon-sm" onClick={() => pick(null)} aria-label={`Remove ${file.name}`}>
              <X />
            </Button>
          )}
          {!file && current && onRemovedChange && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onRemovedChange(!removed)}
              aria-label={removed ? `Keep the ${label.toLowerCase()}` : `Remove the ${label.toLowerCase()}`}
              title={removed ? "Undo" : "Remove"}
            >
              {removed ? <Undo2 /> : <Trash2 className="text-destructive" />}
            </Button>
          )}
        </div>
        <input
          id={id}
          type="file"
          accept={rule.extensions.map((e) => `.${e}`).join(",")}
          className="sr-only"
          onChange={(e) => {
            pick(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
      </div>
      {message && <FieldError role="alert">{message}</FieldError>}
    </Field>
  );
}
