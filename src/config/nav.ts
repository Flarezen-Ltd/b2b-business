import {
  ArrowLeftRight,
  Building2,
  FileText,
  Globe2,
  History,
  LayoutDashboard,
  Package,
  Server,
  ServerCog,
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
}

export const NAV: Record<Role, NavItem[]> = {
  provider: [
    { href: "/dashboard", group: "Overview", label: "Dashboard", icon: LayoutDashboard },
    { href: "/company", group: "Business", label: "Company & KYB", icon: Building2 },
    { href: "/brand", group: "Business", label: "Brand & domain", icon: Globe2, needsActiveCompany: true },
    { href: "/packages", group: "Sell", label: "Packages", icon: Package, needsActiveCompany: true },
    { href: "/customers", group: "Sell", label: "Customers", icon: Users, needsActiveCompany: true },
    { href: "/services", group: "Sell", label: "Services", icon: Server, needsActiveCompany: true },
    { href: "/sales", group: "Sell", label: "Sales & profit", icon: TrendingUp, needsActiveCompany: true },
    { href: "/my-services", group: "My services", label: "My services", icon: ServerCog, needsActiveCompany: true },
    {
      href: "/wallet",
      group: "Billing",
      label: "Funds & wallet",
      icon: Wallet,
      needsActiveCompany: true,
      countsDeposits: true,
    },
    { href: "/invoices", group: "Billing", label: "Invoices", icon: FileText, needsActiveCompany: true },
    { href: "/activity", group: "Business", label: "Activity log", icon: History, needsActiveCompany: true },
    { href: "/account", group: "Settings", label: "Account", icon: UserCog },
  ],
  customer: [
    { href: "/dashboard", group: "Overview", label: "Dashboard", icon: LayoutDashboard },
    { href: "/packages", group: "Services", label: "Packages", icon: Package },
    { href: "/services", group: "Services", label: "Services", icon: Server },
    { href: "/wallet", group: "Billing", label: "Wallet", icon: Wallet },
    { href: "/transactions", group: "Billing", label: "Transactions", icon: ArrowLeftRight },
    { href: "/invoices", group: "Billing", label: "Invoices", icon: FileText },
    { href: "/account", group: "Settings", label: "Account", icon: UserCog },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  provider: "Reseller console",
  customer: "Customer portal",
};
