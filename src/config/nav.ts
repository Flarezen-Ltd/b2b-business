import { Building2, Globe2, LayoutDashboard, UserCog, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/auth/roles";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only usable once the company has passed review. */
  needsActiveCompany?: boolean;
}

export const NAV: Record<Role, NavItem[]> = {
  provider: [
    { href: "/provider/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/provider/company", label: "Company & KYB", icon: Building2 },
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
    { href: "/customer/account", label: "Account", icon: UserCog },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  provider: "Reseller console",
  customer: "Customer portal",
};
