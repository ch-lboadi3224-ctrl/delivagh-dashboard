// Small helpers for calling the Delivagh backend from the browser.
export const API = import.meta.env.VITE_BACKEND_URL || "https://api.delivagh.app";

/** Book a set-up (while sign-ups are closed). Resolves with { ok } or { error }. */
export async function bookSetup(booking) {
    try {
        const r = await fetch(API + "/api/public/setup-booking", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(booking),
        });
        const data = await r.json().catch(() => ({}));
        return r.ok && data.ok ? { ok: true } : { error: data.error || "We couldn't save your booking. Please try again." };
    } catch {
        return { error: "We couldn't reach Delivagh. Check your connection and try again." };
    }
}

/** Is this business name or phone already used? Checked on the server, so the
 *  browser never needs to read other shops' rows. */
export async function checkBusinessAvailable(name, phone) {
    const q = new URLSearchParams();
    if (name) q.set("name", name);
    if (phone) q.set("phone", phone);
    try {
        const r = await fetch(API + "/api/public/business-available?" + q.toString());
        if (!r.ok) return { nameTaken: false, phoneTaken: false };
        return await r.json();
    } catch {
        // If the check is unreachable, the database's unique rules still apply on insert.
        return { nameTaken: false, phoneTaken: false };
    }
}
