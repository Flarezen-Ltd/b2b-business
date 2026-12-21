"use client";

import { StatCardSkeleton, CardGridSkeleton } from "@/components/shared/loading";
import { useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Network,
  Play,
  Power,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  Activity,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { CopyButton } from "@/components/shared/copy-button";
import { TextField } from "@/components/shared/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/states";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { useOsImages, useServerCredentials, useVmStatus } from "./queries";
import { serverApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";
import { cn } from "@/lib/utils/cn";
import { schemas } from "@/lib/validation";
import type { PowerAction, VirtualMachine, VmCredentials } from "@/types/api";
import { OsPicker } from "./os-picker";

/** How long a shown login stays on screen before it is dropped from memory. */
const LOGIN_VISIBLE_MS = 2 * 60_000;

const POWER: Record<
  PowerAction,
  { label: string; icon: LucideIcon; text: string; done: string; confirm?: string; tone: string }
> = {
  boot: {
    label: "Start",
    icon: Play,
    text: "Turn the server on",
    done: "Start queued. The server will be running shortly.",
    tone: "text-success bg-success/10",
  },
  restart: {
    label: "Restart",
    icon: RotateCw,
    text: "Reboot, keeping your data",
    done: "Restart queued. It will be back in a moment.",
    confirm: "The server goes offline for a short while and anything running on it is interrupted.",
    tone: "text-primary bg-primary/12",
  },
  shutdown: {
    label: "Shut down",
    icon: Power,
    text: "Turn the server off",
    done: "Shutdown queued.",
    confirm: "The server goes offline until you start it again. Billing continues while it is off.",
    tone: "text-destructive bg-destructive/12",
  },
};

/** What the hypervisor says right now. It is fetched live, so a failure only hides this card. */
function LiveStatus({ server }: { server: VirtualMachine }) {
  const live = useVmStatus(server.id, server.status === "active");
  const data = live.data;
  const state = !data ? null : data.is_busy ? "busy" : data.is_running ? "running" : "stopped";
  const extra = data ? [...(data.nat_ip ? [data.nat_ip] : []), ...data.additional_ipv4] : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live status</CardTitle>
        <CardDescription>Read from the server itself.</CardDescription>
        <CardAction>
          {
            <Button
              variant="ghost"
              size="sm"
              onClick={() => live.refetch()}
              loading={live.isFetching && !live.isPending}
            >
              {!(live.isFetching && !live.isPending) && <RefreshCw className="size-3.5" />}
              Refresh
            </Button>
          }
        </CardAction>
      </CardHeader>
      <CardContent>
        {live.isPending ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-busy="true" aria-label="Reading live status">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
        ) : !data ? (
          <p
            role="status"
            className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground"
          >
            We couldn&apos;t reach the server just now.{" "}
            <button type="button" onClick={() => live.refetch()} className="font-semibold text-primary hover:underline">
              Try again
            </button>
          </p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-muted/50 p-3.5">
                <Activity className="size-4 text-primary" aria-hidden />
                <p
                  className={cn(
                    "mt-2 flex items-center gap-2 text-lg font-semibold",
                    state === "running" && "text-success",
                    state === "stopped" && "text-destructive",
                    state === "busy" && "text-warning",
                  )}
                >
                  <span className="relative flex size-2.5" aria-hidden>
                    {state !== "stopped" && (
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none" />
                    )}
                    <span className="relative inline-flex size-2.5 rounded-full bg-current" />
                  </span>
                  {state === "busy" ? "Working…" : state === "running" ? "Powered on" : "Powered off"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {data.is_busy ? "Another action is in progress" : "Power state"}
                </p>
              </div>
              <div className="rounded-xl bg-muted/50 p-3.5">
                <Cpu className="size-4 text-primary" aria-hidden />
                <p className="mt-2 truncate text-lg font-semibold" title={data.os_name ?? undefined}>
                  {data.os_name ?? "—"}
                </p>
                <p className="truncate text-xs text-muted-foreground" title={data.os_kernel ?? undefined}>
                  {data.os_kernel ? `Kernel ${data.os_kernel}` : "Operating system"}
                </p>
              </div>
              <div className="rounded-xl bg-muted/50 p-3.5">
                <Network className="size-4 text-primary" aria-hidden />
                <p className="mt-2 text-lg font-semibold tabular-nums">{extra.length}</p>
                <p className="text-xs text-muted-foreground">Extra address{extra.length === 1 ? "" : "es"}</p>
              </div>
            </div>
            {extra.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {extra.map((ip) => (
                  <li key={ip} className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs">
                    {ip}
                    <CopyButton value={ip} label="address" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PowerControls({ server }: { server: VirtualMachine }) {
  const qc = useQueryClient();
  const [asking, setAsking] = useState<PowerAction | null>(null);
  const power = useAppMutation({
    mutationFn: (action: PowerAction) => serverApi.power(server.id, action),
    onSuccess: (_, action) => {
      toast.success(POWER[action].done);
      setAsking(null);
    },
    onError: () => setAsking(null),
    onSettled: () => {
      // The action is queued, so what it did shows up a little later.
      setTimeout(() => qc.invalidateQueries({ queryKey: qk.server(server.id) }), 3000);
      return qc.invalidateQueries({ queryKey: qk.servers });
    },
  });
  const run = (action: PowerAction) => (POWER[action].confirm ? setAsking(action) : power.mutate(action));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Power</CardTitle>
        <CardDescription>Start, restart or shut down your server.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(Object.keys(POWER) as PowerAction[]).map((action) => {
          const { label, icon: Icon, text, tone } = POWER[action];
          const busy = power.isPending && power.variables === action;
          return (
            <button
              key={action}
              type="button"
              disabled={power.isPending}
              onClick={() => run(action)}
              className="group flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all hover:border-primary/50 disabled:pointer-events-none disabled:opacity-60"
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg transition-transform duration-300",
                  tone,
                )}
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-5" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block truncate text-xs text-muted-foreground">{text}</span>
              </span>
            </button>
          );
        })}
      </CardContent>
      <ConfirmDialog
        open={asking !== null}
        onClose={() => !power.isPending && setAsking(null)}
        onConfirm={() => asking && power.mutate(asking)}
        loading={power.isPending}
        title={asking ? `${POWER[asking].label} ${server.hostname}?` : ""}
        description={asking ? (POWER[asking].confirm ?? "") : ""}
        confirmLabel={asking ? POWER[asking].label : "Confirm"}
        danger={asking === "shutdown"}
      />
    </Card>
  );
}

function Secret({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3.5 py-3">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p
          className="break-all font-mono text-sm font-medium"
          aria-label={secret && !visible ? `${label} hidden` : undefined}
        >
          {secret && !visible ? "•".repeat(Math.min(Math.max(value.length, 8), 24)) : value}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        {secret && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
        <CopyButton value={value} label={label.toLowerCase()} />
      </div>
    </div>
  );
}

/**
 * The server's login. It is asked for only when the customer clicks, kept in memory alone (so a
 * reload or a new tab starts hidden again), and dropped from memory after a couple of minutes.
 */
function ServerLogin({ server }: { server: VirtualMachine }) {
  const qc = useQueryClient();
  const credentials = useServerCredentials(server.id);
  const [asking, setAsking] = useState(false);
  const key = qk.credentials(server.id);
  const login = credentials.data;

  const forget = () => void qc.resetQueries({ queryKey: key });

  // Drops it from memory again after a while, and when the customer leaves the page.
  useEffect(() => {
    if (!credentials.dataUpdatedAt || !login) return;
    const timer = setTimeout(forget, LOGIN_VISIBLE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `forget` only closes over stable values
  }, [credentials.dataUpdatedAt, Boolean(login)]);
  useEffect(() => forget, []); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = useAppMutation({
    mutationFn: () => serverApi.resetPassword(server.id),
    onSuccess: (next: VmCredentials) => {
      qc.setQueryData(key, next);
      toast.success("Password reset. Your new login is shown below.");
      setAsking(false);
    },
    onError: () => setAsking(false),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Server login</CardTitle>
        <CardDescription>Use it to sign in to your server.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {login ? (
          <div className="space-y-2.5">
            <Secret label="Username" value={login.username} />
            <Secret label="Password" value={login.password} secret />
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              We don&apos;t store this password. It is shown only here, and disappears when you hide it, reload the page
              or after two minutes.
            </p>
          </div>
        ) : credentials.isFetching ? (
          <div className="space-y-2.5" aria-busy="true" aria-label="Loading login">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : credentials.isError ? (
          <ErrorState
            title="We couldn't get the login"
            error={credentials.error}
            onRetry={() => credentials.refetch()}
          />
        ) : (
          <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
            The login is hidden. We fetch it from the server only when you ask.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {login ? (
            <Button variant="outline" onClick={forget}>
              <EyeOff className="size-4" /> Hide login
            </Button>
          ) : (
            <Button onClick={() => credentials.refetch()} loading={credentials.isFetching}>
              {!credentials.isFetching && <KeyRound className="size-4" />}
              Show login
            </Button>
          )}
          <Button variant="outline" onClick={() => setAsking(true)} disabled={reset.isPending}>
            <RefreshCw className="size-4" /> Reset password
          </Button>
        </div>
      </CardContent>
      <ConfirmDialog
        open={asking}
        onClose={() => !reset.isPending && setAsking(false)}
        onConfirm={() => reset.mutate()}
        loading={reset.isPending}
        title="Reset the server password?"
        description="A new password replaces the old one right away. Anything that signs in with the old password will stop working."
        confirmLabel="Reset password"
      />
    </Card>
  );
}

function RebuildDialog({ server, open, onClose }: { server: VirtualMachine; open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const images = useOsImages(open);
  const [os, setOs] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [missing, setMissing] = useState<string>();
  const [host, setHost] = useState(server.hostname);
  const [hostError, setHostError] = useState<string>();

  const rebuild = useAppMutation({
    mutationFn: (body: { os_image: number; hostname?: string }) => serverApi.rebuild(server.id, body),
    silent: true,
    onSuccess: (next) => {
      // The old password is gone with the old system.
      qc.resetQueries({ queryKey: qk.credentials(server.id) });
      qc.setQueryData(qk.server(server.id), next);
      toast.success("Rebuild started. Your server is being set up again.");
      onClose();
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.servers }),
  });

  const confirmed = typed.trim().toLowerCase() === server.hostname.toLowerCase();
  const submit = () => {
    if (rebuild.isPending) return;
    if (os === null) return setMissing("Choose an operating system");
    if (!confirmed) return;
    const name = host.trim().toLowerCase();
    // Only sent when it changed: leaving it out keeps the current one.
    const changed = name !== server.hostname.toLowerCase();
    if (changed) {
      const parsed = schemas.deployServer.shape.hostname.safeParse(name);
      if (!parsed.success) return setHostError(parsed.error.issues[0]?.message);
    }
    rebuild.mutate({ os_image: os, ...(changed ? { hostname: name } : {}) });
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => !rebuild.isPending && onClose()}
      title="Rebuild this server"
      description="Install a fresh operating system."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={rebuild.isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={submit} loading={rebuild.isPending} disabled={!confirmed}>
            Erase and rebuild
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <p
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Everything on <strong>{server.hostname}</strong> is erased for good, including files, databases and
            settings. The server keeps its plan and price. Its password changes too.
          </span>
        </p>
        {images.isPending ? (
          <CardGridSkeleton count={4} className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-4" />
        ) : images.isError ? (
          <ErrorState error={images.error} onRetry={() => images.refetch()} />
        ) : (
          <OsPicker
            images={images.data}
            value={os}
            error={missing}
            onChange={(value) => {
              setOs(value);
              setMissing(undefined);
            }}
          />
        )}
        {rebuild.isError && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errorMessage(rebuild.error)}
          </p>
        )}
        <TextField
          label="Hostname"
          hint="Leave it as it is to keep the current hostname."
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={253}
          value={host}
          error={hostError}
          onChange={(e) => {
            setHost(e.target.value);
            setHostError(undefined);
          }}
        />
        <TextField
          label={`Type ${server.hostname} to confirm`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
        />
      </div>
    </ModalDialog>
  );
}

function CancelServer({ server }: { server: VirtualMachine }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const confirmed = typed.trim().toLowerCase() === server.hostname.toLowerCase();

  const cancel = useAppMutation({
    mutationFn: () => serverApi.cancel(server.id),
    silent: true,
    onSuccess: (next) => {
      qc.resetQueries({ queryKey: qk.credentials(server.id) });
      qc.setQueryData(qk.server(server.id), next);
      toast.success(`${server.hostname} was cancelled.`);
      setOpen(false);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.servers }),
  });
  const close = () => {
    if (cancel.isPending) return;
    setOpen(false);
    setTyped("");
    cancel.reset();
  };

  return (
    <>
      <Button variant="destructive-soft" onClick={() => setOpen(true)}>
        Cancel server
      </Button>
      <ModalDialog
        open={open}
        onClose={close}
        title="Cancel this server"
        description="Stop it for good."
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={cancel.isPending}>
              Keep server
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmed && !cancel.isPending && cancel.mutate()}
              loading={cancel.isPending}
              disabled={!confirmed}
            >
              Cancel server
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            <Ban className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <strong>{server.hostname}</strong> stops right away and never renews. There is <strong>no refund</strong>{" "}
              and this cannot be undone.
            </span>
          </p>
          {cancel.isError && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorMessage(cancel.error)}
            </p>
          )}
          <TextField
            label={`Type ${server.hostname} to confirm`}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (confirmed && !cancel.isPending) cancel.mutate();
              }
            }}
          />
        </div>
      </ModalDialog>
    </>
  );
}

function DangerZone({ server }: { server: VirtualMachine }) {
  const [open, setOpen] = useState(false);
  const active = server.status === "active";
  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle>Danger zone</CardTitle>
        <CardDescription>These actions cannot be taken back.</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-border py-1">
        {active && (
          <div className="flex flex-wrap items-center gap-4 py-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive">
              <RefreshCw className="size-4" />
            </span>
            <div className="min-w-48 flex-1">
              <h2 className="text-base font-semibold">Rebuild</h2>
              <p className="text-sm text-muted-foreground">Erase this server and install an operating system again.</p>
            </div>
            <Button variant="destructive-soft" onClick={() => setOpen(true)}>
              Rebuild server
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4 py-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive">
            <Ban className="size-4" />
          </span>
          <div className="min-w-48 flex-1">
            <h2 className="text-base font-semibold">Cancel</h2>
            <p className="text-sm text-muted-foreground">
              Stop this server for good. It never renews, and nothing is refunded.
            </p>
          </div>
          <CancelServer server={server} />
        </div>
      </CardContent>
      {open && <RebuildDialog server={server} open={open} onClose={() => setOpen(false)} />}
    </Card>
  );
}

/** Everything a customer can do to a running server. */
export function ServerActions({ server }: { server: VirtualMachine }) {
  if (server.status === "suspended") {
    return (
      <div className="mb-5 space-y-5">
        <p
          role="status"
          className="rounded-xl border border-dashed border-border px-4 py-3 text-center text-sm text-muted-foreground"
        >
          Power, login and rebuild are available again once the renewal is paid.
        </p>
        <DangerZone server={server} />
      </div>
    );
  }
  if (server.status !== "active") {
    return (
      <p
        role="status"
        className="mb-5 rounded-xl border border-dashed border-border px-4 py-3 text-center text-sm text-muted-foreground"
      >
        {server.status === "cancelled"
          ? "This server was cancelled, so it has no controls."
          : server.status === "failed"
            ? "This server could not be set up, so it has no controls."
            : "Power, login and rebuild appear here as soon as your server is running."}
      </p>
    );
  }
  return (
    <div className="mb-5 space-y-5">
      <LiveStatus server={server} />
      <PowerControls server={server} />
      <ServerLogin server={server} />
      <DangerZone server={server} />
    </div>
  );
}
