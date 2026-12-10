export const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#access", label: "Access" },
  { href: "#faq", label: "FAQ" },
];

export const CAPABILITIES = [
  { value: "Dues & invoices", label: "Monthly billing by unit" },
  { value: "Payment records", label: "Balances reconciled on posting" },
  { value: "Resident portal", label: "Balances, requests & announcements" },
  { value: "Gate QR", label: "Visitor check-in & entry logs" },
];

export const STEPS = [
  { title: "Organize your roster", desc: "Your administrator adds unit records, contact details, monthly dues, and due dates." },
  { title: "Give residents access", desc: "Your administrator creates resident logins and shares temporary credentials. Residents choose a new password on first sign-in." },
  { title: "Track daily operations", desc: "Generate monthly invoices, record payments, respond to maintenance requests, and review visitor entries." },
];

export const ROLES = [
  { role: "Admins", title: "A clear view of your community", desc: "Manage resident records, issue invoices, record collections, and coordinate announcements and maintenance.", detail: "From the first invoice to the monthly review." },
  { role: "Residents", title: "Your HOA, within reach", desc: "View your balances and payment history, submit maintenance requests, and keep up with community posts.", detail: "One portal for the things that matter at home." },
  { role: "Security Guards", title: "A more organized gate", desc: "Display your community's check-in QR and review incoming visitor entries in a dedicated guardhouse workspace.", detail: "A digital logbook for daily gate operations." },
];

// No commercial plans, SLAs, or gateway integration have been implemented.
export const ACCESS_OPTIONS = [
  { name: "For administrators", desc: "Use your assigned HOA administrator account.", features: ["Resident and unit management", "Invoicing and payment records", "Community and visitor oversight"], cta: "Admin sign in", highlighted: false },
  { name: "For residents", desc: "Ask your HOA administrator to create your portal access.", features: ["Dues and payment history", "Maintenance requests", "Community announcements"], cta: "Resident sign in", highlighted: true },
  { name: "For security teams", desc: "Your HOA administrator provisions your guard account.", features: ["Gate check-in QR", "Live visitor entry list", "Visitor logbook"], cta: "Guard sign in", highlighted: false },
];

export const FAQS = [
  { q: "How do I get an account?", a: "Resident and guard accounts are created by your HOA administrator. Ask your administrator for your credentials." },
  { q: "What does setup involve?", a: "An administrator adds resident and unit records, configures dues and due dates, and creates portal access. Setup time depends on your roster and community requirements." },
  { q: "Does HOA-Connect process online payments?", a: "The current version records payments and reconciles invoice balances. The QR checkout is a demonstration only and no money moves. Live GCash, Maya, and bank payment processing is not connected." },
  { q: "How is access organized?", a: "Each account has a role: administrators manage the HOA, residents use their portal, and guards use the community's gate tools." },
  { q: "Do residents need to install an app?", a: "No. The resident portal opens in a modern web browser on your phone, tablet, or computer." },
  { q: "Can guards use a tablet?", a: "Yes. The guardhouse workspace is browser-based and adapts to tablets as well as desktop screens." },
];
