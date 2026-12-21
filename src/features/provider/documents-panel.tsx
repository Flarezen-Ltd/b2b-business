"use client";

import { ListSkeleton } from "@/components/shared/loading";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormError, SelectField } from "@/components/shared/fields";
import { FileField } from "@/components/shared/file-field";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { useDocuments, useDocumentTypes } from "./queries";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { companyApi } from "@/lib/api/endpoints";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { qk } from "@/lib/api/keys";
import { formatDate, resolveAsset, titleCase } from "@/lib/utils/format";
import { FILE_RULES } from "@/lib/validation";
import type { CompanyDocument, DocumentCategory } from "@/types/api";

const GROUPS: { category: DocumentCategory; title: string; description: string }[] = [
  {
    category: "personal",
    title: "Personal documents",
    description: "The owner's NID or passport. Others are optional.",
  },
  { category: "business", title: "Business documents", description: "Trade licence required. Others are optional." },
];

function useRefreshDocuments() {
  const qc = useQueryClient();
  return () =>
    Promise.all([qc.invalidateQueries({ queryKey: qk.documents }), qc.invalidateQueries({ queryKey: qk.company })]);
}

function UploadForm({ category }: { category: DocumentCategory }) {
  const types = useDocumentTypes(true);
  const options = types.data?.filter((t) => t.category === category);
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
        {options?.map((t) => (
          <option key={t.value} value={t.value}>
            {t.value === "trade_license" ? `${t.label} (required)` : t.label}
          </option>
        ))}
      </SelectField>
      <FileField
        label="File"
        hint="A clear scan or photo of the whole document"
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
    <div className={canUpload ? "grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_1.5fr]" : "grid gap-5"}>
      {canUpload && (
        <div className="space-y-5">
          {GROUPS.map((g) => (
            <Card key={g.category}>
              <CardHeader>
                <CardTitle>{g.title}</CardTitle>
                <CardDescription>{g.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <UploadForm category={g.category} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Your documents</CardTitle>
          <CardDescription>{documents.data ? `${documents.data.length} uploaded` : undefined}</CardDescription>
        </CardHeader>
        {documents.isPending ? (
          <CardContent className="space-y-3">
            <ListSkeleton rows={2} />
          </CardContent>
        ) : documents.isError ? (
          <ErrorState error={documents.error} onRetry={() => documents.refetch()} />
        ) : documents.data.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Upload the owner's NID or passport and your trade licence to get started."
          />
        ) : (
          GROUPS.map((g) => {
            const docs = documents.data.filter((d) => d.category === g.category);
            return (
              <section key={g.category} aria-label={g.title} className="border-t border-border first:border-t-0">
                <h3 className="px-5 pt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {g.title}
                </h3>
                {docs.length === 0 && <p className="px-5 py-4 text-sm text-muted-foreground">Nothing uploaded yet.</p>}
                <ul className="divide-y divide-border">
                  {docs.map((doc) => {
                    const href = resolveAsset(doc.file);
                    return (
                      <li
                        key={doc.id}
                        className="flex flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-muted/50"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                          <FileText className="size-4" />
                        </span>
                        <div className="min-w-36 flex-1">
                          <p className="text-sm font-semibold">{label(doc.type)}</p>
                          <p className="text-xs text-muted-foreground">Uploaded {formatDate(doc.created_at)}</p>
                        </div>
                        <StatusBadge status={doc.status} />
                        <div className="flex gap-1">
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonVariants({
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
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                        {doc.status === "rejected" && doc.note && (
                          <p className="w-full break-words rounded-xl border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                            Reason: {doc.note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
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
