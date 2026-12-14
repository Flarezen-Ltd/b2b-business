import { z } from "zod";

const email = z.email("Enter a valid email address").max(254, "Email is too long");

export const PASSWORD_HINT = "At least 8 characters, with a letter and a number.";

const fullName = z.string().trim().min(2, "Enter your full name").max(150, "Name is too long");

const phone = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(\+?\d{8,15})?$/, "Enter a valid phone number, e.g. 01712345678"));

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/\d/, "Include a number");

const code = z.string().regex(/^\d{6}$/, "Enter the 6-digit code");

const passwordsMatch = {
  check: (v: { new_password: string; confirm_password: string }) => v.new_password === v.confirm_password,
  issue: { path: ["confirm_password"], message: "Passwords don't match" },
};

/** The API's limits for one deposit. */
export const DEPOSIT_LIMITS = { min: 10, max: 500_000 };

const amount = z
  .string()
  .transform((v) => v.replace(/[,\s]/g, ""))
  .pipe(
    z
      .string()
      .min(1, "Enter an amount")
      .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 500 or 500.50")
      .refine((v) => Number(v) >= DEPOSIT_LIMITS.min, "The smallest deposit is 10")
      .refine((v) => Number(v) <= DEPOSIT_LIMITS.max, "The largest deposit is 5,00,000"),
  );

export const schemas = {
  deposit: z.object({
    amount,
    gateway_ref: z.string().trim().min(1, "Enter your payment reference").max(100, "Maximum 100 characters"),
  }),
  login: z.object({
    identifier: z.string().trim().min(3, "Enter your email or phone number"),
    password: z.string().min(1, "Enter your password"),
  }),
  register: z.object({
    full_name: fullName,
    email,
    phone,
    password: newPassword,
  }),
  verify: z.object({ email, code }),
  profile: z.object({ full_name: fullName, phone }),
  forgotPassword: z.object({ email }),
  resetPassword: z
    .object({
      code,
      new_password: newPassword,
      confirm_password: z.string().min(1, "Repeat the new password"),
    })
    .refine(passwordsMatch.check, passwordsMatch.issue),
  changePassword: z
    .object({
      current_password: z.string().min(1, "Enter your current password"),
      new_password: newPassword,
      confirm_password: z.string().min(1, "Repeat the new password"),
    })
    .refine(passwordsMatch.check, passwordsMatch.issue),
  company: z.object({
    name: z.string().trim().min(2, "Enter your company name").max(150, "Name is too long"),
  }),
  domain: z.object({
    hostname: z
      .string()
      .trim()
      .toLowerCase()
      .transform((v) => v.replace(/^https?:\/\//, "").replace(/\/+$/, ""))
      .pipe(
        z
          .string()
          .max(253, "Domain is too long")
          .regex(/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/, "Enter a domain like dash.example.com"),
      ),
  }),
  branding: z.object({
    portal_name: z.string().trim().max(100, "Maximum 100 characters"),
    support_email: z.union([email, z.literal("")], "Enter a valid email address"),
    brand_color: z.string().regex(/^(#[0-9a-fA-F]{6})?$/, "Use a colour like #2DD4BF"),
  }),
};

export interface FileRule {
  extensions: readonly string[];
  maxMB: number;
}

export const FILE_RULES = {
  document: { extensions: ["pdf", "jpg", "jpeg", "png"], maxMB: 10 },
  logo: { extensions: ["svg", "png"], maxMB: 1 },
  avatar: { extensions: ["jpg", "jpeg", "png", "webp"], maxMB: 2 },
} as const satisfies Record<string, FileRule>;

export function fileError(file: File, rule: FileRule): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!rule.extensions.includes(ext)) return `Only ${rule.extensions.join(", ").toUpperCase()} files are allowed`;
  if (file.size === 0) return "This file is empty";
  if (file.size > rule.maxMB * 1024 * 1024) return `File must be ${rule.maxMB} MB or smaller`;
  return null;
}
