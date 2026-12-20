"use client";

import { FileText, UploadCloud, X } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import { cn } from "@/lib/utils/cn";
import { fileError, type FileRule } from "@/lib/validation";

interface Props {
  label: string;
  rule: FileRule;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  /** Extra requirements shown with the format, e.g. the size and shape to upload. */
  guide?: string[];
}

/** Click or drag-and-drop file picker that validates type and size before upload. */
export function FileField({ label, rule, file, onChange, error, guide }: Props) {
  const id = useId();
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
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
    <div className="space-y-1.5">
      <span className="block text-[13px] font-medium">{label}</span>
      <div className="relative">
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-surface-2/40 px-4 py-6 text-center transition-colors hover:border-brand-1/60 has-[:focus-visible]:border-brand-1",
            dragging && "border-brand-1 bg-brand-1/10",
            message && "border-danger",
          )}
        >
          <span className="grid size-11 place-items-center rounded-xl bg-brand-1/10 text-brand-ink">
            {file ? <FileText className="size-5" /> : <UploadCloud className="size-5" />}
          </span>
          <span className="max-w-full break-all text-sm font-medium">
            {file ? file.name : "Choose a file or drag it here"}
          </span>
          <span className="text-xs text-muted">
            {rule.extensions.join(", ").toUpperCase()} · up to {rule.maxMB} MB
          </span>
          {guide && (
            <ul className="space-y-0.5 text-xs text-muted">
              {guide.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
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
        </label>
        {file && (
          <button
            type="button"
            onClick={() => pick(null)}
            aria-label="Remove file"
            className="absolute right-2 top-2 rounded-lg p-1.5 text-muted hover:bg-surface hover:text-fg"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {message && (
        <p role="alert" className="text-xs font-medium text-danger">
          {message}
        </p>
      )}
    </div>
  );
}
