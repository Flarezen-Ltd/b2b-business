"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy. Please select the text and copy it manually.");
    }
  };

  return (
    <Button variant="ghost" size="icon-sm" onClick={copy} aria-label={`Copy ${label}`} title="Copy">
      {copied ? <Check className="text-success" /> : <Copy />}
    </Button>
  );
}
