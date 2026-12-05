// Small helpers for calling the Delivagh backend from the browser.
export const API = import.meta.env.VITE_BACKEND_URL || "https://api.delivagh.app";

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
