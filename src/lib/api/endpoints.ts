import { AUTH_BASE, type Role } from "@/lib/auth/roles";
import type {
  AuditLog,
  Brand,
  CatalogPackage,
  Company,
  CompanyCustomer,
  CompanyCustomerDetail,
  CompanyDocument,
  CustomerDeposit,
  CustomerVm,
  CustomerPackage,
  CyclePrices,
  Deposit,
  DeployForCustomerInput,
  DeployInput,
  DepositInput,
  DepositStatus,
  ServerStatus,
  Discount,
  DocumentType,
  Domain,
  Invoice,
  InvoiceDetail,
  Ledger,
  LedgerType,
  UpcomingRenewals,
  BillingDetails,
  DomainCheck,
  EmailLog,
  EmailLogDetail,
  OsImage,
  Processor,
  Region,
  ResellerPackage,
  SalesReport,
  SmsLog,
  PowerAction,
  User,
  VirtualMachine,
  VmCredentials,
  VmStatus,
  WalletBalance,
  WalletTransaction,
} from "@/types/api";
import { saveBlob } from "@/lib/utils/files";
import { request, requestFile } from "./client";

const post = <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body });

const authPost = <T = null>(role: Role, action: string, body?: unknown) =>
  post<T>(`${AUTH_BASE[role]}/${action}`, body);

export interface RegisterInput {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
}

export const authApi = {
  register: (role: Role, body: RegisterInput) => authPost(role, "register", body),
  /** The code goes to the phone by SMS. Verifying it also signs the user in. */
  verifyOtp: (role: Role, body: { phone: string; code: string }) => authPost(role, "verify-otp", body),
  resendOtp: (role: Role, phone: string) => authPost(role, "resend-otp", { phone }),
  /** Emails a code to the profile email (one per 60 seconds). */
  sendEmailOtp: (role: Role) => authPost(role, "send-email-otp"),
  verifyEmail: (role: Role, code: string) => authPost<User>(role, "verify-email", { code }),
  login: (role: Role, body: { identifier: string; password: string }) => authPost(role, "login", body),
  logout: (role: Role) => authPost(role, "logout"),
  me: (role: Role) => request<User>(`${AUTH_BASE[role]}/get-profile`),
  updateProfile: (role: Role, form: FormData) => authPost<User>(role, "update-profile", form),
  changePassword: (role: Role, body: { current_password: string; new_password: string }) =>
    authPost(role, "change-password", body),
  /** `identifier` is a phone (code by SMS) or a verified email (code by email). */
  forgotPassword: (role: Role, identifier: string) => authPost(role, "forgot-password", { identifier }),
  resetPassword: (role: Role, body: { identifier: string; code: string; new_password: string }) =>
    authPost(role, "reset-password", body),
  /** Customer only: every current service of the account, and the default for new orders. */
  setAccountAutoRenew: (auto_renew: boolean) =>
    post<{ auto_renew: boolean }>("reseller/set-account-auto-renew", { auto_renew }),
  /** Sets the password of an invited customer from the link's `uid` and `token`. Works once. */
  acceptInvite: (body: { uid: string; token: string; new_password: string }) =>
    authPost("customer", "accept-invite", body),
};

export const companyApi = {
  get: () => request<Company | null>("provider/get-company"),
  create: (name: string) => post<Company>("provider/create-company", { name }),
  documentTypes: () => request<DocumentType[]>("provider/document-types"),
  documents: () => request<CompanyDocument[]>("provider/document-status"),
  upload: ({ type, file }: { type: string; file: File }) => {
    const form = new FormData();
    form.set("type", type);
    form.set("file", file);
    return post<CompanyDocument>("provider/upload-document", form);
  },
  deleteDocument: (id: number) => request(`provider/delete-document/${id}`, { method: "DELETE" }),
  submit: () => post("provider/submit-for-review"),
  downloadDocument: async (id: number, name: string) => {
    const { blob, filename } = await requestFile(`provider/download-document/${id}`);
    saveBlob(blob, filename ?? name);
  },
  updateBilling: (details: Partial<BillingDetails>) => post<BillingDetails>("provider/update-billing-details", details),
};

export const brandApi = {
  get: () => request<Brand>("provider/get-brand"),
  setDomain: (hostname: string) => post<Domain>("provider/set-domain", { hostname }),
  verifyDomain: () => post<DomainCheck>("provider/verify-domain"),
  updateBranding: (form: FormData) => post("provider/update-branding", form),
  /** Changes the free portal address. The old one stops working at once. */
  setSlug: (slug: string) => post("provider/set-slug", { slug }),
};

