/**
 * The pages shown in the product tour. The screenshots in `public/screens` are real pages of this
 * app, captured with made-up demo data (names, amounts and domains are invented), one set per theme:
 * `<file>-dark.webp` and `<file>-light.webp`, each 1440 px wide.
 */
import { Building2, Globe2, LayoutDashboard, Package, UserCog, Users, Wallet, type LucideIcon } from "lucide-react";

export interface TourSlide {
  /** File name without the theme suffix. */
  file: string;
  /** Height of the screenshot at 1440 px wide. */
  height: number;
  icon: LucideIcon;
  title: string;
  text: string;
  points: readonly string[];
  /** What the address bar of the frame shows. */
  address: string;
}

export type TourGroupId = "console" | "portal";

export const TOUR: Record<TourGroupId, { label: string; hint: string; slides: readonly TourSlide[] }> = {
  console: {
    label: "Reseller console",
    hint: "What you use",
    slides: [
      {
        file: "provider-dashboard",
        height: 1207,
        icon: LayoutDashboard,
        title: "Dashboard",
        text: "Your setup progress, wallet and alerts at a glance.",
        points: [
          "A step-by-step journey shows what is done and what comes next",
          "Your wallet balance, with a shortcut to add funds",
          "A banner tells you when customer deposits wait for approval",
        ],
        address: "Reseller console · Dashboard",
      },
      {
        file: "provider-company",
        height: 900,
        icon: Building2,
        title: "Company & KYB",
        text: "Verify your business to unlock everything else.",
        points: [
          "Create your company and upload your documents",
          "Follow the status of each document, with the reason if one is rejected",
          "Send your company for review and track the decision",
        ],
        address: "Reseller console · Company & KYB",
      },
      {
        file: "provider-wallet",
        height: 2400,
        icon: Wallet,
        title: "Funds & wallet",
        text: "Your balance, your discount and every transaction.",
        points: [
          "A balance chart, with money in and money out",
          "Your B2B discount tier, and how far you are from the next one",
          "Search and filter your full transaction history",
        ],
        address: "Reseller console · Funds & wallet",
      },
      {
        file: "provider-approvals",
        height: 1913,
        icon: Users,
        title: "Customer deposits",
        text: "Approve the payments your customers report.",
        points: [
          "See who paid, how much, and their payment reference",
          "Approve or reject, after a confirmation step",
          "Filter by pending, completed or rejected",
        ],
        address: "Reseller console · Customer deposits",
      },
      {
        file: "provider-packages",
        height: 2207,
        icon: Package,
        title: "Packages",
        text: "Choose what to sell, under your own names and prices.",
        points: [
          "Filter plans by processor, region and billing cycle",
          "See the list price, your cost and your margin side by side",
          "Edit a package, stop selling it or start again at any time",
        ],
        address: "Reseller console · Packages",
      },
      {
        file: "provider-brand",
        height: 1341,
        icon: Globe2,
        title: "Brand & domain",
        text: "Put your own name on the customer portal.",
        points: [
          "Copy the CNAME and TXT records, then verify your DNS",
          "Set your portal name, colour, logo and support email",
          "Check the live preview before you save",
        ],
        address: "Reseller console · Brand & domain",
      },
      {
        file: "provider-account",
        height: 900,
        icon: UserCog,
        title: "Account",
        text: "Your profile and your sign-in.",
        points: ["Update your name, phone number and picture", "Change your password at any time"],
        address: "Reseller console · Account",
      },
    ],
  },
  portal: {
    label: "Customer portal",
    hint: "What your customers see",
    slides: [
      {
        file: "customer-dashboard",
        height: 1086,
        icon: LayoutDashboard,
        title: "Dashboard",
        text: "Their account at a glance, in your brand colour.",
        points: [
          "Their wallet balance, with a shortcut to add funds",
          "A profile completeness ring and quick links",
          "Your support email, always in reach",
        ],
        address: "dash.yourbrand.com · Dashboard",
      },
      {
        file: "customer-packages",
        height: 1074,
        icon: Package,
        title: "Packages",
        text: "Your plans, at your prices.",
        points: [
          "Filter by processor and region",
          "Switch between hourly, monthly and yearly prices",
          "Ask to order with one click, by email to you",
        ],
        address: "dash.yourbrand.com · Packages",
      },
      {
        file: "customer-wallet",
        height: 1783,
        icon: Wallet,
        title: "Wallet",
        text: "They add funds and follow every payment.",
        points: [
          "Deposits are reported with a payment reference, then approved by you",
          "A balance chart and a searchable history",
          "Each deposit shows its status",
        ],
        address: "dash.yourbrand.com · Wallet",
      },
      {
        file: "customer-account",
        height: 900,
        icon: UserCog,
        title: "Account",
        text: "Their profile and security.",
        points: ["Change their name, phone number and picture", "Change their password at any time"],
        address: "dash.yourbrand.com · Account",
      },
    ],
  },
};
