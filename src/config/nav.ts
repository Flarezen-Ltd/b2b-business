import {
  Building2,
  Globe2,
  LayoutDashboard,
  Package,
  Server,
  TrendingUp,
  UserCog,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/auth/roles";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only usable once the company has passed review. */
  needsActiveCompany?: boolean;
  /** Shows how many customer deposits are waiting for approval. */
  countsDeposits?: boolean;
}

export const NAV: Record<Role, NavItem[]> = {
  provider: [
    { href: "/provider/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/provider/company", label: "Company & KYB", icon: Building2 },
    {
      href: "/provider/wallet",
      label: "Funds & wallet",
      icon: Wallet,
      needsActiveCompany: true,
      countsDeposits: true,
    },
    { href: "/provider/packages", label: "Packages", icon: Package, needsActiveCompany: true },
    { href: "/provider/servers", label: "Customer servers", icon: Server, needsActiveCompany: true },
    { href: "/provider/sales", label: "Sales & profit", icon: TrendingUp, needsActiveCompany: true },
    {
      href: "/provider/brand",
      label: "Brand & domain",
      icon: Globe2,
      needsActiveCompany: true,
    },
    { href: "/provider/account", label: "Account", icon: UserCog },
  ],
  customer: [
    { href: "/customer/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/customer/packages", label: "Packages", icon: Package },
    { href: "/customer/servers", label: "Servers", icon: Server },
    { href: "/customer/wallet", label: "Wallet", icon: Wallet },
    { href: "/customer/account", label: "Account", icon: UserCog },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  provider: "Reseller console",
  customer: "Customer portal",
};
