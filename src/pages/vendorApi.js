// Calls to the backend's /api/vendor endpoints with the signed-in vendor's token.
// The backend checks that every chat, booking, FAQ or entry belongs to this vendor.
import { supabase } from "../supabase";
import { API } from "../api";

export async function vendorApi(path, { method = "GET", body } = {}) {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    const resp = await fetch(API + "/api/vendor" + path, {
        method,
        headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) {
        const err = new Error(json.error || "Request failed (" + resp.status + ")");
        err.status = resp.status;
        throw err;
    }
    return json;
}

export const ghs = n => "GHS " + (parseFloat(n) || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const localPhone = p => {
    const d = String(p || "").replace(/\D/g, "");
    return d.startsWith("233") ? "0" + d.slice(3) : d;
};
export function ago(iso) {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return "now";
    if (m < 60) return m + "m";
    if (m < 60 * 24) return Math.floor(m / 60) + "h";
    return new Date(iso).toLocaleDateString("en-GH", { day: "numeric", month: "short" });
}
// Ghana time is UTC all year, so dates and times are read in UTC.
export const timeOf = iso => new Date(iso).toISOString().slice(11, 16);
export const dayKey = d => new Date(d).toISOString().slice(0, 10);
