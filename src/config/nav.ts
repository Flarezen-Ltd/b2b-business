import {
  Building2,
  Globe2,
  LayoutDashboard,
  Package,
  Server,
  ShoppingCart,
  TrendingUp,
  UserCog,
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
    { href: "/provider/dashboard", group: "Overview", label: "Dashboard", icon: LayoutDashboard },
    { href: "/provider/company", group: "Business", label: "Company & KYB", icon: Building2 },
    { href: "/provider/brand", group: "Business", label: "Brand & domain", icon: Globe2, needsActiveCompany: true },
    { href: "/provider/packages", group: "Sell", label: "Packages", icon: Package, needsActiveCompany: true },
    { href: "/provider/servers", group: "Sell", label: "Orders", icon: ShoppingCart, needsActiveCompany: true },
    { href: "/provider/sales", group: "Sell", label: "Sales & profit", icon: TrendingUp, needsActiveCompany: true },
    {
      href: "/provider/wallet",
      group: "Billing",
      label: "Funds & wallet",
      icon: Wallet,
      needsActiveCompany: true,
      countsDeposits: true,
    },
    { href: "/provider/account", group: "Settings", label: "Account", icon: UserCog },
  ],
  customer: [
    { href: "/customer/dashboard", group: "Overview", label: "Dashboard", icon: LayoutDashboard },
    { href: "/customer/packages", group: "Services", label: "Packages", icon: Package },
    { href: "/customer/servers", group: "Services", label: "Servers", icon: Server },
    { href: "/customer/wallet", group: "Billing", label: "Wallet", icon: Wallet },
    { href: "/customer/account", group: "Settings", label: "Account", icon: UserCog },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  provider: "Reseller console",
  customer: "Customer portal",
};
