import { AUTH_BASE, type Role } from "@/lib/auth/roles";
import type {
  Brand,
  CatalogPackage,
  Company,
  CompanyDocument,
  CustomerDeposit,
  CustomerVm,
  CustomerPackage,
  CyclePrices,
  Deposit,
  DeployInput,
  DepositInput,
  Discount,
  DocumentType,
  Domain,
  DomainCheck,
  OsImage,
  ResellerPackage,
  SalesReport,
  PowerAction,
  User,
  VirtualMachine,
  VmCredentials,
  VmStatus,
  WalletBalance,
  WalletTransaction,
} from "@/types/api";
import { request } from "./client";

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
};

export const brandApi = {
  get: () => request<Brand>("provider/get-brand"),
  setDomain: (hostname: string) => post<Domain>("provider/set-domain", { hostname }),
  verifyDomain: () => post<DomainCheck>("provider/verify-domain"),
  updateBranding: (form: FormData) => post("provider/update-branding", form),
  /** Changes the free portal address. The old one stops working at once. */
  setSlug: (slug: string) => post("provider/set-slug", { slug }),
};

/** Resellers' own wallet lives under `provider/`, their customers' under `reseller/`. */
const WALLET_BASE: Record<Role, string> = { provider: "provider", customer: "reseller" };

/** The only currency and gateway the API takes; sent with every deposit. */
const DEPOSIT_DEFAULTS = { currency: "BDT", gateway: "sslcommerz" } as const;

export const walletApi = {
  balance: (role: Role) => request<WalletBalance>(`${WALLET_BASE[role]}/get-balance`),
  deposits: (role: Role) => request<Deposit[]>(`${WALLET_BASE[role]}/list-deposits`),
  transactions: (role: Role) => request<WalletTransaction[]>(`${WALLET_BASE[role]}/list-transactions`),
  deposit: (role: Role, body: DepositInput) =>
    post<Deposit>(`${WALLET_BASE[role]}/deposit-funds`, { ...body, ...DEPOSIT_DEFAULTS }),
  customerDeposits: () => request<CustomerDeposit[]>("provider/list-customer-deposits"),
  decide: (id: number, decision: "approve" | "reject") =>
    post<CustomerDeposit>(`provider/${decision}-customer-deposit/${id}`),
};

export const serverApi = {
  list: () => request<VirtualMachine[]>("reseller/list-vms"),
  get: (id: number) => request<VirtualMachine>(`reseller/get-vm/${id}`),
  osImages: () => request<OsImage[]>("reseller/list-os-images"),
  deploy: (body: DeployInput) => post<VirtualMachine>("reseller/deploy-vm", body),
  credentials: (id: number) => request<VmCredentials>(`reseller/get-vm-password/${id}`),
  resetPassword: (id: number) => post<VmCredentials>(`reseller/reset-vm-password/${id}`),
  power: (id: number, action: PowerAction) => post<null>(`reseller/power-vm/${id}`, { action }),
  rebuild: (id: number, body: { os_image: number; hostname?: string }) =>
    post<VirtualMachine>(`reseller/rebuild-vm/${id}`, body),
  status: (id: number) => request<VmStatus>(`reseller/get-vm-status/${id}`),
  cancel: (id: number) => post<VirtualMachine>(`reseller/cancel-vm/${id}`),
};

export const salesApi = {
  customerServers: () => request<CustomerVm[]>("provider/list-customer-vms"),
  report: (range: { start?: string; end?: string } = {}) => {
    const params = new URLSearchParams();
    if (range.start) params.set("start", range.start);
    if (range.end) params.set("end", range.end);
    const query = params.toString();
    return request<SalesReport>(`provider/get-sales-report${query ? `?${query}` : ""}`);
  },
};

export const packageApi = {
  catalog: () => request<CatalogPackage[]>("provider/list-packages"),
  offered: () => request<CustomerPackage[]>("reseller/list-packages"),
  discount: () => request<Discount>("provider/get-discount"),
  enable: (body: { package_id: number; name: string } & Partial<CyclePrices>) =>
    post<ResellerPackage>("provider/enable-package", body),
  update: (id: number, body: { name?: string } & Partial<CyclePrices>) =>
    post<ResellerPackage>(`provider/update-package/${id}`, body),
  disable: (id: number) => post<ResellerPackage>(`provider/disable-package/${id}`),
};