/** Resellers call `provider/`, their customers `reseller/`. */
const ROLE_BASE: Record<Role, string> = { provider: "provider", customer: "reseller" };

/** The only currency and gateway the API takes; sent with every deposit. */
const DEPOSIT_DEFAULTS = { currency: "BDT", gateway: "sslcommerz" } as const;

export const walletApi = {
  balance: (role: Role) => request<WalletBalance>(`${ROLE_BASE[role]}/get-balance`),
  deposits: (role: Role) => request<Deposit[]>(`${ROLE_BASE[role]}/list-deposits`),
  transactions: (role: Role) => request<WalletTransaction[]>(`${ROLE_BASE[role]}/list-transactions`),
  deposit: (role: Role, body: DepositInput) =>
    post<Deposit>(`${ROLE_BASE[role]}/deposit-funds`, { ...body, ...DEPOSIT_DEFAULTS }),
  customerDeposits: () => request<CustomerDeposit[]>("provider/list-customer-deposits"),
  invoice: (role: Role, id: number) => request<InvoiceDetail>(`${ROLE_BASE[role]}/get-invoice/${id}`),
  invoices: (role: Role, filter: InvoiceFilter = {}) =>
    request<Invoice[]>(`${ROLE_BASE[role]}/list-invoices${query(filter)}`),
  customerInvoices: (filter: InvoiceFilter = {}) =>
    request<Invoice[]>(`provider/list-customer-invoices${query(filter)}`),
  /** The owner's own wallet, or one customer's with `customer`. 50 entries a page. */
  ledger: (filter: LedgerFilter = {}) => request<Ledger>(`provider/get-ledger${query(filter)}`),
  decide: (id: number, decision: "approve" | "reject") =>
    post<CustomerDeposit>(`provider/${decision}-customer-deposit/${id}`),
};

/** One server's actions: a customer's own under `reseller/`, an owner's customers' under `provider/`. */
export const serverApi = {
  list: () => request<VirtualMachine[]>("reseller/list-vms"),
  get: (role: Role, id: number) => request<VirtualMachine | CustomerVm>(`${ROLE_BASE[role]}/get-vm/${id}`),
  /** A customer picks one to deploy or rebuild; an owner picks one to rebuild a customer's server. */
  osImages: (role: Role) => request<OsImage[]>(`${ROLE_BASE[role]}/list-os-images`),
  /** Unpaid orders are charged from the wallet and started; a short balance leaves it unpaid. */
  deploy: (body: DeployInput) => post<VirtualMachine>("reseller/deploy-vm", body),
  /** Customer only: pays an `unpaid` order from the wallet and starts it. */
  pay: (id: number) => post<VirtualMachine>(`reseller/pay-vm/${id}`),
  /** Owner only: orders for a customer. `data.status` is `unpaid` when the customer's wallet is short. */
  deployForCustomer: (customerId: number, body: DeployForCustomerInput) =>
    post<CustomerVm>(`provider/deploy-customer-vm/${customerId}`, body),
  /** Owner only: orders for themselves at cost, paid from the B2B wallet. Refused when it is too low. */
  deployOwn: (body: DeployForCustomerInput) => post<CustomerVm>("provider/deploy-vm", body),
  credentials: (role: Role, id: number) => request<VmCredentials>(`${ROLE_BASE[role]}/get-vm-password/${id}`),
  resetPassword: (role: Role, id: number) => post<VmCredentials>(`${ROLE_BASE[role]}/reset-vm-password/${id}`),
  power: (role: Role, id: number, action: PowerAction) => post<null>(`${ROLE_BASE[role]}/power-vm/${id}`, { action }),
  rebuild: (role: Role, id: number, body: { os_image: number; hostname?: string }) =>
    post<VirtualMachine>(`${ROLE_BASE[role]}/rebuild-vm/${id}`, body),
  status: (role: Role, id: number) => request<VmStatus>(`${ROLE_BASE[role]}/get-vm-status/${id}`),
  cancel: (role: Role, id: number) => post<VirtualMachine>(`${ROLE_BASE[role]}/cancel-vm/${id}`),
  /** Turning it on for an expired service charges and renews it within the hour. */
  setAutoRenew: (role: Role, id: number, auto_renew: boolean) =>
    post<VirtualMachine | CustomerVm>(`${ROLE_BASE[role]}/set-auto-renew/${id}`, { auto_renew }),
  /** Owner only. There is no way back: the server is never renewed again. */
  suspend: (id: number) => post<CustomerVm>(`provider/suspend-vm/${id}`),
};

