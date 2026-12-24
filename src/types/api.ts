export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  /** Profile picture URL under /media/avatars/. */
  avatar?: string | null;
  type: "staff" | "reseller" | "customer";
  email_verified_at: string | null;
  /** Set by the SMS code at signup. Signing in needs it. */
  phone_verified_at: string | null;
  billing_address?: string;
  /** Customers only: the default for new orders, set with `set-account-auto-renew`. */
  auto_renew?: boolean;
}

export type Area = "reseller" | "portal" | null;

export type InvoiceAlign = "left" | "center" | "right";
export type InvoiceBackdrop = "top" | "center" | "bottom";

/** How the issuer's invoices are dressed. Every field is optional: unset keeps the standard layout. */
export interface InvoiceDesign {
  /** Full-width banner replacing the coloured header bar. */
  invoice_header?: string | null;
  /** Header image opacity, 5 to 100; empty means 100. */
  invoice_header_opacity?: number | string | null;
  /** Header bar colour (#RRGGBB); empty means the brand colour. */
  invoice_header_color?: string | null;
  /** Footer bar colour (#RRGGBB); empty means the standard one. */
  invoice_footer_color?: string | null;
  /** Page background colour (#RRGGBB); empty means white. */
  invoice_background_color?: string | null;
  /** Header logo; empty means the portal logo. */
  invoice_logo?: string | null;
  invoice_logo_position?: InvoiceAlign | null;
  /** Dragged position, 0 to 100 (% of the header). Both set: overrides the named position. */
  invoice_logo_x?: number | string | null;
  invoice_logo_y?: number | string | null;
  /** A second logo or badge in the header. */
  invoice_extra_logo?: string | null;
  invoice_extra_logo_position?: InvoiceAlign | null;
  invoice_extra_logo_x?: number | string | null;
  invoice_extra_logo_y?: number | string | null;
  /** Page background image, drawn faintly behind the content. */
  invoice_background?: string | null;
  invoice_background_position?: InvoiceBackdrop | null;
  /** Dragged position, 0 to 100 (% of the page). Both set: overrides the named position. */
  invoice_background_x?: number | string | null;
  invoice_background_y?: number | string | null;
  /** Width as % of the page, 20 to 100. */
  invoice_background_size?: number | string | null;
  /** 5 to 100. */
  invoice_background_opacity?: number | string | null;
}

export interface Branding extends InvoiceDesign {
  portal_name?: string | null;
  support_email?: string | null;
  brand_color?: string | null;
  /** For light backgrounds. */
  logo?: string | null;
  /** For dark backgrounds; null means use `logo`. */
  logo_dark?: string | null;
  favicon?: string | null;
}

export interface SiteContext {
  area: Area;
  local: boolean;
  name: string;
  logo: string | null;
  logoDark: string | null;
  favicon: string | null;
  color: string | null;
  supportEmail: string | null;
}

export type CompanyStatus = "pending" | "active" | "suspended";

/** Onboarding step: upload documents, wait for review, then the final status. */
export type CompanyStage = "documents" | "review" | "active" | "suspended";

export interface Company {
  id: number;
  name: string;
  status: CompanyStatus;
  stage: CompanyStage;
  logo: string | null;
  submitted_at: string | null;
  billing_address: string;
  billing_phone: string;
  tax_id: string;
}

export type BillingDetails = Pick<Company, "billing_address" | "billing_phone" | "tax_id">;

export type DocumentCategory = "personal" | "business";

export interface DocumentType {
  value: string;
  label: string;
  category: DocumentCategory;
}

export interface CompanyDocument {
  id: number;
  type: "passport" | "nid" | "personal_other" | "trade_license" | "other";
  category: DocumentCategory;
  original_name: string;
  status: "pending" | "approved" | "rejected";
  /** Security check; only `clean` files are reviewed and downloadable. */
  scan_status: "pending_scan" | "scanning" | "clean" | "quarantined" | "rejected" | "scan_failed";
  scan_note: string;
  note: string;
  created_at: string;
}

export interface DnsRecord {
  type: "CNAME" | "TXT";
  name: string;
  value: string;
}

export interface Domain {
  hostname: string;
  status: "pending" | "verified";
  records: DnsRecord[];
  last_checked_at: string | null;
}

export interface DomainCheck extends Domain {
  cname_ok: boolean;
  txt_ok: boolean;
}

export interface Brand {
  domain: Domain | null;
  branding: Branding;
  /** The free portal address: `{slug}.portals.…`. */
  slug?: string | null;
  slug_host?: string | null;
}

export type DepositStatus = "pending" | "completed" | "failed" | "cancelled";

/** Money is sent as decimal strings; see `lib/utils/money`. */
export interface WalletBalance {
  balance: string;
  currency: string;
}

export interface Deposit {
  id: number;
  amount: string;
  currency: string;
  gateway: string;
  tran_id: string;
  gateway_ref: string;
  status: DepositStatus;
  completed_at: string | null;
  /** The receipt, once the deposit is approved. */
  invoice_id: number | null;
  created_at: string;
}

