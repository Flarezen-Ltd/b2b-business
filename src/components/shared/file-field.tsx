"use client";

import { FileText, UploadCloud, X } from "lucide-react";
import { useId, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils/cn";
import { fileError, type FileRule } from "@/lib/validation";

/** Click or drag-and-drop file picker that validates type and size before upload. */
export function FileField({
  label,
  rule,
  file,
  onChange,
  error,
  guide,
}: {
  label: string;
  rule: FileRule;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  /** Extra requirements shown with the format, e.g. the size and shape to upload. */
  guide?: string[];
}) {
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
    <Field data-invalid={message ? true : undefined} className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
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
            "flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed bg-muted/30 px-4 py-5 text-center transition-colors hover:bg-muted/60 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
            dragging && "border-primary bg-primary/5",
            message && "border-destructive",
          )}
        >
          <span className="mb-1 grid size-9 place-items-center rounded-md border bg-background text-muted-foreground">
            {file ? <FileText className="size-4" /> : <UploadCloud className="size-4" />}
          </span>
          <span className="max-w-full text-sm font-medium break-all">
            {file ? file.name : "Choose a file or drag it here"}
          </span>
          <span className="text-xs text-muted-foreground">
            {rule.extensions.join(", ").toUpperCase()} · up to {rule.maxMB} MB
          </span>
          {guide && (
            <ul className="space-y-0.5 text-xs text-muted-foreground">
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
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => pick(null)}
            aria-label="Remove file"
            className="absolute top-2 right-2"
          >
            <X />
          </Button>
        )}
      </div>
      {message && <FieldError role="alert">{message}</FieldError>}
    </Field>
  );
}
