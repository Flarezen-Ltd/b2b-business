"use client";

import { ArrowLeftRight, Cpu, Globe, HardDrive, MapPin, MemoryStick, SearchX, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { Skeleton } from "@/components/ui/spinner";
import { EmptyState } from "@/components/ui/states";
import { CYCLES } from "@/lib/validation";
import type { CustomerPackage, Processor, Region } from "@/types/api";

export type Cycle = (typeof CYCLES)[number];

export const CYCLE_LABEL: Record<Cycle, string> = { monthly: "Monthly", yearly: "Yearly" };
export const CYCLE_UNIT: Record<Cycle, string> = { monthly: "month", yearly: "year" };
export const PROCESSOR_LABEL: Record<Processor, string> = { intel: "Intel", amd: "AMD" };
export const REGION_LABEL: Record<Region, string> = { bd: "Bangladesh", sg: "Singapore" };

export function CycleSwitch({ value, onChange }: { value: Cycle; onChange: (cycle: Cycle) => void }) {
  return (
    <Chips
      label="Billing cycle"
      value={value}
      onChange={onChange}
      options={CYCLES.map((cycle) => ({ value: cycle, label: CYCLE_LABEL[cycle] }))}
    />
  );
}

/** Processor and region filters shared by both catalogs. */
export function usePackageFilter() {
  const [processor, setProcessor] = useState<Processor | "all">("all");
  const [region, setRegion] = useState<Region | "all">("all");
  return {
    processor,
    setProcessor,
    region,
    setRegion,
    matches: (p: CustomerPackage) =>
      (processor === "all" || p.processor === processor) && (region === "all" || p.region === region),
    reset: () => {
      setProcessor("all");
      setRegion("all");
    },
  };
}

export function PackageFilters({ filter }: { filter: ReturnType<typeof usePackageFilter> }) {
  return (
    <>
      <Chips
        label="Processor"
        value={filter.processor}
        onChange={filter.setProcessor}
        options={[
          { value: "all", label: "All CPUs" },
          { value: "intel", label: "Intel" },
          { value: "amd", label: "AMD" },
        ]}
      />
      <Chips
        label="Region"
        value={filter.region}
        onChange={filter.setRegion}
        options={[
          { value: "all", label: "All regions" },
          { value: "bd", label: REGION_LABEL.bd },
          { value: "sg", label: REGION_LABEL.sg },
        ]}
      />
    </>
  );
}

export function PackageTags({ item }: { item: CustomerPackage }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <Badge tone="brand">{PROCESSOR_LABEL[item.processor] ?? item.processor}</Badge>
      <Badge>
        <MapPin className="size-3" aria-hidden />
        {REGION_LABEL[item.region] ?? item.region}
      </Badge>
      {item.pre_order && <Badge tone="warning">Pre-order</Badge>}
    </span>
  );
}

export function PackageSpecs({ item }: { item: CustomerPackage }) {
  const specs: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: Cpu, label: "Processor", value: `${item.vcpu} vCPU` },
    { icon: MemoryStick, label: "Memory", value: `${item.memory_gb} GB RAM` },
    { icon: HardDrive, label: "Storage", value: `${item.storage_gb} GB NVMe` },
    { icon: ArrowLeftRight, label: "Bandwidth", value: `${item.bandwidth_gb.toLocaleString("en-IN")} GB transfer` },
    { icon: Globe, label: "IP addresses", value: `${item.ipv4} IPv4${item.ipv6 ? ` · ${item.ipv6} IPv6` : ""}` },
  ];
  return (
    <ul className="space-y-2 text-sm">
      {specs.map(({ icon: Icon, label, value }) => (
        <li key={label} className="flex items-center gap-2.5">
          <Icon className="size-4 shrink-0 text-brand-ink" aria-label={label} />
          <span>{value}</span>
        </li>
      ))}
    </ul>
  );
}

export function PackageGridSkeleton() {
  return (
    <div role="status" aria-label="Loading packages" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-96 rounded-2xl" />
      ))}
    </div>
  );
}

export function NoMatches({ onReset }: { onReset: () => void }) {
  return (
    <Card>
      <EmptyState
        icon={SearchX}
        title="No packages match"
        description="Try another processor, region or search."
        action={
          <button type="button" onClick={onReset} className="text-sm font-semibold text-brand-ink hover:underline">
            Clear filters
          </button>
        }
      />
    </Card>
  );
}
