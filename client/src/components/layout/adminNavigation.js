import {
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  Megaphone,
  Search,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";

export const ADMIN_NAV_ITEMS = [
  {
    label: "Dashboard",
    shortLabel: "Overview",
    description: "Collections, receivables, and recent activity",
    icon: LayoutDashboard,
    to: "/admin",
  },
  {
    label: "Invoices",
    shortLabel: "Billing",
    description: "Review billing runs and follow up on invoices",
    icon: FileText,
    to: "/admin/invoices",
  },
  {
    label: "Residents",
    shortLabel: "Residents",
    description: "Manage units, dues, and resident records",
    icon: Users,
    to: "/admin/residents",
  },
  {
    label: "Payments",
    shortLabel: "Ledger",
    description: "Track posted collections and payment history",
    icon: CreditCard,
    to: "/admin/payments",
  },
  {
    label: "Maintenance",
    shortLabel: "Requests",
    description: "Review and act on resident maintenance requests",
    icon: Wrench,
    to: "/admin/maintenance",
  },
  {
    label: "Events & Announcements",
    shortLabel: "Bulletin",
    description: "Post community events and announcements visible to residents",
    icon: Megaphone,
    to: "/admin/events",
  },
  {
    label: "Visitor Logs",
    shortLabel: "Audit",
    description: "Tamper-proof audit trail of every gate entry",
    icon: ClipboardList,
    to: "/admin/visitor-logs",
  },
  {
    label: "Guards",
    shortLabel: "Guards",
    description: "Provision and manage Guardhouse logins",
    icon: UserCog,
    to: "/admin/guards",
  },
];

export const ADMIN_COMMANDS = [
  {
    label: "Open dashboard",
    description: "Go to the admin overview workspace",
    icon: LayoutDashboard,
    to: "/admin",
    keywords: "dashboard home overview summary",
  },
  {
    label: "Review overdue invoices",
    description: "Open invoices filtered to overdue accounts",
    icon: FileText,
    to: "/admin/invoices?status=overdue",
    keywords: "overdue delinquent reminder follow up",
  },
  {
    label: "Review pending invoices",
    description: "Open invoices waiting for payment",
    icon: FileText,
    to: "/admin/invoices?status=pending",
    keywords: "pending invoices billing due",
  },
  {
    label: "Open invoice register",
    description: "Browse all generated invoices",
    icon: FileText,
    to: "/admin/invoices",
    keywords: "invoice billing charges dues",
  },
  {
    label: "Open resident directory",
    description: "Manage units, dues, and contact information",
    icon: Users,
    to: "/admin/residents",
    keywords: "resident owner unit roster contact",
  },
  {
    label: "Open payments ledger",
    description: "Review collections and payment postings",
    icon: CreditCard,
    to: "/admin/payments",
    keywords: "payments ledger collections receipts",
  },
  {
    label: "Open maintenance requests",
    description: "Review pending repair tickets and resident asks",
    icon: Wrench,
    to: "/admin/maintenance",
    keywords: "maintenance repair fix request ticket facility",
  },
  {
    label: "Open events & announcements",
    description: "Manage community events and announcements visible to residents",
    icon: Megaphone,
    to: "/admin/events",
    keywords: "events announcements bulletin community calendar news",
  },
  {
    label: "Search the workspace",
    description: "Jump to the right section faster",
    icon: Search,
    to: "/admin",
    keywords: "search command jump quick open",
  },
];

export function isAdminNavActive(pathname, to) {
  return to === "/admin" ? pathname === "/admin" : pathname.startsWith(to);
}
