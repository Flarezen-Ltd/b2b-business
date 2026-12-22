import { z } from "zod";

const email = z.email("Enter a valid email address").max(254, "Email is too long");

export const PASSWORD_HINT = "At least 8 characters, with a letter and a number.";

const fullName = z.string().trim().min(2, "Enter your full name").max(150, "Name is too long");

/** Spaces, dashes and brackets are dropped, so `+880 1712-345678` and `01712345678` both work. */
const cleanPhone = (v: string) => v.replace(/[\s\-()]/g, "");

/** Required: it is how the account is verified and signed into. */
const phone = z
  .string()
  .transform(cleanPhone)
  .pipe(
    z
      .string()
      .min(1, "Enter your phone number")
      .regex(/^\+?\d{8,15}$/, "Enter a valid phone number, e.g. 01712345678"),
  );

/** A phone number, or an email address. */
const identifier = z.string().trim().min(3, "Enter your phone number or email");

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
const DEPOSIT_LIMITS = { min: 10, max: 500_000 };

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

export const CYCLES = ["monthly", "yearly"] as const;

const packagePrice = z.string().transform((v) => v.replace(/[,\s]/g, ""));

/** A package's customer-facing name and prices. A cycle that is switched off has no price. */
const packageSettings = z
  .object({
    name: z.string().trim().min(1, "Enter the name your customers will see").max(100, "Maximum 100 characters"),
    offer_monthly: z.boolean(),
    offer_yearly: z.boolean(),
    price_monthly: packagePrice,
    price_yearly: packagePrice,
  })
  .superRefine((v, ctx) => {
    for (const cycle of CYCLES) {
      const price = v[`price_${cycle}`];
      if (!v[`offer_${cycle}`]) continue;
      if (!/^\d{1,9}(\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
        const message = "Enter a price above 0, with at most 2 decimals";
        ctx.addIssue({ code: "custom", path: [`price_${cycle}`], message });
      }
    }
    if (!CYCLES.some((cycle) => v[`offer_${cycle}`])) {
      ctx.addIssue({ code: "custom", path: ["offer_monthly"], message: "Offer at least one billing cycle" });
    }
  });

const HOSTNAME_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
/** What a customer types when they deploy a server. The plan, cycle and OS are picked, not typed. */
const deployServer = z.object({
  hostname: z
    .string()
    .trim()
    .min(1, "Enter a hostname")
    .max(253, "Maximum 253 characters")
    .refine(
      (v) => v.split(".").every((label) => HOSTNAME_LABEL.test(label)),
      "Use letters, numbers and hyphens, with dots between parts, like web1.example.com",
    ),
});

/** Words the API keeps for itself; it refuses them too, this only saves a round trip. */
const RESERVED_SLUGS = ["www", "api", "admin", "app", "dash", "mail", "portals", "static", "media"] as const;

const billingAddress = z.string().trim().max(500, "Maximum 500 characters");

/** The free portal address: `{slug}.portals.…`. */
const slug = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Use at least 3 characters")
    .max(40, "Use at most 40 characters")
    .regex(/^[a-z0-9-]+$/, "Use only lowercase letters, numbers and hyphens")
    .regex(/^[a-z0-9].*[a-z0-9]$/, "Start and end with a letter or number")
    .refine((v) => !(RESERVED_SLUGS as readonly string[]).includes(v), "That name is reserved. Try another one."),
});

export const schemas = {
  slug,
  packageSettings,
  deployServer,
  deposit: z.object({
    amount,
    gateway_ref: z.string().trim().min(1, "Enter your payment reference").max(100, "Maximum 100 characters"),
  }),
  login: z.object({
    identifier: z.string().trim().min(3, "Enter your phone number or email"),
    password: z.string().min(1, "Enter your password"),
  }),
  register: z
    .object({
      full_name: fullName,
      email,
      phone,
      password: newPassword,
      confirm_password: z.string().min(1, "Confirm your password"),
    })
    .refine((v) => v.password === v.confirm_password, {
      path: ["confirm_password"],
      message: "Passwords don't match",
    }),
  verify: z.object({ phone, code }),
  emailCode: z.object({ code }),
  profile: z.object({ full_name: fullName, phone, billing_address: billingAddress }),
  billing: z.object({
    billing_address: billingAddress,
    billing_phone: z
      .string()
      .trim()
      .max(30, "Maximum 30 characters")
      .refine((v) => !v || /^\+?[\d\s-]{6,30}$/.test(v), "Enter a valid phone number"),
    tax_id: z.string().trim().max(40, "Maximum 40 characters"),
  }),
  forgotPassword: z.object({ identifier }),
  resetPassword: z
    .object({
      code,
      new_password: newPassword,
      confirm_password: z.string().min(1, "Repeat the new password"),
    })
    .refine(passwordsMatch.check, passwordsMatch.issue),
  acceptInvite: z
    .object({
      new_password: newPassword,
      confirm_password: z.string().min(1, "Repeat the password"),
    })
    .refine(passwordsMatch.check, passwordsMatch.issue),
  changePassword: z
    .object({
      current_password: z.string().min(1, "Enter your current password"),
      new_password: newPassword,
      confirm_password: z.string().min(1, "Repeat the new password"),
    })
    .refine((v) => v.new_password !== v.current_password, {
      path: ["new_password"],
      message: "Choose a password different from the current one",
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
  logo: { extensions: ["png", "jpg", "jpeg", "webp", "gif", "svg"], maxMB: 5 },
  favicon: { extensions: ["ico", "png", "svg"], maxMB: 1 },
  avatar: { extensions: ["jpg", "jpeg", "png", "webp"], maxMB: 2 },
} as const satisfies Record<string, FileRule>;

export function fileError(file: File, rule: FileRule): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!rule.extensions.includes(ext)) return `Only ${rule.extensions.join(", ").toUpperCase()} files are allowed`;
  if (file.size === 0) return "This file is empty";
  if (file.size > rule.maxMB * 1024 * 1024) return `File must be ${rule.maxMB} MB or smaller`;
  return null;
}
