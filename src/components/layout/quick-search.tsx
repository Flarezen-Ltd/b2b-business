"use client";

import { Plus, Search, Server, UserRound, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NAV } from "@/config/nav";
import { useCompany, useCustomers, useCustomerServers } from "@/features/provider/queries";
import { useServers } from "@/features/servers/queries";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";

interface Result {
  group: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
  href: string;
  /** Extra words it can be found by. */
  terms?: string;
}

const PER_GROUP = 6;

function useResults(role: Role, query: string): Result[] {
  const provider = role === "provider";
  const company = useCompany(provider);
  const unlocked = !provider || company.data?.status === "active";
  const own = useServers(!provider);
  const sold = useCustomerServers(provider && unlocked);
  const customers = useCustomers(provider && unlocked);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const pages: Result[] = NAV[role]
    .filter((item) => unlocked || !item.needsActiveCompany)
    .map((item) => ({ group: "Pages", icon: item.icon, label: item.label, href: item.href }));
  const actions: Result[] = unlocked
    ? [{ group: "Actions", icon: Plus, label: "Add funds", href: "/wallet?add=1", terms: "deposit money top up" }]
    : [];
  const services: Result[] = [
    ...(own.data ?? []).map((s) => ({ server: s, owner: "" })),
    ...(sold.data ?? []).map((s) => ({ server: s, owner: `${s.customer.full_name} ${s.customer.email}` })),
  ].map(({ server, owner }) => ({
    group: "Services",
    icon: Server,
    label: server.hostname,
    detail: server.ip_address ?? server.name,
    href: `/services/${server.id}`,
    terms: `${server.name} ${owner}`,
  }));
  const people: Result[] = (customers.data ?? []).map((c) => ({
    group: "Customers",
    icon: UserRound,
    label: c.full_name || c.email,
    detail: c.email,
    href: `/customers/${c.id}`,
    terms: c.phone ?? "",
  }));

  const groups = words.length ? [services, people, actions, pages] : [actions, pages, services, people];
  return groups.flatMap((items) =>
    items
      .filter((r) => {
        const text = `${r.label} ${r.detail ?? ""} ${r.terms ?? ""}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
      .slice(0, words.length || items !== pages ? PER_GROUP : undefined),
  );
}

function Results({ role, onDone }: { role: Role; onDone: () => void }) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(0);
  const results = useResults(role, query);
  const active = Math.min(picked, results.length - 1);

  const open = (result: Result | undefined) => {
    if (!result) return;
    onDone();
    router.push(result.href);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      open(results[active]);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
      e.preventDefault();
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      setPicked(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4">
        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={results.length ? `${id}-${active}` : undefined}
          aria-label="Search"
          autoComplete="off"
          spellCheck={false}
          placeholder={role === "provider" ? "Find a service, customer or page" : "Find a service or page"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPicked(0);
          }}
          onKeyDown={onKeyDown}
          className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div
        id={`${id}-list`}
        role="listbox"
        aria-label="Results"
        className="max-h-[min(24rem,60dvh)] overflow-y-auto p-2"
      >
        {results.map((result, i) => (
          <div key={`${result.group}${result.href}`} role="presentation">
            {result.group !== results[i - 1]?.group && (
              <p aria-hidden className="px-2 pt-2 pb-1 text-xs text-muted-foreground">
                {result.group}
              </p>
            )}
            <div
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => i !== active && setPicked(i)}
              onClick={() => open(result)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 text-sm",
                i === active && "bg-accent",
              )}
            >
              <result.icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 truncate font-medium">{result.label}</span>
              {result.detail && (
                <span className="ml-auto min-w-0 truncate text-xs text-muted-foreground">{result.detail}</span>
              )}
            </div>
          </div>
        ))}
        {!results.length && (
          <p role="status" className="px-2 py-8 text-center text-sm text-muted-foreground">
            Nothing matches “{query.trim()}”. Try a hostname, an IP address or a page name.
          </p>
        )}
      </div>
    </>
  );
}

/** Jump to any page, service or customer. Opens with Ctrl K or ⌘ K. */
export function QuickSearch({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      // Another dialog may hold unsaved input or a payment in progress.
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label="Search"
        aria-keyshortcuts="Control+K Meta+K"
        className="justify-start gap-2 font-normal text-muted-foreground sm:w-64"
      >
        <Search />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ml-auto hidden font-sans text-xs sm:inline">Ctrl K</kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-[12dvh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
        >
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">
            Type to filter, use the arrow keys, press Enter to open.
          </DialogDescription>
          <Results role={role} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