export interface CustomerDeposit extends Deposit {
  customer: { id: number; full_name: string; email: string };
}

export interface Invoice {
  id: number;
  number: string;
  kind: "customer_charge" | "reseller_charge" | "deposit_receipt";
  /** `void` when the order was refused and refunded. */
  status: "issued" | "void";
  description: string;
  bill_to: InvoiceParty;
  total: string;
  currency: string;
  issued_at: string;
  vm_id: number | null;
  void_reason: string | null;
  /** The server as it was when the invoice was issued; null on receipts. */
  server: { id: number; name: string; specs: { label: string; value: string }[] } | null;
  deposit_id: number | null;
}

export interface InvoiceParty {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tax_id?: string;
}

export interface InvoiceDetail extends Invoice {
  issuer: InvoiceParty;
  /** How the document is dressed: the issuer's name, logo and colour. */
  branding: { name: string; logo: string | null; brand_color: string } & InvoiceDesign;
  /** Between the platform and a reseller, not a customer's own purchase. */
  is_b2b: boolean;
  payment: { method: string; reference: string; transaction_id: string };
  lines: { description: string; detail?: string; start?: string; end?: string; amount: string }[];
  /** VAT is included in `total`, never added on top. */
  vat?: { type: "inclusive" | "none"; percent: string; subtotal: string; amount: string };
}

export interface WalletTransaction {
  id: number;
  /** Signed: negative for money leaving the wallet. */
  amount: string;
  balance_after: string;
  description: string;
  tran_id: string | null;
  /** The deposit receipt, on deposit rows. */
  invoice_id: number | null;
  created_at: string;
}

export type LedgerType = "deposit" | "order" | "renewal" | "refund" | "other";

/** One payment in or out of a wallet, deposits that are still pending or rejected included. */
export interface LedgerEntry {
  id: string;
  type: LedgerType;
  status: DepositStatus;
  description: string;
  /** The deposit's reference. */
  reference: string | null;
  /** Signed: negative for money out. */
  amount: string;
  /** Null when no money moved. */
  balance_after: string | null;
  /** The receipt of an approved deposit. */
  invoice_id: number | null;
  created_at: string;
}

export interface Ledger {
  opening_balance: string;
  total_in: string;
  /** A positive number. */
  total_out: string;
  closing_balance: string;
  /** Deposits in the period waiting for approval. Not part of the other totals. */
  pending_total: string;
  count: number;
  page: number;
  pages: number;
  entries: LedgerEntry[];
}

export interface DepositInput {
  amount: string;
  gateway_ref: string;
  /** Unique per payment, so that sending the same one twice can't create two deposits. */
  tran_id: string;
}

export type Processor = "intel" | "amd";
export type Region = "bd" | "sg";

/** A price per billing cycle. Null means the cycle is not offered. */
export interface CyclePrices {
  price_monthly: string | null;
  price_yearly: string | null;
}

/** What a customer sees: the reseller's name and prices. */
export interface CustomerPackage extends CyclePrices {
  id: number;
  name: string;
  processor: Processor;
  region: Region;
  vcpu: number;
  memory_gb: number;
  storage_gb: number;
  bandwidth_gb: number;
  ipv4: number;
  ipv6: string;
  /** On pre-order: it is listed, but cannot be deployed yet. */
  pre_order: boolean;
}

/** What a reseller sees: list prices, their own cost and, once enabled, their settings. */
export interface CatalogPackage extends CustomerPackage {
  is_popular: boolean;
  discount: string;
  cost: { monthly: string | null; yearly: string | null };
  mine:
    | (CyclePrices & {
        name: string;
        is_enabled: boolean;
        /** Your price minus your cost per cycle; negative sells at a loss. */
        margin?: { monthly: string | null; yearly: string | null };
      })
    | null;
}

export interface OsImage {
  value: number;
  label: string;
  family: string;
  icon: string;
}

/** `unpaid`: ordered but not charged yet (the wallet did not cover it). */
export type ServerStatus = "unpaid" | "pending" | "provisioning" | "active" | "suspended" | "failed" | "cancelled";

export interface VirtualMachine {
  id: number;
  name: string;
  hostname: string;
  os_image: number | null;
  os_label: string | null;
  os_icon: string | null;
  cycle: "monthly" | "yearly";
  /** Renews by itself at its due date; off, it is suspended then without a charge. */
  auto_renew: boolean;
  /** Charged every cycle. */
  price: string;
  status: ServerStatus;
  ip_address: string | null;
  processor: Processor;
  region: Region;
  vcpu: number;
  memory_gb: number;
  storage_gb: number;
  bandwidth_gb: number;
  next_due_at: string;
  provisioned_at: string | null;
  created_at: string;
}

export interface DeployInput {
  package_id: number;
  cycle: "monthly" | "yearly";
  hostname: string;
  os_image: number;
  auto_renew: boolean;
}

