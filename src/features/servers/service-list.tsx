import Link from "next/link";
import { CopyButton } from "@/components/shared/copy-button";
import { CYCLE_UNIT } from "@/features/packages/parts";
import { cn } from "@/lib/utils/cn";
import { formatPrice, toFine } from "@/lib/utils/money";
import type { CustomerVm, VirtualMachine } from "@/types/api";
import { OsIcon, renewalNote, ServerStatusBadge } from "./parts";

function Service({ server }: { server: VirtualMachine | CustomerVm }) {
  const sold = "customer" in server ? server : null;
  const note = renewalNote(server);
  const margin = sold ? toFine(sold.price) - toFine(sold.cost) : 0;
  const specs = `${server.vcpu} vCPU, ${server.memory_gb} GB RAM, ${server.storage_gb} GB disk`;

  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-accent/60 sm:px-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.2fr)_9.5rem_10rem_9.5rem]">
      <div className="order-1 flex min-w-0 items-center gap-3 lg:order-none">
        <OsIcon src={server.os_icon} label={server.os_label} className="size-10" />
        <div className="min-w-0">
          <Link
            href={`/services/${server.id}`}
            className="font-medium break-all outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
          >
            {server.hostname}
          </Link>
          <p className="truncate text-xs text-muted-foreground">{server.name}</p>
        </div>
      </div>
      {sold ? (
        <div className="order-3 min-w-0 text-sm lg:order-none">
          <p className="truncate">{sold.customer.full_name || sold.customer.email}</p>
          <p className="truncate text-xs text-muted-foreground">{specs}</p>
        </div>
      ) : (
        <p className="order-3 min-w-0 text-xs text-muted-foreground lg:order-none lg:text-sm">{specs}</p>
      )}
      <div className="order-2 justify-self-end lg:order-none lg:justify-self-start">
        <ServerStatusBadge status={server.status} />
        {sold?.suspended_by_owner && <p className="mt-1 text-xs text-muted-foreground">By you</p>}
      </div>
      <div className="order-5 col-span-2 text-sm empty:hidden lg:order-none lg:col-span-1 lg:empty:block">
        {server.ip_address && (
          <span className="relative z-10 inline-flex items-center gap-1 tabular-nums">
            {server.ip_address}
            <CopyButton value={server.ip_address} label="IP address" />
          </span>
        )}
      </div>
      <div className="order-4 text-right text-sm tabular-nums lg:order-none">
        <p className="font-medium">
          {formatPrice(toFine(server.price))}
          <span className="text-xs font-normal text-muted-foreground">/{CYCLE_UNIT[server.cycle]}</span>
        </p>
        {note && (
          <p className={cn("text-xs", note.warn ? "font-medium text-warning" : "text-muted-foreground")}>{note.text}</p>
        )}
        {sold && (
          <p
            className={cn(
              "text-xs",
              margin < 0 ? "text-destructive" : margin > 0 ? "text-success" : "text-muted-foreground",
            )}
            title="What the customer pays minus what you pay, per cycle"
          >
            {margin < 0 ? "You lose " : "You keep "}
            {formatPrice(Math.abs(margin))}
          </p>
        )}
      </div>
    </li>
  );
}

/** Services as rows that turn into stacked cards on phones. Used by both apps. */
export function ServiceList({ servers, label }: { servers: (VirtualMachine | CustomerVm)[]; label: string }) {
  return (
    <ul aria-label={label} className="divide-y">
      {servers.map((server) => (
        <Service key={server.id} server={server} />
      ))}
    </ul>
  );
}
