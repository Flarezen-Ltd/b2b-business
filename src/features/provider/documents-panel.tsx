"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { FormError, SelectField } from "@/components/ui/fields";
import { FileField } from "@/components/ui/file-field";
import { Skeleton } from "@/components/ui/spinner";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useDocuments, useDocumentTypes } from "@/hooks/queries";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { companyApi } from "@/lib/api/endpoints";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";
import { formatDate, resolveAsset, titleCase } from "@/lib/utils/format";
import { FILE_RULES } from "@/lib/validation";
import type { CompanyDocument } from "@/types/api";

function useRefreshDocuments() {
  const qc = useQueryClient();
  return () =>
    Promise.all([qc.invalidateQueries({ queryKey: qk.documents }), qc.invalidateQueries({ queryKey: qk.company })]);
}

function UploadForm() {
  const types = useDocumentTypes(true);
  const refresh = useRefreshDocuments();
  const [type, setType] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [missing, setMissing] = useState<{ type?: string; file?: string }>({});
  const upload = useAppMutation({
    mutationFn: companyApi.upload,
    successMessage: "Document uploaded.",
    silent: true,
    onSuccess: () => {
      setType("");
      setFile(null);
      return refresh();
    },
  });
  const fieldErrors = upload.error instanceof ApiError ? upload.error.fieldErrors : {};

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setMissing({
      type: type ? undefined : "Choose a document type",
      file: file ? undefined : "Choose a file",
    });
    if (type && file) upload.mutate({ type, file });
  };

  if (types.isError) return <ErrorState error={types.error} onRetry={() => types.refetch()} />;

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError
        message={upload.isError && !fieldErrors.type && !fieldErrors.file ? errorMessage(upload.error) : null}
      />
      <SelectField
        label="Document type"
        required
        value={type}
        disabled={types.isPending}
        error={fieldErrors.type ?? missing.type}
        onChange={(e) => {
          setType(e.target.value);
          setMissing((m) => ({ ...m, type: undefined }));
        }}
      >
        <option value="">{types.isPending ? "Loading…" : "Choose a type"}</option>
        {types.data?.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <FileField
        label="File"
        rule={FILE_RULES.document}
        file={file}
        error={fieldErrors.file ?? missing.file}
        onChange={(f) => {
          setFile(f);
          setMissing((m) => ({ ...m, file: undefined }));
          upload.reset();
        }}
      />
      <Button type="submit" className="w-full" loading={upload.isPending}>
        {!upload.isPending && <Upload className="size-4" />}
        Upload document
      </Button>
    </form>
  );
}

export function DocumentsPanel() {
  const documents = useDocuments(true);
  const types = useDocumentTypes(true);
  const refresh = useRefreshDocuments();
  const [removing, setRemoving] = useState<CompanyDocument | null>(null);
  const remove = useAppMutation({
    mutationFn: companyApi.deleteDocument,
    successMessage: "Document deleted.",
    onSettled: () => {
      setRemoving(null);
      return refresh();
    },
  });
  // Once a document is approved the company is verified, so nothing more can be added.
  const canUpload = !documents.data?.some((d) => d.status === "approved");
  const label = (value: string) => types.data?.find((t) => t.value === value)?.label ?? titleCase(value);

  return (
    <div className={canUpload ? "grid items-start gap-5 lg:grid-cols-[1fr_1.5fr]" : "grid gap-5"}>
      {canUpload && (
        <Card>
          <CardHeader title="Add a document" />
          <CardBody>
            <UploadForm />
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Your documents"
          description={documents.data ? `${documents.data.length} uploaded` : undefined}
        />
        {documents.isPending ? (
          <CardBody className="space-y-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </CardBody>
        ) : documents.isError ? (
          <ErrorState error={documents.error} onRetry={() => documents.refetch()} />
        ) : documents.data.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Upload a passport, national ID or trade licence to get started."
          />
        ) : (
          <ul className="divide-y divide-line stagger">
            {documents.data.map((doc) => {
              const href = resolveAsset(doc.file);
              return (
                <li
                  key={doc.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-surface-2/50"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-1/10 text-brand-ink">
                    <FileText className="size-5" />
                  </span>
                  <div className="min-w-36 flex-1">
                    <p className="text-sm font-semibold">{label(doc.type)}</p>
                    <p className="text-xs text-muted">Uploaded {formatDate(doc.created_at)}</p>
                  </div>
                  <StatusBadge status={doc.status} />
                  <div className="flex gap-1">
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonStyles({
                          variant: "ghost",
                          size: "icon",
                        })}
                        aria-label={`View ${label(doc.type)}`}
                        title="View"
                      >
                        <ExternalLink className="size-4" />
                      </a>
                    )}
                    {doc.status !== "approved" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setRemoving(doc)}
                        aria-label={`Delete ${label(doc.type)}`}
                        title="Delete"
                      >
                        <Trash2 className="size-4 text-danger" />
                      </Button>
                    )}
                  </div>
                  {doc.status === "rejected" && doc.note && (
                    <p className="w-full break-words rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
                      Reason: {doc.note}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.id)}
        title="Delete this document?"
        description="The file will be removed from your company. You can upload it again later."
        confirmLabel="Delete"
        loading={remove.isPending}
      />
    </div>
  );
}
