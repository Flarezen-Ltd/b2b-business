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
    { href: "/dashboard", group: "Overview", label: "Dashboard", icon: LayoutDashboard },
    { href: "/company", group: "Business", label: "Company & KYB", icon: Building2 },
    { href: "/brand", group: "Business", label: "Brand & domain", icon: Globe2, needsActiveCompany: true },
    { href: "/packages", group: "Sell", label: "Packages", icon: Package, needsActiveCompany: true },
    { href: "/servers", group: "Sell", label: "Orders", icon: ShoppingCart, needsActiveCompany: true },
    { href: "/sales", group: "Sell", label: "Sales & profit", icon: TrendingUp, needsActiveCompany: true },
    {
      href: "/wallet",
      group: "Billing",
      label: "Funds & wallet",
      icon: Wallet,
      needsActiveCompany: true,
      countsDeposits: true,
    },
    { href: "/account", group: "Settings", label: "Account", icon: UserCog },
  ],
  customer: [
    { href: "/dashboard", group: "Overview", label: "Dashboard", icon: LayoutDashboard },
    { href: "/packages", group: "Services", label: "Packages", icon: Package },
    { href: "/servers", group: "Services", label: "Servers", icon: Server },
    { href: "/wallet", group: "Billing", label: "Wallet", icon: Wallet },
    { href: "/account", group: "Settings", label: "Account", icon: UserCog },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  provider: "Reseller console",
  customer: "Customer portal",
};
