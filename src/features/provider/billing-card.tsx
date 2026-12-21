"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormError, TextareaField, TextField } from "@/components/shared/fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppMutation } from "@/hooks/use-app-mutation";
import { companyApi } from "@/lib/api/endpoints";
import { applyApiErrors } from "@/lib/api/form-errors";
import { qk } from "@/lib/api/keys";
import { schemas } from "@/lib/validation";
import type { BillingDetails, Company } from "@/types/api";

const FIELDS = ["billing_address", "billing_phone", "tax_id"] as const;

/** Printed on every invoice the company issues from now on. */
export function BillingCard({ company }: { company: Company }) {
  const qc = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schemas.billing),
    values: { billing_address: company.billing_address, billing_phone: company.billing_phone, tax_id: company.tax_id },
    resetOptions: { keepDirtyValues: true },
  });

  const save = useAppMutation({
    mutationFn: (details: BillingDetails) => companyApi.updateBilling(details),
    successMessage: "Billing details saved.",
    silent: true,
    onSuccess: (saved) => {
      reset(saved, { keepDirtyValues: false });
      return qc.invalidateQueries({ queryKey: qk.company });
    },
    onError: (e) => setFormError(applyApiErrors(e, setError, FIELDS)),
  });

  return (
    <Card className="mt-5">
      <CardHeader>
        <CardTitle>Billing details</CardTitle>
        <CardDescription>
          Printed on the invoices and receipts you issue to customers. Invoices already issued keep the details they
          had.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={handleSubmit((values) => {
            setFormError(null);
            save.mutate(values);
          })}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div className="empty:hidden sm:col-span-2">
            <FormError message={formError} />
          </div>
          <TextareaField
            label="Business address"
            autoComplete="street-address"
            rows={3}
            maxLength={500}
            containerClassName="sm:col-span-2"
            error={errors.billing_address?.message}
            {...register("billing_address")}
          />
          <TextField
            label="Billing phone"
            type="tel"
            autoComplete="tel"
            placeholder="+8801712345678"
            error={errors.billing_phone?.message}
            {...register("billing_phone")}
          />
          <TextField
            label="BIN / VAT number"
            autoComplete="off"
            hint="Leave empty if you're not VAT registered."
            error={errors.tax_id?.message}
            {...register("tax_id")}
          />
          <div className="sm:col-span-2">
            <Button type="submit" loading={save.isPending} disabled={!isDirty}>
              Save billing details
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
