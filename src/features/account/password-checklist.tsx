import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Ticks off the password rules (the same ones `schemas` enforces) while the user types. */
export function PasswordChecklist({ password, repeat }: { password: string; repeat: string }) {
  const rules = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "A letter", ok: /[A-Za-z]/.test(password) },
    { label: "A number", ok: /\d/.test(password) },
    { label: "Both entries match", ok: password.length > 0 && password === repeat },
  ];
  const met = rules.filter((r) => r.ok).length;

  return (
    <div>
      <div aria-hidden className="mb-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            met === rules.length ? "bg-success" : "bg-primary",
          )}
          style={{ width: `${(met / rules.length) * 100}%` }}
        />
      </div>
      <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-1.5 transition-colors",
              rule.ok ? "text-success" : "text-muted-foreground",
            )}
          >
            <span className="grid size-4 shrink-0 place-items-center rounded-full border border-current">
              {rule.ok && <Check className="size-3" aria-hidden />}
            </span>
            {rule.label}
            <span className="sr-only">{rule.ok ? "(done)" : "(not yet)"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
