import {
  ArrowLeftRight,
  Building2,
  FileText,
  Globe2,
  History,
  LayoutDashboard,
  Package,
  Server,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/auth/roles";

export interface NavItem {
  href: string;
  /** Sidebar section the item is listed under. */
  group: string;
  label: string;
  icon: LucideIcon;
  /** Only usable once the company has passed review. */
  needsActiveCompany?: boolean;
  /** Shows how many customer deposits are waiting for approval. */
  countsDeposits?: boolean;
  /** Its label in the phone tab bar; only everyday pages have one. */
  short?: string;
  /** Reached from the account menu and search instead of the sidebar list. */
  inMenu?: boolean;
}

export const NAV: Record<Role, NavItem[]> = {
  provider: [
    { href: "/dashboard", group: "", label: "Dashboard", icon: LayoutDashboard, short: "Home" },
    { href: "/services", group: "Shop", label: "Services", icon: Server, needsActiveCompany: true, short: "Services" },
    {
      href: "/customers",
      group: "Shop",
      label: "Customers",
      icon: Users,
      needsActiveCompany: true,
      short: "Customers",
    },
    { href: "/packages", group: "Shop", label: "Packages", icon: Package, needsActiveCompany: true },
    {
      href: "/wallet",
      group: "Money",
      label: "Funds & wallet",
      icon: Wallet,
      needsActiveCompany: true,
      countsDeposits: true,
      short: "Wallet",
    },
    { href: "/sales", group: "Money", label: "Sales & profit", icon: TrendingUp, needsActiveCompany: true },
    { href: "/invoices", group: "Money", label: "Invoices", icon: FileText, needsActiveCompany: true },
    { href: "/brand", group: "Business", label: "Brand & domain", icon: Globe2, needsActiveCompany: true },
    { href: "/company", group: "Business", label: "Company & KYB", icon: Building2 },
    { href: "/activity", group: "Business", label: "Activity log", icon: History, needsActiveCompany: true },
    { href: "/account", group: "Settings", label: "Account", icon: UserCog, inMenu: true },
  ],
  customer: [
    { href: "/dashboard", group: "", label: "Dashboard", icon: LayoutDashboard, short: "Home" },
    { href: "/services", group: "Servers", label: "Services", icon: Server, short: "Services" },
    { href: "/packages", group: "Servers", label: "Packages", icon: Package, short: "Packages" },
    { href: "/wallet", group: "Billing", label: "Wallet", icon: Wallet, short: "Wallet" },
    { href: "/transactions", group: "Billing", label: "Transactions", icon: ArrowLeftRight },
    { href: "/invoices", group: "Billing", label: "Invoices", icon: FileText },
    { href: "/account", group: "Settings", label: "Account", icon: UserCog, inMenu: true },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  provider: "Reseller console",
  customer: "Customer portal",
};
