"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { FormError, TextField } from "@/components/ui/fields";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { companyApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { schemas } from "@/lib/validation";

export function CreateCompany() {
  const qc = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const create = useAppMutation({
    mutationFn: companyApi.create,
    successMessage: "Company created.",
    silent: true,
    // Also refetches after "You already own a company", which reveals the existing one.
    onSettled: () => qc.invalidateQueries({ queryKey: qk.company }),
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schemas.company),
    defaultValues: { name: "" },
  });

  const submit = handleSubmit(({ name }) => {
    setFormError(null);
    create.mutate(name, {
      onError: (e) => setFormError(applyApiErrors(e, setError, ["name"])),
    });
  });

  return (
    <Card className="mx-auto max-w-lg">
      <CardBody className="p-6 sm:p-8">
        <span className="mb-4 grid size-12 animate-pop place-items-center rounded-2xl bg-brand-1/10 text-brand-ink">
          <Building2 className="size-6" />
        </span>
        <h2 className="font-display text-xl font-semibold">Create your company</h2>
        <p className="mb-5 mt-1 text-sm text-muted">
          Use your registered business name. Each account can own one company.
        </p>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={formError} />
          <TextField
            label="Company name"
            autoComplete="organization"
            placeholder="ABCD Hosting"
            required
            error={errors.name?.message}
            {...register("name")}
          />
          <Button type="submit" size="lg" className="w-full" loading={create.isPending}>
            Create company
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
