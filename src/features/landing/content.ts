/**
 * Everything the landing page says. It only promises what the app does today, so update it together
 * with the features it describes. The `PORTAL` copy is shown on resellers' own domains, so it must
 * never mention the platform, reselling or discounts.
 */
import {
  AtSign,
  BadgePercent,
  Building2,
  CheckCircle2,
  FileCheck2,
  Fingerprint,
  Globe2,
  KeyRound,
  LifeBuoy,
  MailCheck,
  Package,
  Palette,
  ReceiptText,
  Rocket,
  ServerCog,
  ShieldCheck,
  Tags,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/auth/roles";

export interface Item {
  icon: LucideIcon;
  title: string;
  text: string;
}

export interface Step extends Item {
  points: readonly string[];
}

export interface LandingContent {
  role: Role;
  badge: string;
  title: string;
  accent: string;
  text: string;
  cta: string;
  closing: string;
  closingText: string;
  tourText: string;
  featuresTitle: string;
  featuresText: string;
  features: readonly Item[];
  guideTitle: string;
  guideText: string;
  guide: readonly Step[];
  roles?: readonly (Item & { points: readonly string[] })[];
  checklist?: readonly Item[];
  security: readonly Item[];
  faq: readonly { q: string; a: string }[];
}

export const PLATFORM: LandingContent = {
  role: "provider",
  badge: "Whitelabel VPS reselling",
  title: "Your own customer portal,",
  accent: "on your own domain.",
  text: "Sell VPS plans under your own brand and at your own prices. Verify your business, connect your domain and run customers, wallets and packages from one console.",
  cta: "Get started",
  closing: "Ready to launch your own portal?",
  closingText: "Create your account now and start your business verification.",
  tourText: "Real screens from the reseller console, page by page.",
  featuresTitle: "Everything you need to resell",
  featuresText: "One console for your business, and a portal with your name on it for your customers.",
  features: [
    {
      icon: Palette,
      title: "Whitelabel portal",
      text: "Your domain, name, logo, brand colour and support email, with a live preview while you edit.",
    },
    {
      icon: Package,
      title: "Your own packages",
      text: "Pick Intel or AMD VPS plans in Bangladesh and Singapore, then give them your own names.",
    },
    {
      icon: Tags,
      title: "Your own prices",
      text: "Offer monthly or yearly billing and see your margin on every price before you save it.",
    },
    {
      icon: BadgePercent,
      title: "B2B discounts",
      text: "Your discount off the list price grows as your approved deposits add up.",
    },
    {
      icon: Wallet,
      title: "Wallet and history",
      text: "Add funds, follow your balance on a chart and search every transaction.",
    },
    {
      icon: Users,
      title: "Customer deposits",
      text: "Your customers report their payments to you. You check each one, then approve or reject it.",
    },
  ],
  guideTitle: "How it works, from A to Z",
  guideText: "Follow these steps in order. Your dashboard tracks your setup and shows what comes next.",
  guide: [
    {
      icon: UserPlus,
      title: "Create your account",
      text: "Open an account for you, the business owner.",
      points: [
        "Register with your full name, email and a password. A phone number is optional.",
        "Use at least 8 characters for the password, with a letter and a number.",
        "Enter the 6-digit code we email you, then sign in with your email or phone.",
      ],
    },
    {
      icon: Building2,
      title: "Create your company and upload documents",
      text: "Tell us which business you are.",
      points: [
        "Open Company & KYB and enter your registered business name. Each account owns one company.",
        "Upload a passport, national ID or trade licence as a PDF, JPG or PNG of up to 10 MB.",
        "Click Submit for review.",
      ],
    },
    {
      icon: FileCheck2,
      title: "Get approved",
      text: "Our team verifies your business.",
      points: [
        "Watch the status of your company and each document in your console.",
        "If a document is rejected, you see the reason and can upload a new one.",
        "Approval unlocks your wallet, packages, domain and branding.",
      ],
    },
    {
      icon: Globe2,
      title: "Connect your domain",
      text: "Give your portal its own address, such as dash.yourcompany.com.",
      points: [
        "Open Brand & domain, enter the domain and save it.",
        "Add the CNAME and TXT records shown there at your domain provider.",
        "Click Verify DNS. New records can take a while to appear.",
      ],
    },
    {
      icon: Palette,
      title: "Add your branding",
      text: "Make the portal look like your company.",
      points: [
        "Set your portal name, support email and brand colour.",
        "Upload your logo as an SVG or PNG of up to 1 MB.",
        "Check the live preview, then save. Your support email is what customers see when they need help.",
      ],
    },
    {
      icon: Tags,
      title: "Choose packages and set prices",
      text: "Decide what your customers can buy.",
      points: [
        "Open Packages and click Sell this package.",
        "Enter the name your customers will see and a price for each billing cycle you offer.",
        "Start from your cost +10%, +25% or +50%, or type your own. Stop selling a package at any time.",
      ],
    },
    {
      icon: Wallet,
      title: "Add funds to your wallet",
      text: "Deposits are in BDT, from 10 to 5,00,000 each.",
      points: [
        "Make your payment, then open Funds & wallet and click Add funds.",
        "Enter the amount and your payment reference, such as a bank or mobile banking TrxID.",
        "The money is added after our team approves it, and it counts towards your discount.",
      ],
    },
    {
      icon: CheckCircle2,
      title: "Go live and serve customers",
      text: "Share your portal address and run your business.",
      points: [
        "Customers register on your domain and browse your plans and prices.",
        "They deploy servers themselves from their wallet balance, so there are no orders for you to process by hand.",
        "Approve their deposits under Funds & wallet → Customer deposits, only after the money reaches you.",
      ],
    },
  ],
  roles: [
    {
      icon: Building2,
      title: "You, in the reseller console",
      text: "Run your business on this site.",
      points: [
        "Verify your company and manage documents",
        "Connect your domain and set your branding",
        "Choose packages, prices and billing cycles",
        "Manage your wallet and approve customer deposits",
        "Update your profile and password",
      ],
    },
    {
      icon: Users,
      title: "Your customers, in your portal",
      text: "Use your brand on your domain.",
      points: [
        "Register and verify their email",
        "Browse your plans by processor, region and billing cycle",
        "Deploy servers from their wallet and follow them live",
        "Add funds and follow their wallet history",
        "Update their profile and password",
      ],
    },
  ],
  checklist: [
    { icon: AtSign, title: "A working email", text: "For your one-time codes and password resets." },
    { icon: FileCheck2, title: "An identity or business document", text: "Passport, national ID or trade licence." },
    { icon: Globe2, title: "A domain you control", text: "With access to its DNS records." },
    { icon: LifeBuoy, title: "A support inbox", text: "Where your customers can reach you." },
  ],
  security: [
    { icon: MailCheck, title: "Verified email", text: "Every new account is confirmed with a one-time code." },
    { icon: ShieldCheck, title: "Reviewed businesses", text: "Resellers are checked before they can sell." },
    { icon: Fingerprint, title: "Proven domains", text: "DNS records confirm that a domain is really yours." },
    { icon: ReceiptText, title: "Traceable money", text: "Each deposit has its own transaction ID and status." },
  ],
  faq: [
    {
      q: "Which documents do I need to get verified?",
      a: "A passport, national ID or trade licence, as a PDF, JPG or PNG of up to 10 MB.",
    },
    {
      q: "How do I connect my domain?",
      a: "Enter it under Brand & domain, add the CNAME and TXT records shown there at your domain provider, then click Verify DNS.",
    },
    {
      q: "When can I add my branding?",
      a: "As soon as your company is approved. The preview updates while you type.",
    },
    {
      q: "Will my customers see your company name?",
      a: "Your portal runs on your domain with your own name, logo, colour and support email.",
    },
    {
      q: "How is my cost calculated?",
      a: "It is the list price minus your B2B discount. The discount grows with your approved deposits, and your console shows the tiers and how far you are from the next one.",
    },
    {
      q: "Why is my deposit still pending?",
      a: "Every deposit is checked by hand. Yours is added once our team approves it, and your customers' deposits are added once you approve them.",
    },
    {
      q: "How do my customers order a server?",
      a: "They pick a plan and an operating system, and the server is paid from their wallet and starts building at once. Plans on pre-order can only be requested by email until they open.",
    },
    {
      q: "Can I change my domain later?",
      a: "Yes. The new domain needs its own DNS records, and the portal is offline until it is verified.",
    },
  ],
};

export const PORTAL: LandingContent = {
  role: "customer",
  badge: "Secure account access",
  title: "Everything about your account,",
  accent: "in one place.",
  text: "Compare VPS plans, manage your wallet and keep your account secure.",
  cta: "Create account",
  closing: "Ready when you are.",
  closingText: "Create your account in a few minutes.",
  tourText: "Real screens of the portal, page by page.",
  featuresTitle: "What you can do here",
  featuresText: "Your plans, money and details, together.",
  features: [
    {
      icon: Package,
      title: "Compare VPS plans",
      text: "Filter by processor and region, and compare monthly and yearly prices.",
    },
    {
      icon: Rocket,
      title: "Deploy servers yourself",
      text: "Pick a plan and an operating system, and your server starts building. Paid from your wallet.",
    },
    {
      icon: ServerCog,
      title: "Watch every server",
      text: "See its status, IP and next renewal. Start, restart or shut it down, see its login, reset the password or rebuild it.",
    },
    { icon: Wallet, title: "Manage your wallet", text: "Add funds and follow the status of every deposit." },
    { icon: ReceiptText, title: "See your history", text: "Search your transactions and track your balance." },
    { icon: UserCog, title: "Keep your profile current", text: "Change your name, phone number and picture." },
    { icon: KeyRound, title: "Stay in control", text: "Change your password, or reset it by email." },
  ],
  guideTitle: "How it works, from A to Z",
  guideText: "From a new account to your first server.",
  guide: [
    {
      icon: UserPlus,
      title: "Create your account",
      text: "It only takes your basic details.",
      points: [
        "Register with your full name, email and a password. A phone number is optional.",
        "Use at least 8 characters for the password, with a letter and a number.",
      ],
    },
    {
      icon: MailCheck,
      title: "Verify your email and sign in",
      text: "A one-time code confirms it's really you.",
      points: ["Enter the 6-digit code we email you.", "Sign in with your email or phone number."],
    },
    {
      icon: Package,
      title: "Choose a plan",
      text: "Find the server that fits your work.",
      points: ["Open Packages and filter by processor and region.", "Switch between monthly and yearly prices."],
    },
    {
      icon: Wallet,
      title: "Add funds",
      text: "Deposits are in BDT, from 10 to 5,00,000 each.",
      points: [
        "Make your payment, then open Wallet and click Add funds.",
        "Enter the amount and your payment reference, such as a bank or mobile banking TrxID.",
        "The money is added after our team approves it.",
      ],
    },
    {
      icon: Rocket,
      title: "Deploy your server",
      text: "From plan to running server in minutes.",
      points: [
        "Click Deploy server on a plan, then choose an operating system and a hostname.",
        "The price is taken from your wallet, and the server renews at the same price.",
        "Follow it under Servers until it is online. Contact support whenever you need us.",
      ],
    },
  ],
  security: [
    { icon: MailCheck, title: "Verified by email", text: "A one-time code confirms new accounts." },
    { icon: ShieldCheck, title: "Protected sessions", text: "Your sign-in is kept in secure, HTTP-only cookies." },
    { icon: KeyRound, title: "Easy recovery", text: "Reset a forgotten password with a code sent by SMS or email." },
    { icon: ReceiptText, title: "Traceable payments", text: "Each deposit has its own transaction ID and status." },
  ],
  faq: [
    {
      q: "How do I create an account?",
      a: "Register with your details, then confirm your email with the one-time code we send you.",
    },
    {
      q: "I forgot my password. What now?",
      a: "Use “Forgot password” on the sign-in page. We email you a code to set a new one.",
    },
    {
      q: "Can I change my details later?",
      a: "Yes. Your name, phone number, picture and password can be changed under Account.",
    },
    {
      q: "Why is my deposit still pending?",
      a: "Our team checks each payment against your reference. It is added to your wallet once approved.",
    },
    {
      q: "How do I get a server?",
      a: "Open Packages, choose a plan and click Deploy server. Pick an operating system, name it, and it is paid from your wallet.",
    },
  ],
};