export const customerApi = {
  list: () => request<CompanyCustomer[]>("provider/list-customers"),
  get: (id: number) => request<CompanyCustomerDetail>(`provider/get-customer/${id}`),
  /** Creates the account without a password and sends the customer an invitation by SMS and email. */
  create: (body: { full_name: string; email: string; phone: string; billing_address?: string }) =>
    post<CompanyCustomer>("provider/create-customer", body),
  /** A new link for a customer who has not chosen a password yet. */
  resendInvite: (id: number) => post<null>(`provider/resend-invite/${id}`),
  /** Only while the invitation is pending; the email and phone can be used again. */
  deleteInvite: (id: number) => post<null>(`provider/delete-invite/${id}`),
  /** Blocks login and turns the customer's services off. */
  suspend: (id: number) => post<null>(`provider/suspend-customer/${id}`),
  /** Refused with a balance or a pending deposit; cancelled services do not come back. */
  close: (id: number) => post<null>(`provider/close-customer/${id}`),
  reactivate: (id: number) => post<null>(`provider/reactivate-customer/${id}`),
  /** Every current service of the customer, and the default for their new orders. */
  setAutoRenew: (id: number, auto_renew: boolean) =>
    post<{ auto_renew: boolean }>(`provider/set-customer-auto-renew/${id}`, { auto_renew }),
};

export const salesApi = {
  customerServers: (filter: CustomerVmFilter = {}) =>
    request<CustomerVm[]>(`provider/list-customer-vms${query(filter)}`),
  /** Due in the next `days` days (up to 30), or between `start` and `end`. */
  upcomingRenewals: (filter: RenewalFilter = {}) =>
    request<UpcomingRenewals>(`provider/list-upcoming-renewals${query(filter)}`),
  report: (range: { start?: string; end?: string } = {}) => {
    const params = new URLSearchParams();
    if (range.start) params.set("start", range.start);
    if (range.end) params.set("end", range.end);
    const query = params.toString();
    return request<SalesReport>(`provider/get-sales-report${query ? `?${query}` : ""}`);
  },
};

export const packageApi = {
  catalog: (filter: PackageFilter = {}) => request<CatalogPackage[]>(`provider/list-packages${query(filter)}`),
  offered: (filter: PackageFilter = {}) => request<CustomerPackage[]>(`reseller/list-packages${query(filter)}`),
  discount: () => request<Discount>("provider/get-discount"),
  enable: (body: { package_id: number; name: string } & Partial<CyclePrices>) =>
    post<ResellerPackage>("provider/enable-package", body),
  update: (id: number, body: { name?: string } & Partial<CyclePrices>) =>
    post<ResellerPackage>(`provider/update-package/${id}`, body),
  disable: (id: number) => post<ResellerPackage>(`provider/disable-package/${id}`),
};

export interface PackageFilter {
  processor?: Processor;
  region?: Region;
}

export interface LogFilter {
  customer?: number;
  kind?: string;
  status?: string;
  event?: string;
  vm?: number;
  q?: string;
  start?: string;
  end?: string;
}

export const logApi = {
  emails: (filter: LogFilter = {}) => request<EmailLog[]>(`provider/list-email-logs${query(filter)}`),
  email: (id: number) => request<EmailLogDetail>(`provider/get-email-log/${id}`),
  sms: (filter: LogFilter = {}) => request<SmsLog[]>(`provider/list-sms-logs${query(filter)}`),
  audit: (filter: LogFilter = {}) => request<AuditLog[]>(`provider/list-audit-logs${query(filter)}`),
};

interface InvoiceFilterRange {
  start?: string;
  end?: string;
}

export interface InvoiceFilter {
  vm?: number;
  customer?: number;
  start?: string;
  end?: string;
}

export interface LedgerFilter extends InvoiceFilterRange {
  customer?: number;
  type?: LedgerType;
  status?: DepositStatus;
  q?: string;
  page?: number;
}

interface CustomerVmFilter {
  q?: string;
  customer?: number;
  status?: Exclude<ServerStatus, "failed">;
  cycle?: "monthly" | "yearly";
  region?: Region;
  auto_renew?: "true" | "false";
  /** `true` for the owner's own services only, `false` for the customers' only. */
  own?: "true" | "false";
  start?: string;
  end?: string;
}

interface RenewalFilter extends InvoiceFilterRange {
  days?: number;
}

const query = (filter: object) => {
  const params = new URLSearchParams(
    Object.entries(filter).flatMap(([k, v]) => (v ? [[k, String(v)]] : [])),
  ).toString();
  return params ? `?${params}` : "";
};