/** An owner ordering for a customer. Without `auto_renew` the customer's account setting applies. */
export interface DeployForCustomerInput extends Omit<DeployInput, "auto_renew"> {
  auto_renew?: boolean;
}

/** The login of a server. Fetched live each time and never kept anywhere but memory. */
export interface VmCredentials {
  username: string;
  password: string;
}

/** Read live from the hypervisor, so it can be slow or fail. */
export interface VmStatus {
  is_running: boolean;
  /** True while another action is in progress. */
  is_busy: boolean;
  os_name: string | null;
  os_kernel: string | null;
  additional_ipv4: string[];
  nat_ip: string | null;
}

/** A server as its reseller sees it: with what they paid for it and who owns it. */
export interface CustomerVm extends VirtualMachine {
  /** What the reseller pays MetroVPS for the current cycle. */
  cost: string;
  /** The reseller suspended it. It never renews and cannot be brought back. */
  suspended_by_owner: boolean;
  /** The owner ordered it for themselves; `customer` is then the owner's own account. */
  is_own: boolean;
  customer: { id: number; full_name: string; email: string };
}

/** Renewals the owner's wallet has to cover. `next_due_at` is the renewal's date and `cost` what it costs. */
export interface UpcomingRenewals {
  balance: string;
  required: string;
  /** `0.00` when the wallet covers them. */
  shortfall: string;
  renewals: CustomerVm[];
}

/** A customer of the reseller's portal, as the reseller sees them. */
export type CustomerStatus = "active" | "suspended" | "closed";

export interface CompanyCustomer extends User {
  is_active: boolean;
  status: CustomerStatus;
  /** Invited by the reseller and has not chosen a password yet. */
  invite_pending: boolean;
  balance: string;
  vm_count: number;
  created_at: string;
}

export interface CompanyCustomerDetail extends CompanyCustomer {
  vms: CustomerVm[];
  deposits: Deposit[];
  transactions: WalletTransaction[];
}

export interface SalesTotals {
  sales: number;
  revenue: string;
  total_cost: string;
  profit: string;
}

export interface SalesPlan {
  plan_id: number;
  plan: string;
  orders: number;
  renewals: number;
  revenue: string;
  total_cost: string;
  profit: string;
}

export interface SalesOrder {
  vm_id: number;
  hostname: string;
  plan: string;
  status: ServerStatus;
  customer_name: string;
  customer_email: string;
  payments: number;
  last_charged_at: string;
  revenue: string;
  total_cost: string;
  profit: string;
}

export interface SalesReport {
  totals: SalesTotals;
  plans: SalesPlan[];
  orders: SalesOrder[];
}

export type PowerAction = "boot" | "shutdown" | "restart";

export interface ResellerPackage extends CyclePrices {
  package_id: number;
  name: string;
  is_enabled: boolean;
}

export interface DiscountTier {
  min_deposit: string;
  intel_discount: string;
  amd_discount: string;
}

export interface Discount {
  cumulative_deposit: string;
  intel_discount: string;
  amd_discount: string;
  current_tier: DiscountTier | null;
  next_tier: DiscountTier | null;
  amount_to_next: string | null;
  tiers: DiscountTier[];
}

type LogKind =
  | "email_verify"
  | "phone_verify"
  | "password_reset"
  | "invite"
  | "invoice"
  | "receipt"
  | "welcome"
  | "vps_launched"
  | "deposit"
  | "server"
  | "low_balance"
  | "other";

export type DeliveryStatus = "pending" | "sent" | "failed";

interface MessageLog {
  id: number;
  kind: LogKind;
  status: DeliveryStatus;
  customer_id: number | null;
  customer_name: string | null;
  created_at: string;
}

export interface EmailLog extends MessageLog {
  to_email: string;
  subject: string;
}

export interface EmailLogDetail extends EmailLog {
  from_name: string;
  /** Rendered only inside a sandboxed iframe. */
  html: string;
  text: string;
}

export interface SmsLog extends MessageLog {
  to_phone: string;
  text: string;
}

type AuditEvent =
  | "customer_registered"
  | "customer_invited"
  | "invite_accepted"
  | "phone_verified"
  | "email_verified"
  | "profile_updated"
  | "password_changed"
  | "password_reset"
  | "vps_ordered"
  | "vps_provisioned"
  | "vps_failed"
  | "vps_suspended"
  | "vps_unsuspended"
  | "vps_cancelled"
  | "vps_renewed"
  | "vps_rebuilt"
  | "vps_power"
  | "vps_password_reset"
  | "invoice_issued"
  | "invoice_voided"
  | "deposit_requested"
  | "payment_confirmed"
  | "deposit_rejected"
  | "refunded";

export interface AuditLog {
  id: number;
  event: AuditEvent;
  message: string;
  customer_id: number | null;
  customer_name: string | null;
  vm_id: number | null;
  hostname: string | null;
  /** Who did it: a person, `System` for scheduled jobs or `MetroVPS staff`. */
  actor: string;
  created_at: string;
}
