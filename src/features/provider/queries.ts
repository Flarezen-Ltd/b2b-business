"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { brandApi, companyApi, customerApi, logApi, salesApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";

/** How often a pending decision is checked for. Only runs while the tab is visible. */
const REVIEW_POLL_MS = 10_000;
/** Everything the review outcome unlocks or changes on screen. */
const AFTER_REVIEW: readonly (readonly unknown[])[] = [qk.documents, qk.brand, qk.catalog, ["wallet", "provider"]];
/** A server that is still being set up changes under the customer's eyes, so it is polled. */
const SETTING_UP = new Set(["pending", "provisioning"]);
const SERVER_POLL = { pending: 10_000, idle: 60_000 } as const;

export const useCompany = (enabled = true) => {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: qk.company,
    queryFn: companyApi.get,
    enabled,
    refetchOnWindowFocus: true,
    // Waiting on the reviewer: pick the decision up by itself, without a page reload.
    refetchInterval: (q) => {
      const stage = q.state.data?.stage;
      return stage === "documents" || stage === "review" ? REVIEW_POLL_MS : false;
    },
  });

  const status = query.data?.status;
  const previous = useRef(status);
  useEffect(() => {
    const before = previous.current;
    previous.current = status;
    if (!before || before === status) return;
    AFTER_REVIEW.forEach((queryKey) => void qc.invalidateQueries({ queryKey }));
    // Several components read this query; the id keeps it to one message.
    if (status === "active")
      toast.success("Your company was approved. Everything is unlocked.", { id: "company-status" });
    else if (status === "suspended") toast.error("Your company was suspended.", { id: "company-status" });
  }, [status, qc]);

  return query;
};

const LOGS = { staleTime: 15_000, refetchOnWindowFocus: true } as const;

export const useAuditLogs = () => useQuery({ queryKey: qk.auditLogs, queryFn: () => logApi.audit(), ...LOGS });
export const useEmailLogs = () => useQuery({ queryKey: qk.emailLogs, queryFn: () => logApi.emails(), ...LOGS });
export const useSmsLogs = () => useQuery({ queryKey: qk.smsLogs, queryFn: () => logApi.sms(), ...LOGS });
export const useEmailLog = (id: number | null) =>
  useQuery({
    queryKey: qk.emailLog(id ?? 0),
    queryFn: () => logApi.email(id ?? 0),
    enabled: Boolean(id),
    staleTime: 60_000,
  });

export const useDocuments = (enabled: boolean) =>
  useQuery({
    queryKey: qk.documents,
    queryFn: companyApi.documents,
    enabled,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: (q) =>
      q.state.data?.some(
        (d) => d.status === "pending" || d.scan_status === "pending_scan" || d.scan_status === "scanning",
      )
        ? REVIEW_POLL_MS
        : false,
  });

export const useDocumentTypes = (enabled: boolean) =>
  useQuery({
    queryKey: qk.documentTypes,
    queryFn: companyApi.documentTypes,
    enabled,
    staleTime: 10 * 60_000,
  });

export const useBrandSettings = (enabled: boolean) => useQuery({ queryKey: qk.brand, queryFn: brandApi.get, enabled });

export const useCustomerServers = (enabled = true) =>
  useQuery({
    queryKey: qk.customerServers,
    queryFn: salesApi.customerServers,
    enabled,
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.some((s) => SETTING_UP.has(s.status)) ? SERVER_POLL.pending : SERVER_POLL.idle,
  });

export const useSalesReport = (range: { start?: string; end?: string }, enabled = true) =>
  useQuery({
    queryKey: qk.sales(range.start, range.end),
    queryFn: () => salesApi.report(range),
    enabled,
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: (previous) => previous,
  });

export const useCustomers = (enabled = true) =>
  useQuery({
    queryKey: qk.customers,
    queryFn: customerApi.list,
    enabled,
    staleTime: 10_000,
    refetchOnWindowFocus: true,
  });

export const useCustomer = (id: number) =>
  useQuery({
    queryKey: qk.customer(id),
    queryFn: () => customerApi.get(id),
    enabled: id > 0,
    staleTime: 10_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
