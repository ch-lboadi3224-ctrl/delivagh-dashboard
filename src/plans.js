// Plans and shop types shared by the homepage and sign-up.
// Prices and order limits match the `plans` table in Supabase. The fee is the default
// businesses.transaction_fee_pct; Delivagh can change it per shop.

export const FEE_PCT = 3;

// While false, every "create an account" link opens the booking form instead.
// To open sign-ups again: set this to true, and turn on "Allow new users to
// sign up" in Supabase (Authentication, Sign In / Providers).
export const SIGNUPS_OPEN = false;

export const JOIN = SIGNUPS_OPEN
    ? { href: "/signup", cta: "Create a shop account", label: "Create an account", short: "Sign up" }
    : { href: "/book", cta: "Book your setup", label: "Book your setup", short: "Book" };

export const PLANS = [
    { id: "starter", name: "Starter", price: 100, orders: 50, for: "For shops that sell and answer questions", items: ["Up to 50 orders a month", "Answers customer questions", "Orders and MoMo payments", "Hands chats to you", "Dashboard on phone or laptop"] },
    { id: "business", name: "Business", price: 200, orders: 120, for: "Adds bookings and your shop's books", popular: true, items: ["Everything in Starter", "Up to 120 orders a month", "Bookings with reminders", "Sales, expenses and profit", "Reports when you ask on WhatsApp"] },
    { id: "growth", name: "Growth", price: 300, orders: 180, for: "For bringing customers back", items: ["Everything in Business", "Up to 180 orders a month", "Follow-ups to past customers", "Broadcast offers on WhatsApp", "Marketing help from your assistant"] },
];

export const DEFAULT_PLAN = "business";

// A shop name typed on the homepage, so sign-up starts with it filled in.
export const SHOP_NAME_KEY = "delivagh_shop_name";

// Ids match the businesses_industry_chk constraint and services/agent/industries.js.
export const SHOP_TYPES = [
    { id: "restaurant", label: "Chop bar or restaurant" },
    { id: "grocery", label: "Provisions or grocery shop" },
    { id: "pharmacy", label: "Pharmacy or chemical shop" },
    { id: "boutique", label: "Boutique or fashion shop" },
    { id: "salon", label: "Salon or barbershop" },
    { id: "other", label: "Something else" },
];

export function isPlan(id) {
    return PLANS.some(p => p.id === id);
}

export function isShopType(id) {
    return SHOP_TYPES.some(t => t.id === id);
}

export function planFromUrl() {
    if (typeof window === "undefined") return DEFAULT_PLAN;
    const p = new URLSearchParams(window.location.search).get("plan");
    return isPlan(p) ? p : DEFAULT_PLAN;
}

// Google sign-up leaves the page, so the plan and shop type wait here
// until the shop details are filled in after the redirect.
const CHOICE_KEY = "delivagh_signup_choice";

export function saveSignupChoice(choice) {
    try { localStorage.setItem(CHOICE_KEY, JSON.stringify(choice)); } catch { /* private mode */ }
}

export function readSignupChoice() {
    try {
        const c = JSON.parse(localStorage.getItem(CHOICE_KEY) || "null") || {};
        return { plan: isPlan(c.plan) ? c.plan : DEFAULT_PLAN, industry: isShopType(c.industry) ? c.industry : "" };
    } catch {
        return { plan: DEFAULT_PLAN, industry: "" };
    }
}

export function clearSignupChoice() {
    try { localStorage.removeItem(CHOICE_KEY); } catch { /* ignore */ }
}

// Where Supabase sends people back to after Google or an email link.
export function authReturnUrl(path = "/dashboard") {
    if (typeof window === "undefined") return undefined;
    let origin = window.location.origin;
    try { if (import.meta.env.VITE_SITE_URL) origin = new URL(import.meta.env.VITE_SITE_URL).origin; } catch { /* bad value: use this site */ }
    return origin + path;
}
