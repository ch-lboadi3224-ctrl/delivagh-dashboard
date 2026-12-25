import React, { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { pollWhileVisible } from "./poll";
import Usage from "./ui/Usage";
import { planUsage, resetDay } from "./ui/planUsage";
import { handleAuthError } from "./authUtils";
import Icon from "./ui/Icon";
import "./ui/dash.css";
import "./ui/assistant.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "https://api.delivagh.app";
const API = BACKEND_URL;

export default function Admin() {
    // Admin secret is held only in memory for the duration of the session.
    // It is never persisted to localStorage/sessionStorage or hardcoded.
    const [authed, setAuthed] = useState(false);
    const [adminKey, setAdminKey] = useState("");
    const [pwInput, setPwInput] = useState("");
    const [pwError, setPwError] = useState("");
    const [loggingIn, setLoggingIn] = useState(false);
    const [activePage, setActivePage] = useState("overview");

    // Data
    const [businesses, setBusinesses] = useState([]);
    const [signups, setSignups] = useState([]); // logins with no shop yet
    const [setupBookings, setSetupBookings] = useState([]); // from the website's booking form
    const [assistant, setAssistant] = useState({ plans: [], industries: [], waitingByShop: {} });
    const [editShop, setEditShop] = useState(null); // { name, plan, ai_engine, industry, transaction_fee_pct }
    const [shopSaving, setShopSaving] = useState(false);
    const [shopError, setShopError] = useState("");
    const [orders, setOrders] = useState([]);
    const [health, setHealth] = useState({ backend: "checking", supabase: "checking", groq: "checking" });
    const [lastOrder, setLastOrder] = useState(null);
    const [selectedBiz, setSelectedBiz] = useState(null);
    const [botConfig, setBotConfig] = useState({});
    const [saving, setSaving] = useState(false);
    const [paymentSaving, setPaymentSaving] = useState(false);
    const [saveMsg, setSaveMsg] = useState("");
    const [paymentMsg, setPaymentMsg] = useState("");
    const [resyncingBot, setResyncingBot] = useState(false);
    const [actionLoading, setActionLoading] = useState({});
    const [showCreateVendorModal, setShowCreateVendorModal] = useState(false);
    const [creatingVendor, setCreatingVendor] = useState(false);
    const [createVendorMsg, setCreateVendorMsg] = useState("");
    const [createVendorErr, setCreateVendorErr] = useState("");
    const [vendorForm, setVendorForm] = useState({
        businessName: "",
        ownerName: "",
        email: "",
        phone: "",
        password: "",
    });
    const [registeredCustomers, setRegisteredCustomers] = useState([]);
    // Totals over every order (the overview only loads the latest 500)
    const [totals, setTotals] = useState(null); // { orderCount, customerCount, byShop }
    const [waAccounts, setWaAccounts] = useState([]); // shops' own WhatsApp numbers
    const [loadError, setLoadError] = useState("");
    const [feeInput, setFeeInput] = useState("2");
    const [webhookLogs, setWebhookLogs] = useState([]);
    const [webhookLogsError, setWebhookLogsError] = useState("");
    const [webhookFilter, setWebhookFilter] = useState("");
    const [theme, setTheme] = useState(() => localStorage.getItem("admin_theme") || "light");
    const [bizFilter, setBizFilter] = useState("all");

    // Bot Control
    const [botActive, setBotActive] = useState(true);
    const [botOfflineMessage, setBotOfflineMessage] = useState("Sorry, we are currently unavailable. Please try again later. 🙏");
    const [botSwitchLoading, setBotSwitchLoading] = useState(false);
    const [botSwitchSaved, setBotSwitchSaved] = useState(false);
    // Website switch
    const [siteActive, setSiteActive] = useState(true);
    const [siteMessage, setSiteMessage] = useState("");
    const [siteSaving, setSiteSaving] = useState(false);
    const [siteSaved, setSiteSaved] = useState("");

    async function handleLogin() {
        const key = pwInput;
        if (!key) {
            setPwError("Enter the admin password");
            setTimeout(() => setPwError(""), 3000);
            return;
        }
        setLoggingIn(true);
        setPwError("");
        try {
            // Validate the password server-side by calling a protected admin endpoint.
            // The secret is never compared locally and never stored anywhere but React state.
            const response = await fetch(API + "/admin/user-emails", {
                method: "GET",
                headers: { "Content-Type": "application/json", "x-admin-key": key },
            });
            if (response.ok) {
                setAdminKey(key);
                setAuthed(true);
                setPwInput("");
            } else {
                setPwError(response.status === 401 ? "Incorrect password"
                    : response.status === 429 ? "Too many tries. Wait 15 minutes, then sign in again."
                    : "The server had a problem (HTTP " + response.status + "). Please try again.");
                setTimeout(() => setPwError(""), 6000);
            }
        } catch {
            setPwError("Could not reach the server. Please try again.");
            setTimeout(() => setPwError(""), 3000);
        } finally {
            setLoggingIn(false);
        }
    }

    useEffect(() => {
        if (!supabase) return;
        if (!authed) return;
        fetchAll();
        checkHealth();
        return pollWhileVisible(() => { checkHealth(); fetchAll(); }, 60000);
    }, [authed]);

    // One timer for the page message: a new message restarts it, so an older
    // message's timer can't clear a newer one early.
    useEffect(() => {
        if (!saveMsg) return undefined;
        const t = setTimeout(() => setSaveMsg(""), 5000);
        return () => clearTimeout(t);
    }, [saveMsg]);

    useEffect(() => {
        localStorage.setItem("admin_theme", theme);
        document.body.style.background = theme === "dark" ? "#12110f" : "#f4f2ec";
    }, [theme]);

    // Webhook log: loaded from the backend and refreshed every 30 seconds.
    useEffect(() => {
        if (!authed || activePage !== "webhooks") return undefined;
        let cancelled = false;
        async function load() {
            try {
                const r = await fetch(API + "/admin/webhook-logs?limit=250", { headers: { "x-admin-key": adminKey } });
                const body = await r.json().catch(() => ({}));
                if (cancelled) return;
                if (!r.ok) {
                    setWebhookLogsError(body.error || "Could not load webhook logs");
                    return;
                }
                setWebhookLogsError("");
                setWebhookLogs(body.logs || []);
            } catch (e) {
                if (!cancelled) setWebhookLogsError(e.message || "Could not load webhook logs");
            }
        }
        load();
        const stop = pollWhileVisible(load, 30000);
        return () => { cancelled = true; stop(); };
    }, [authed, activePage, adminKey]);

    // All admin data comes from the backend (admin key checked there), never
    // straight from the database with the public key.
    // Reads a response body without throwing when the server sent no JSON.
    const readJson = r => r.json().catch(() => ({}));

    async function adminGet(path) {
        const r = await fetch(API + path, { headers: { "Content-Type": "application/json", "x-admin-key": adminKey } });
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
    }

    async function fetchAll() {
        let overview;
        try { overview = await adminGet("/admin/overview"); setLoadError(""); }
        catch (e) {
            console.error("Could not load admin data:", e);
            setLoadError(String(e.message).includes("401") ? "Your admin password is no longer accepted. Sign out and sign in again."
                : String(e.message).includes("429") ? "Too many requests to the server. The figures will refresh again in a few minutes."
                : "Could not load the latest data (" + e.message + "). The figures below may be out of date.");
            return;
        }
        const { businesses: biz, orders: ord, customers: custRows, botSettings } = overview;
        setRegisteredCustomers(custRows || []);
        adminGet("/admin/signups").then(d => setSignups(d.signups || [])).catch(e => console.error("Could not load sign-ups:", e));
        adminGet("/admin/setup-bookings").then(d => setSetupBookings(d.bookings || [])).catch(e => console.error("Could not load bookings:", e));
        adminGet("/admin/totals").then(setTotals).catch(e => console.error("Could not load totals:", e));
        adminGet("/admin/whatsapp-accounts").then(d => setWaAccounts(d.accounts || [])).catch(e => console.error("Could not load WhatsApp numbers:", e));
        adminGet("/admin/assistant").then(d => setAssistant({ plans: d.plans || [], industries: d.industries || [], waitingByShop: d.waitingByShop || {}, usageByShop: d.usageByShop || null })).catch(e => console.error("Could not load assistant data:", e));

        let userMap = {};
        if (biz && biz.length > 0) {
            try { userMap = (await adminGet("/admin/user-emails")).userMap || {}; }
            catch (err) { console.error("Could not fetch user emails:", err); }
        }
        if (biz) setBusinesses(biz.map(b => ({ ...b, email: userMap[b.user_id] || b.user_id || "—" })));
        if (ord) {
            setOrders(ord);
            setLastOrder(ord[0] || null);
        }
        if (botSettings) {
            setBotActive(botSettings.bot_active ?? true);
            setBotOfflineMessage(botSettings.offline_message || "Sorry, we are currently unavailable. Please try again later. 🙏");
            setSiteActive(botSettings.site_active ?? true);
            setSiteMessage(botSettings.site_message || "");
        }
    }

    async function checkHealth() {
        try {
            const r = await fetch(API + "/", { signal: AbortSignal.timeout(5000) });
            setHealth(h => ({ ...h, backend: r.ok ? "ok" : "error" }));
        } catch { setHealth(h => ({ ...h, backend: "error" })); }

        try {
            const r = await fetch(API + "/admin/db-health", { headers: { "x-admin-key": adminKey }, signal: AbortSignal.timeout(5000) });
            setHealth(h => ({ ...h, supabase: r.ok ? "ok" : "error" }));
        } catch { setHealth(h => ({ ...h, supabase: "error" })); }

        try {
            // The bot's WhatsApp route, and whether its Meta settings are present
            const r = await fetch(API + "/whatsapp/health", { signal: AbortSignal.timeout(5000) });
            const j = r.ok ? await r.json().catch(() => ({})) : {};
            const metaOk = j.meta && j.meta.META_PHONE_NUMBER_ID_configured && j.meta.META_ACCESS_TOKEN_configured;
            setHealth(h => ({ ...h, groq: r.ok && metaOk ? "ok" : "warn" }));
        } catch { setHealth(h => ({ ...h, groq: "warn" })); }
    }

    async function approveBusiness(id) {
        setActionLoading(p => ({ ...p, [id]: "approving" }));
        const biz = businesses.find(b => b.id === id);
        if (!biz) { setActionLoading(p => ({ ...p, [id]: null })); return; }

        try {
            const r = await fetch(API + "/admin/approve", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ id, businessName: biz.name, phone: biz.phone, botGreeting: biz.bot_greeting })
            });
            const data = await readJson(r);
            if (!r.ok || data.error) {
                setSaveMsg("Could not approve: " + (data.error || "HTTP " + r.status));
            } else {
                setSaveMsg(biz.name + " approved and live on bot ✓");
                setBusinesses(prev => prev.map(b => b.id === id ? { ...b, status: "active" } : b));
            }
        } catch (e) {
            setSaveMsg("Could not approve: " + (e.message || "network error"));
        }
        setActionLoading(p => ({ ...p, [id]: null }));
        await fetchAll();
    }

    // A sign-up with no shop yet: confirm the email and create the shop (live), or delete the login.
    async function signupAction(s, action) {
        if (action === "delete" && !window.confirm("Delete the login " + (s.email || "") + "? They can sign up again later.")) return;
        setActionLoading(p => ({ ...p, [s.id]: action }));
        try {
            const r = await fetch(API + "/admin/signups/" + action, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ userId: s.id }),
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok || data.error) setSaveMsg("Could not " + (action === "approve" ? "approve" : "delete") + ": " + (data.error || "HTTP " + r.status));
            else if (action === "delete") setSaveMsg((s.email || "Sign-up") + " deleted");
            else setSaveMsg(data.shop ? data.shop.name + " approved and live on bot ✓" : (s.email || "Sign-up") + " confirmed. They add their shop details at their next sign-in.");
        } finally {
            setActionLoading(p => ({ ...p, [s.id]: null }));
            await fetchAll();
        }
    }

    // The owner has been contacted or set up: take the booking off the list.
    async function finishSetupBooking(b) {
        if (!window.confirm("Mark the booking from " + b.business_name + " as done? It leaves this list.")) return;
        setActionLoading(p => ({ ...p, [b.id]: "done" }));
        try {
            const r = await fetch(API + "/admin/setup-bookings/done", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ id: b.id }),
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok || data.error) setSaveMsg("Could not update the booking: " + (data.error || "HTTP " + r.status));
            else setSetupBookings(prev => prev.filter(x => x.id !== b.id));
        } catch (e) {
            setSaveMsg("Could not update the booking: " + (e.message || "network error"));
        } finally {
            setActionLoading(p => ({ ...p, [b.id]: null }));
        }
    }

    async function rejectBusiness(id) {
        if (!window.confirm("Reject this business? It will be removed from the bot and customers can't order from it.")) return;
        setActionLoading(p => ({ ...p, [id]: "rejecting" }));
        const biz = businesses.find(b => b.id === id);
        if (!biz) { setActionLoading(p => ({ ...p, [id]: null })); return; }

        try {
            const r = await fetch(API + "/admin/reject", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ id, businessName: biz.name })
            });
            const data = await readJson(r);
            if (r.ok && !data.error) {
                setBusinesses(prev => prev.map(b => b.id === id ? { ...b, status: "rejected" } : b));
                setSaveMsg(biz.name + " rejected ✓");
            } else {
                setSaveMsg("Could not reject: " + (data.error || "HTTP " + r.status));
            }
        } catch (e) {
            setSaveMsg("Could not reject: " + (e.message || "network error"));
        }
        setActionLoading(p => ({ ...p, [id]: null }));
        await fetchAll();
    }

    async function suspendBusiness(id, current) {
        const newStatus = current === "suspended" ? "active" : "suspended";
        setActionLoading(p => ({ ...p, [id]: "suspending" }));
        const biz = businesses.find(b => b.id === id);
        if (!biz) { setActionLoading(p => ({ ...p, [id]: null })); return; }

        try {
            const r = await fetch(API + "/admin/suspend", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ id, businessName: biz.name, newStatus, phone: biz.phone, botGreeting: biz.bot_greeting })
            });
            const data = await readJson(r);
            if (!r.ok || data.error) {
                setSaveMsg("Action failed: " + (data.error || "HTTP " + r.status));
            } else {
                setSaveMsg(biz.name + (newStatus === "suspended" ? " suspended ✓" : " reactivated ✓"));
                setBusinesses(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
            }
        } catch (e) {
            setSaveMsg("Action failed: " + (e.message || "network error"));
        }
        setActionLoading(p => ({ ...p, [id]: null }));
        await fetchAll();
    }

    function openBotConfig(biz) {
        setSelectedBiz(biz);
        setBotConfig({
            bot_name: biz.bot_name || "DelivaGH",
            bot_greeting: biz.bot_greeting || "",
            delivery_zones: biz.delivery_zones || "",
            min_order_amount: biz.min_order_amount || 0,
            bot_type: biz.bot_type || "food",
            business_context: typeof biz.business_context === "string" ? biz.business_context : "",
            bot_persona: biz.bot_persona || "",
            bot_location: biz.bot_location || "",
            bot_special_instructions: biz.bot_special_instructions || "",
            bot_boundaries: biz.bot_boundaries || "",
        });
        setActivePage("botconfig");
    }

    async function saveBotConfig() {
        if (!selectedBiz) return;
        setSaving(true);

        // Each field is saved on its own and the bot reads them separately, so
        // editing one later always takes effect.
        const r = await fetch(API + "/admin/update-bot-config", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
            body: JSON.stringify({ id: selectedBiz.id, ...botConfig, business_context: (botConfig.business_context || "").trim() })
        });

        const data = await readJson(r);
        if (!r.ok || data.error) {
            setSaveMsg("Could not save: " + (data.error || "HTTP " + r.status));
        } else {
            setSaveMsg("Saved!");
        }
        setSaving(false);
        await fetchAll();
    }

    function openPaymentConfig(biz) {
        setSelectedBiz(biz);
        setFeeInput(String(feePct(biz)));
        setPaymentMsg("");
        setActivePage("payments");
    }

    // The fee is stored with the shop's plan settings (same as the AI assistant page).
    async function savePaymentConfig() {
        if (!selectedBiz) return;
        setPaymentSaving(true);
        setPaymentMsg("");
        try {
            const r = await fetch(API + "/admin/shop-assistant", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ business_name: selectedBiz.name, transaction_fee_pct: feeInput }),
            });
            const body = await readJson(r);
            if (!r.ok) throw new Error(body.error || "HTTP " + r.status);
            setSelectedBiz(b => b ? { ...b, transaction_fee_pct: parseFloat(feeInput) } : b);
            setPaymentMsg("Fee saved");
            await fetchAll();
        } catch (e) {
            setPaymentMsg("Could not save: " + e.message);
        } finally {
            setPaymentSaving(false);
        }
    }

    async function resyncBotBusinesses() {
        setResyncingBot(true);
        setSaveMsg("");
        try {
            const r = await fetch(API + "/whatsapp/resync-businesses", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
            });
            const data = await readJson(r);
            if (!r.ok || !data?.success) {
                const reason = data?.error || (data?.failures?.[0]?.error) || "unknown error";
                setSaveMsg("Bot resync failed: " + reason);
            } else {
                setSaveMsg(`Bot resync complete: ${data.synced}/${data.totalActive} active businesses synced`);
            }
        } catch (e) {
            if (await handleAuthError(e)) return;
            setSaveMsg("Bot resync failed: " + e.message);
        } finally {
            setResyncingBot(false);
        }
    }

    async function saveShopAssistant(e) {
        e.preventDefault();
        setShopSaving(true);
        setShopError("");
        try {
            const r = await fetch(API + "/admin/shop-assistant", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ business_name: editShop.name, plan: editShop.plan, ai_engine: editShop.ai_engine, industry: editShop.industry, transaction_fee_pct: editShop.transaction_fee_pct }),
            });
            const body = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(body.error || "HTTP " + r.status);
            setEditShop(null);
            setSaveMsg("Saved " + editShop.name + " ✓");
            setTimeout(() => setSaveMsg(""), 3000);
            await fetchAll();
        } catch (err) {
            setShopError("Could not save: " + err.message);
        } finally {
            setShopSaving(false);
        }
    }

    function randomPassword() {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
        let out = "";
        for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
        return out;
    }

    async function saveBotSwitch() {
        setBotSwitchLoading(true);
        let result = "Saved";
        try {
            const r = await fetch(API + "/admin/bot-settings", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ bot_active: botActive, offline_message: botOfflineMessage }),
            });
            const d = await readJson(r);
            if (!r.ok || d.error) result = "Couldn't save: " + (d.error || "HTTP " + r.status);
        } catch (e) {
            result = "Couldn't save: " + (e.message || "network error");
        }
        setBotSwitchLoading(false);
        setBotSwitchSaved(result);
        if (result === "Saved") setTimeout(() => setBotSwitchSaved(false), 3000);
        else fetchAll(); // show the switch as it really is
    }

    async function saveSiteSwitch(nextActive) {
        if (!nextActive && !window.confirm("Turn the website off? Visitors, sign-ups and shop owners' dashboards will see a 'back soon' page. This admin page, Privacy and Terms stay up.")) return;
        setSiteSaving(true);
        setSiteSaved("");
        try {
            const r = await fetch(API + "/admin/site-settings", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({ site_active: nextActive, site_message: siteMessage }),
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(d.error || "Could not save");
            setSiteActive(nextActive);
            setSiteSaved(nextActive ? "The website is on" : "The website is off");
        } catch (e) {
            setSiteSaved("Couldn't save: " + e.message);
        }
        setSiteSaving(false);
    }

    function openCreateVendorModal(from = {}) {
        setCreateVendorMsg("");
        setCreateVendorErr("");
        setVendorForm({
            businessName: from.business_name || "",
            ownerName: from.name || "",
            email: "",
            phone: from.phone || "",
            password: randomPassword(),
        });
        setShowCreateVendorModal(true);
    }

    function closeCreateVendorModal() {
        if (creatingVendor) return;
        setShowCreateVendorModal(false);
    }

    async function createVendor(e) {
        e.preventDefault();
        if (creatingVendor) return;
        setCreateVendorMsg("");
        setCreateVendorErr("");

        if (!vendorForm.businessName.trim() || !vendorForm.ownerName.trim() || !vendorForm.email.trim() || !vendorForm.phone.trim()) {
            setCreateVendorErr("Please fill in all required fields.");
            return;
        }

        setCreatingVendor(true);
        try {
            const r = await fetch(API + "/api/admin/create-vendor", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                body: JSON.stringify({
                    businessName: vendorForm.businessName.trim(),
                    ownerName: vendorForm.ownerName.trim(),
                    email: vendorForm.email.trim(),
                    phone: vendorForm.phone.trim(),
                    password: vendorForm.password.trim(),
                })
            });
            const data = await readJson(r);
            if (!r.ok || data.error) {
                setCreateVendorErr(data.error || "Could not create vendor.");
                setCreatingVendor(false);
                return;
            }

            setCreateVendorMsg("Vendor created successfully.");
            await fetchAll();
            setTimeout(() => {
                setShowCreateVendorModal(false);
                setCreateVendorMsg("");
            }, 900);
        } catch (err) {
            if (await handleAuthError(err)) return;
            setCreateVendorErr(err.message || "Could not create vendor.");
        } finally {
            setCreatingVendor(false);
        }
    }

    // Stats
    const pending = businesses.filter(b => b.status === "pending");
    const active = businesses.filter(b => b.status === "active");
    const today = new Date().toDateString();
    const todayOrders = orders.filter(o => new Date(o.created_at).toDateString() === today);

    // Per-shop figures over every order, from /admin/totals. Until that loads,
    // fall back to the latest 500 orders.
    const emptyTotals = { orders: 0, today: 0, delivered: 0, waiting: 0, paid: 0, momo: 0, cash: 0, withAmount: 0, amountSum: 0 };
    const recentByShop = orders.reduce((acc, o) => {
        const t = acc[o.business_name] || (acc[o.business_name] = { ...emptyTotals });
        const amount = parseFloat(o.total_amount) || 0;
        t.orders++;
        if (new Date(o.created_at).toDateString() === today) t.today++;
        if (o.status === "delivered") t.delivered++;
        if (o.status === "pending") t.waiting++;
        if (amount) { t.withAmount++; t.amountSum += amount; }
        if (o.payment_status === "paid") { t.paid += amount; if (o.payment_method === "momo") t.momo += amount; else t.cash += amount; }
        return acc;
    }, {});
    const byShop = totals?.byShop || recentByShop;
    const shopTotals = name => byShop[name] || emptyTotals;
    const bizByName = businesses.reduce((acc, biz) => ({ ...acc, [biz.name]: biz }), {});

    // Delivagh takes a fee on every paid order: the shop's transaction_fee_pct, 3% by default.
    const feePct = biz => { const v = parseFloat(biz?.transaction_fee_pct); return Number.isFinite(v) ? v : 3; };
    function bizFee(name) { return shopTotals(name).paid * feePct(bizByName[name]) / 100; }
    function bizRevenue(name) { return shopTotals(name).paid; }

    // MoMo payments land in the Delivagh Kora account; cash goes straight to the shop.
    // The shop is owed the MoMo money minus Delivagh's fee on all its paid orders.
    function bizPayout(name) {
        const t = shopTotals(name);
        const fee = bizFee(name);
        return { momo: t.momo, cash: t.cash, fee, owed: t.momo - fee };
    }

    // Shops' own WhatsApp numbers
    const waByShop = Object.fromEntries(waAccounts.map(a => [a.business_name, a]));
    const waConnected = waAccounts.filter(a => a.status === "connected");
    const waDisconnected = waAccounts.filter(a => a.status !== "connected");
    const waTag = biz => {
        const a = waByShop[biz.name];
        if (!a) return <span className="dx-tag is-plain is-outline">Shared number</span>;
        if (a.status !== "connected") return <span className="dx-tag is-danger" title={a.last_error || ""}>Number disconnected</span>;
        if (a.last_error) return <span className="dx-tag is-danger" title={a.last_error}>Own number, error</span>;
        return <span className="dx-tag is-accent" title={a.verified_name || ""}>{a.display_phone_number || "Own number"}</span>;
    };

    const whFilter = webhookFilter.trim().toLowerCase();
    const filteredWebhookLogs = whFilter
        ? webhookLogs.filter((row) => {
            const hay = [row.body, row.business_name, row.customer_phone, row.outcome, row.skip_reason, row.reply_preview, row.error_message, row.message_id, row.source]
                .filter(Boolean).join(" ").toLowerCase();
            return hay.includes(whFilter);
        })
        : webhookLogs;

    // ── Presentation ────────────────────────────────────────────
    const money = n => (parseFloat(n) || 0).toFixed(2);
    const shortId = id => "#" + String(id || "").substring(0, 8).toUpperCase();
    const phoneOf = p => String(p || "").replace(/^whatsapp:/i, "");
    const dateOf = iso => iso ? new Date(iso).toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" }) : "—";
    const allShopTotals = Object.values(byShop);
    const paidTotal = allShopTotals.reduce((s, t) => s + t.paid, 0);
    const avgOrder = (() => { const n = allShopTotals.reduce((s, t) => s + t.withAmount, 0); return n ? allShopTotals.reduce((s, t) => s + t.amountSum, 0) / n : 0; })();
    const ordersScope = totals ? "all orders" : "last 500 orders";
    // Plans and the 3% fee: what Delivagh earns.
    const planById = Object.fromEntries(assistant.plans.map(pl => [pl.id, pl]));
    const planOf = biz => planById[biz.plan] || null;
    const usageOf = biz => planUsage(planOf(biz), assistant.usageByShop?.[biz.name]);
    const nearLimit = active.filter(b => usageOf(b).some(u => u.state));
    const planIncome = active.reduce((sum, b) => sum + (parseFloat(planOf(b)?.price_ghs) || 0), 0);
    const feeIncome = Object.keys(byShop).reduce((sum, name) => sum + bizFee(name), 0);
    const agentShops = businesses.filter(b => b.ai_engine === "agent");
    const waitingChats = Object.values(assistant.waitingByShop).reduce((a, n) => a + n, 0);
    const industryLabel = id => { const l = assistant.industries.find(i => i.id === id)?.label || id || "—"; return l.charAt(0).toUpperCase() + l.slice(1); };
    const engineTag = biz => biz.ai_engine === "agent"
        ? <span className="dx-tag is-accent">Smart assistant</span>
        : <span className="dx-tag is-plain is-outline">Classic bot</span>;
    const statusTag = status => {
        const map = { active: ["is-accent", "Active"], pending: ["is-attn", "Waiting for approval"], suspended: ["", "Suspended"], rejected: ["is-danger", "Rejected"] };
        const [cls, label] = map[status] || map.pending;
        return <span className={"dx-tag " + cls}>{label}</span>;
    };
    const orderTag = o => {
        const map = { pending: ["is-attn", "New"], confirmed: ["is-accent", "Accepted"], preparing: ["is-accent", "Preparing"], ready: ["is-accent", "Ready"], delivered: ["is-plain is-outline", "Delivered"], rejected: ["is-danger", "Rejected"], cancelled: ["is-danger", "Cancelled"] };
        const [cls, label] = map[o.status] || ["", o.status || "—"];
        return <span className={"dx-tag " + cls}>{label}</span>;
    };
    const outcomeTag = outcome => {
        const x = (outcome || "").toLowerCase();
        const cls = x === "replied" ? "is-accent" : x === "skipped" ? "is-attn" : x === "no_reply" ? "" : "is-danger";
        return <span className={"dx-tag " + cls}>{outcome || "—"}</span>;
    };
    const health_ = status => {
        const map = { ok: ["is-ok", "Working"], warn: ["is-warn", "Needs a look"], error: ["is-down", "Down"], checking: ["", "Checking…"] };
        const [cls, label] = map[status] || ["", "Unknown"];
        return <span className={"dx-health " + cls}><span className="dx-led" />{label}</span>;
    };
    const shopInitial = name => (name || "?").trim().charAt(0).toUpperCase();
    const themeName = theme === "dark" ? "dark" : "light";
    const toggleTheme = () => setTheme(themeName === "dark" ? "light" : "dark");
    const flashIsError = /^(Could not|Action failed|Bot resync failed)/.test(saveMsg);

    const pageNames = {
        overview: "Overview", approvals: "Approvals", businesses: "Shops", assistant: "AI assistant", customers: "Customers", payments: "Payouts",
        analytics: "Analytics", botcontrol: "Switches", webhooks: "Message log", health: "System health", botconfig: "Bot settings",
    };
    const navGroups = [
        { label: "Platform", items: [
            { id: "overview", label: "Overview", icon: "today" },
            { id: "approvals", label: "Approvals", icon: "approvals", badge: setupBookings.length + pending.length + signups.length },
            { id: "businesses", label: "Shops", icon: "store" },
            { id: "assistant", label: "AI assistant", icon: "sparkle", badge: waitingChats },
            { id: "customers", label: "Customers", icon: "customers" },
            { id: "payments", label: "Payouts", icon: "coins" },
            { id: "analytics", label: "Analytics", icon: "insights" },
        ] },
        { label: "Bot", items: [
            { id: "botcontrol", label: "Switches", icon: "power" },
            { id: "webhooks", label: "Message log", icon: "webhook" },
            { id: "health", label: "System health", icon: "pulse" },
        ] },
    ];
    const allNav = navGroups.flatMap(g => g.items);
    const go = id => { if (id === "payments") setSelectedBiz(null); setActivePage(id); window.scrollTo({ top: 0 }); };
    const shopsShown = bizFilter === "all" ? businesses : businesses.filter(b => (b.status || "pending") === bizFilter);
    const Brand = ({ sub }) => <div className="dx-wordmark">Delivagh<i>.</i>{sub && <small>{sub}</small>}</div>;

    if (!supabase) return (
        <div className="dx" data-theme={themeName}><div className="dx-center">
            <div className="dx-card is-wide">
                <Brand sub="Admin" />
                <h1 className="dx-title-sm">The admin panel isn't configured</h1>
                <p className="dx-sub">Set <code className="mono">VITE_SUPABASE_URL</code> and <code className="mono">VITE_SUPABASE_KEY</code> in the Vercel environment variables, then redeploy.</p>
            </div>
        </div></div>
    );

    if (!authed) return (
        <div className="dx" data-theme={themeName}><div className="dx-center">
            <div className="dx-card">
                <div className="dx-spread" style={{ alignItems: "flex-start" }}>
                    <Brand sub="Admin" />
                    <button type="button" className="dx-icon-btn" aria-label={themeName === "dark" ? "Use light theme" : "Use dark theme"} onClick={toggleTheme}>
                        <Icon name={themeName === "dark" ? "sun" : "moon"} />
                    </button>
                </div>
                <h1 className="dx-title-sm">Sign in</h1>
                <p className="dx-sub" style={{ marginBottom: 20 }}>For the Delivagh team only.</p>
                <form className="dx-stack" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); if (!loggingIn) handleLogin(); }}>
                    <label className="dx-field"><span className="dx-label">Admin password</span>
                        <input className={"dx-input" + (pwError ? " is-invalid" : "")} type="password" autoComplete="current-password" autoFocus value={pwInput} onChange={e => setPwInput(e.target.value)} /></label>
                    {pwError && <p className="dx-msg is-error" role="alert">{pwError}</p>}
                    <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={loggingIn}>{loggingIn ? "Checking…" : "Sign in"}</button>
                </form>
            </div>
        </div></div>
    );

    return (
        <div className="dx" data-theme={themeName}>
            <div className="dx-shell">
                <aside className="dx-side" aria-label="Admin navigation">
                    <div className="dx-brand"><Brand sub="Admin" /></div>
                    <nav className="dx-nav">
                        {navGroups.map(group => (
                            <React.Fragment key={group.label}>
                                <div className="dx-nav-label">{group.label}</div>
                                {group.items.map(item => (
                                    <button key={item.id} type="button" className="dx-nav-item" onClick={() => go(item.id)}
                                        aria-current={activePage === item.id || (item.id === "businesses" && activePage === "botconfig") ? "page" : undefined}>
                                        <Icon name={item.icon} /><span>{item.label}</span>
                                        {item.badge > 0 && <span className="dx-count">{item.badge}</span>}
                                    </button>
                                ))}
                            </React.Fragment>
                        ))}
                    </nav>
                    <div className="dx-side-foot">
                        <button type="button" className="dx-nav-item" onClick={toggleTheme}><Icon name={themeName === "dark" ? "sun" : "moon"} /><span>{themeName === "dark" ? "Light theme" : "Dark theme"}</span></button>
                        <button type="button" className="dx-nav-item" onClick={() => { setAdminKey(""); setAuthed(false); }}><Icon name="logout" /><span>Sign out</span></button>
                    </div>
                </aside>

                <main className="dx-main">
                    <header className="dx-top">
                        <div className="dx-row" style={{ flexWrap: "nowrap", minWidth: 0 }}>
                            <div className="dx-show-phone dx-wordmark" style={{ fontSize: 22 }}>Delivagh<i>.</i></div>
                            <span className="dx-crumb dx-hide-phone">Admin / <strong>{pageNames[activePage] || "Overview"}</strong></span>
                        </div>
                        <div className="dx-top-actions">
                            <button type="button" className="dx-btn is-sm" onClick={resyncBotBusinesses} disabled={resyncingBot} title="Re-list every active shop in the bot's shop picker">
                                <Icon name="bot" size={15} />{resyncingBot ? "Syncing…" : <span className="dx-hide-phone">Resync bot shops</span>}
                            </button>
                            <button type="button" className="dx-icon-btn" aria-label="Reload data" onClick={() => { fetchAll(); checkHealth(); }}><Icon name="refresh" /></button>
                            <button type="button" className="dx-icon-btn dx-show-phone" aria-label={themeName === "dark" ? "Use light theme" : "Use dark theme"} onClick={toggleTheme}><Icon name={themeName === "dark" ? "sun" : "moon"} /></button>
                        </div>
                    </header>

                    <div className="dx-content">
                        {/* Phone navigation */}
                        <div className="dx-seg dx-show-phone" role="group" aria-label="Admin pages" style={{ marginBottom: 16, display: "flex" }}>
                            {allNav.map(item => (
                                <button key={item.id} type="button" aria-pressed={activePage === item.id} onClick={() => go(item.id)}>
                                    {item.label}{item.badge > 0 && <span className="dx-count">{item.badge}</span>}
                                </button>
                            ))}
                        </div>

                        {loadError && <p className="dx-msg is-error" role="alert" style={{ marginBottom: 16 }}>{loadError}</p>}
                        {saveMsg && activePage !== "botconfig" && (
                            <p className={"dx-msg " + (flashIsError ? "is-error" : "is-ok")} role="status" style={{ marginBottom: 16 }}>{saveMsg.replace(/ ✓$/, ".")}</p>
                        )}

                        {/* OVERVIEW */}
                        {activePage === "overview" && (
                            <div className="dx-stack" style={{ gap: 24 }}>
                                <div className="dx-page-head" style={{ marginBottom: 0 }}>
                                    <div>
                                        <p className="dx-crumb" style={{ margin: 0 }}>{new Date().toLocaleDateString("en-GH", { weekday: "long", day: "numeric", month: "long" })}</p>
                                        <h1 className="dx-title" style={{ marginTop: 6 }}>Overview</h1>
                                    </div>
                                </div>
                                {pending.length > 0 && (
                                    <div className="dx-panel dx-panel-body dx-spread" style={{ background: "var(--attn-soft)", borderColor: "var(--attn-line)" }}>
                                        <div>
                                            <strong>{pending.length} {pending.length === 1 ? "shop is" : "shops are"} waiting for approval</strong>
                                            <div className="dx-hint" style={{ color: "var(--ink-2)" }}>{pending.map(b => b.name).join(", ")}</div>
                                        </div>
                                        <button type="button" className="dx-btn" onClick={() => go("approvals")}>Review</button>
                                    </div>
                                )}
                                <div className="dx-kpis">
                                    <div className="dx-kpi"><p className="dx-kpi-label">Live shops</p><p className="dx-kpi-value">{active.length}</p><p className="dx-kpi-note">{businesses.length} signed up</p></div>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Orders today</p><p className="dx-kpi-value">{todayOrders.length}</p><p className="dx-kpi-note">{totals ? totals.orderCount + " in total" : orders.length + " in the last 500"}</p></div>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Plan income</p><p className="dx-kpi-value"><small>GHS</small>{money(planIncome)}</p><p className="dx-kpi-note">a month, from {active.length} live {active.length === 1 ? "shop" : "shops"}</p></div>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Fees on paid orders</p><p className="dx-kpi-value"><small>GHS</small>{money(feeIncome)}</p><p className="dx-kpi-note">of GHS {money(paidTotal)} paid, {ordersScope}</p></div>
                                </div>
                                <section className="dx-panel">
                                    <div className="dx-panel-head"><h2 className="dx-panel-title">AI assistant</h2><button type="button" className="dx-link" onClick={() => go("assistant")}>Manage</button></div>
                                    <div className="dx-ai-strip">
                                        <div><p className="dx-kpi-label">Smart assistant on</p><p className="dx-ai-num num">{agentShops.length}<small> of {businesses.length} shops</small></p></div>
                                        <div><p className="dx-kpi-label">Chats waiting for owners</p><p className={"dx-ai-num num" + (waitingChats ? " attn-text" : "")}>{waitingChats}</p></div>
                                        <div className="dx-ai-plans">
                                            <p className="dx-kpi-label">Shops by plan</p>
                                            <div className="dx-row" style={{ gap: 6 }}>
                                                {assistant.plans.map(pl => <span key={pl.id} className="dx-tag is-plain is-outline">{pl.name} <b className="num">{businesses.filter(b => b.plan === pl.id).length}</b></span>)}
                                                {assistant.plans.length === 0 && <span className="dx-hint">Loading…</span>}
                                            </div>
                                        </div>
                                    </div>
                                </section>
                                <div className="dx-grid-2">
                                    <section className="dx-panel">
                                        <div className="dx-panel-head"><h2 className="dx-panel-title">Latest orders</h2><span className="dx-hint">All shops</span></div>
                                        {orders.length === 0 ? <div className="dx-empty"><p>No orders yet.</p></div> : (
                                            <div className="dx-table-wrap">
                                                <table className="dx-table">
                                                    <thead><tr><th>Order</th><th>Shop</th><th className="is-right">GHS</th><th>Status</th></tr></thead>
                                                    <tbody>
                                                        {orders.slice(0, 8).map(o => (
                                                            <tr key={o.id}>
                                                                <td><div className="mono">{shortId(o.id)}</div><div className="dx-cell-sub num">{new Date(o.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div></td>
                                                                <td><div className="dx-cell-main truncate" style={{ maxWidth: 200 }}>{o.business_name}</div><div className="dx-cell-sub">{o.customer_name || phoneOf(o.customer_phone)}</div></td>
                                                                <td className="is-right dx-price">{money(o.total_amount)}</td>
                                                                <td>{orderTag(o)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </section>
                                    <section className="dx-panel">
                                        <div className="dx-panel-head"><h2 className="dx-panel-title">System</h2><button type="button" className="dx-link" onClick={() => go("health")}>Details</button></div>
                                        <div className="dx-list">
                                            {[["Backend API", health.backend], ["Database", health.supabase], ["WhatsApp bot", health.groq]].map(([label, st]) => (
                                                <div key={label} className="dx-list-row"><span style={{ flex: 1 }}>{label}</span>{health_(st)}</div>
                                            ))}
                                            <div className="dx-list-row"><span style={{ flex: 1 }}>Shops' own WhatsApp numbers</span>{waDisconnected.length
                                                ? <span className="dx-tag is-danger">{waDisconnected.length} disconnected</span>
                                                : <span className="dx-tag is-plain is-outline">{waConnected.length} connected</span>}</div>
                                            <div className="dx-list-row"><span style={{ flex: 1 }}>Website</span><span className={"dx-tag " + (siteActive ? "is-accent" : "is-danger")}>{siteActive ? "On" : "Off"}</span></div>
                                            <div className="dx-list-row"><span style={{ flex: 1 }}>Bot replies</span><span className={"dx-tag " + (botActive ? "is-accent" : "is-danger")}>{botActive ? "On" : "Off for everyone"}</span></div>
                                        </div>
                                        <div className="dx-panel-body" style={{ borderTop: "1px solid var(--line)", paddingTop: 12, paddingBottom: 14 }}>
                                            <p className="dx-hint">Last order {lastOrder ? `${new Date(lastOrder.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} at ${lastOrder.business_name}` : "— none yet"}</p>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        )}

                        {/* APPROVALS */}
                        {activePage === "approvals" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">Approvals</h1>
                                        <p className="dx-sub">New shops can't take orders until you approve them. Approving adds the shop to the bot and switches on its plan.</p>
                                    </div>
                                </div>
                                {setupBookings.length > 0 && (
                                    <section className="dx-panel" style={{ marginBottom: 20 }} aria-labelledby="dx-setup-title">
                                        <div className="dx-panel-head">
                                            <div>
                                                <p className="dx-panel-title" id="dx-setup-title">Set-up bookings <span className="dx-count">{setupBookings.length}</span></p>
                                                <p className="dx-hint">People who booked on the website. Message them, add their shop, then mark the booking done.</p>
                                            </div>
                                        </div>
                                        <div className="dx-table-wrap">
                                            <table className="dx-table">
                                                <thead><tr><th>Business</th><th>WhatsApp</th><th>Best time</th><th>Plan</th><th>Booked</th><th className="is-right">Actions</th></tr></thead>
                                                <tbody>
                                                    {setupBookings.map(b => (
                                                        <tr key={b.id}>
                                                            <td><div className="dx-cell-main">{b.business_name}</div><div className="dx-cell-sub">{b.name}</div></td>
                                                            <td className="num"><a className="dx-link" href={"https://wa.me/233" + String(b.phone).slice(1)} target="_blank" rel="noreferrer">{b.phone}</a></td>
                                                            <td>{b.preferred_day ? new Date(b.preferred_day + "T00:00:00Z").toLocaleDateString("en-GH", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "Any day"}<div className="dx-cell-sub">{b.preferred_time ? b.preferred_time.charAt(0).toUpperCase() + b.preferred_time.slice(1) : "Any time"}</div></td>
                                                            <td>{b.plan ? (planById[b.plan]?.name || b.plan) : "—"}</td>
                                                            <td className="num">{new Date(b.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                                                            <td className="is-right">
                                                                <div className="dx-row" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                                                                    <button type="button" className="dx-btn is-sm is-ghost" disabled={!!actionLoading[b.id]} onClick={() => finishSetupBooking(b)}>{actionLoading[b.id] ? "…" : "Done"}</button>
                                                                    <button type="button" className="dx-btn is-sm is-primary" onClick={() => openCreateVendorModal(b)}>Add shop</button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                )}
                                {pending.length === 0 ? (
                                    <div className="dx-panel dx-empty"><h3>No shops waiting</h3><p>{signups.length ? "Some people signed up but haven't finished. They're listed below." : "New sign-ups show up here."}</p></div>
                                ) : (
                                    <div className="dx-stack">
                                        {pending.map(biz => (
                                            <article key={biz.id} className="dx-panel">
                                                <div className="dx-panel-body dx-spread" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
                                                    <div className="dx-row" style={{ alignItems: "flex-start", gap: 14, flexWrap: "nowrap" }}>
                                                        <div className="dx-avatar" style={{ width: 44, height: 44, borderRadius: 12, fontSize: 18 }}>{shopInitial(biz.name)}</div>
                                                        <div>
                                                            <h2 className="dx-panel-title" style={{ fontSize: 16 }}>{biz.name}</h2>
                                                            <p className="dx-hint">Signed up {new Date(biz.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                                                            <dl className="dx-dl" style={{ marginTop: 12, gridTemplateColumns: "84px minmax(0,1fr)" }}>
                                                                {biz.owner_name && <><dt>Owner</dt><dd>{biz.owner_name}</dd></>}
                                                                <dt>Phone</dt><dd className="num">{biz.phone || "Not given"}</dd>
                                                                <dt>Email</dt><dd>{String(biz.email || "").includes("@") ? biz.email : "Not loaded"}</dd>
                                                                {biz.industry && <><dt>Shop type</dt><dd>{industryLabel(biz.industry)}</dd></>}
                                                                {biz.plan && <><dt>Plan</dt><dd>{planOf(biz) ? `${planOf(biz).name}, GHS ${planOf(biz).price_ghs}/month` : biz.plan}</dd></>}
                                                                {biz.bot_type && <><dt>Type</dt><dd style={{ textTransform: "capitalize" }}>{String(biz.bot_type).replace("_", " ")}</dd></>}
                                                            </dl>
                                                        </div>
                                                    </div>
                                                    <div className="dx-row">
                                                        <button type="button" className="dx-btn is-ghost" onClick={() => openBotConfig(biz)}>Bot settings</button>
                                                        <button type="button" className="dx-btn is-danger" onClick={() => rejectBusiness(biz.id)} disabled={!!actionLoading[biz.id]}>{actionLoading[biz.id] === "rejecting" ? "Rejecting…" : "Reject"}</button>
                                                        <button type="button" className="dx-btn is-primary" onClick={() => approveBusiness(biz.id)} disabled={!!actionLoading[biz.id]}>{actionLoading[biz.id] === "approving" ? "Approving…" : "Approve"}</button>
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}

                                {signups.length > 0 && (
                                    <section className="dx-panel" style={{ marginTop: 20 }} aria-labelledby="dx-signups-title">
                                        <div className="dx-panel-head">
                                            <div>
                                                <p className="dx-panel-title" id="dx-signups-title">Signed up, not finished <span className="dx-count">{signups.length}</span></p>
                                                <p className="dx-hint">They made a login but haven't confirmed their email or finished adding their shop, so there's no shop to approve yet. Approve confirms the email and puts the shop live with the details they typed.</p>
                                            </div>
                                        </div>
                                        <div className="dx-table-wrap">
                                            <table className="dx-table">
                                                <thead><tr><th>Login</th><th>Shop they typed</th><th>Plan</th><th>Signed up</th><th className="is-right">Actions</th></tr></thead>
                                                <tbody>
                                                    {signups.map(s => (
                                                        <tr key={s.id}>
                                                            <td><div className="dx-cell-main truncate">{s.email || "No email"}</div><div className="dx-cell-sub">{s.provider === "google" ? "Google" : "Email"} · {s.email_confirmed ? "email confirmed" : <span className="attn-text">email not confirmed</span>}</div></td>
                                                            <td>{s.business_name ? <><div className="dx-cell-main">{s.business_name}</div><div className="dx-cell-sub num">{s.phone || "No phone"}{s.industry ? " · " + industryLabel(s.industry) : ""}</div></> : <span className="dx-cell-sub">Not given yet</span>}</td>
                                                            <td>{s.plan ? (planById[s.plan]?.name || s.plan) : "—"}</td>
                                                            <td className="num">{new Date(s.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                                                            <td className="is-right">
                                                                <div className="dx-row" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                                                                    <button type="button" className="dx-btn is-sm is-ghost" disabled={!!actionLoading[s.id]} onClick={() => signupAction(s, "delete")}>{actionLoading[s.id] === "delete" ? "…" : "Delete"}</button>
                                                                    {(s.business_name || !s.email_confirmed) && <button type="button" className="dx-btn is-sm is-primary" disabled={!!actionLoading[s.id]} onClick={() => signupAction(s, "approve")}>{actionLoading[s.id] === "approve" ? "…" : s.business_name ? "Approve" : "Confirm email"}</button>}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                )}
                            </div>
                        )}

                        {/* SHOPS */}
                        {activePage === "businesses" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">Shops</h1>
                                        <p className="dx-sub">Every shop on Delivagh, its bot settings and payouts.</p>
                                    </div>
                                    <button type="button" className="dx-btn is-primary" onClick={() => openCreateVendorModal()}><Icon name="plus" size={16} />Add shop</button>
                                </div>
                                <div className="dx-seg" role="group" aria-label="Filter shops" style={{ marginBottom: 14 }}>
                                    {[["all", "All"], ["active", "Active"], ["pending", "Waiting"], ["suspended", "Suspended"], ["rejected", "Rejected"]].map(([id, label]) => (
                                        <button key={id} type="button" aria-pressed={bizFilter === id} onClick={() => setBizFilter(id)}>
                                            {label}<span className="num">{id === "all" ? businesses.length : businesses.filter(b => (b.status || "pending") === id).length}</span>
                                        </button>
                                    ))}
                                </div>
                                <div className="dx-panel">
                                    {shopsShown.length === 0 ? <div className="dx-empty"><p>No shops here.</p></div> : (
                                        <>
                                            <div className="dx-table-wrap dx-hide-phone">
                                                <table className="dx-table">
                                                    <thead><tr><th>Shop</th><th>Status</th><th className="is-right">Orders</th><th className="is-right">Paid (GHS)</th><th>Plan</th><th>Assistant</th><th>WhatsApp</th><th>Joined</th><th><span className="sr-only">Actions</span></th></tr></thead>
                                                    <tbody>
                                                        {shopsShown.map(biz => (
                                                            <tr key={biz.id}>
                                                                <td>
                                                                    <div className="dx-row" style={{ flexWrap: "nowrap", gap: 10 }}>
                                                                        <div className="dx-avatar">{shopInitial(biz.name)}</div>
                                                                        <div style={{ minWidth: 0 }}><div className="dx-cell-main truncate">{biz.name}</div><div className="dx-cell-sub truncate">{String(biz.email || "").includes("@") ? biz.email : phoneOf(biz.phone)}</div></div>
                                                                    </div>
                                                                </td>
                                                                <td>{statusTag(biz.status || "pending")}</td>
                                                                <td className="is-right num">{shopTotals(biz.name).orders}</td>
                                                                <td className="is-right dx-price">{money(bizRevenue(biz.name))}</td>
                                                                <td>{planOf(biz)?.name || biz.plan || "—"}</td>
                                                                <td>{engineTag(biz)}</td>
                                                                <td>{waTag(biz)}</td>
                                                                <td className="muted num nowrap">{dateOf(biz.created_at)}</td>
                                                                <td className="is-right">
                                                                    <div className="dx-row" style={{ justifyContent: "flex-end", flexWrap: "nowrap", gap: 4 }}>
                                                                        <button type="button" className="dx-btn is-sm is-ghost" onClick={() => openBotConfig(biz)}>Bot</button>
                                                                        <button type="button" className="dx-btn is-sm is-ghost" onClick={() => openPaymentConfig(biz)}>Payouts</button>
                                                                        {biz.status === "pending" && <button type="button" className="dx-btn is-sm is-primary" disabled={!!actionLoading[biz.id]} onClick={() => approveBusiness(biz.id)}>{actionLoading[biz.id] ? "…" : "Approve"}</button>}
                                                                        {biz.status === "active" && <button type="button" className="dx-btn is-sm" disabled={!!actionLoading[biz.id]} onClick={() => { if (window.confirm(`Suspend ${biz.name}? Customers won't be able to order from it.`)) suspendBusiness(biz.id, biz.status); }}>{actionLoading[biz.id] ? "…" : "Suspend"}</button>}
                                                                        {biz.status === "suspended" && <button type="button" className="dx-btn is-sm" disabled={!!actionLoading[biz.id]} onClick={() => suspendBusiness(biz.id, biz.status)}>{actionLoading[biz.id] ? "…" : "Reactivate"}</button>}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                            <div className="dx-list dx-show-phone">
                                                {shopsShown.map(biz => (
                                                    <div key={biz.id} className="dx-list-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
                                                        <div className="dx-spread">
                                                            <div className="dx-row" style={{ flexWrap: "nowrap", gap: 10, minWidth: 0 }}>
                                                                <div className="dx-avatar">{shopInitial(biz.name)}</div>
                                                                <div style={{ minWidth: 0 }}><div className="dx-cell-main truncate">{biz.name}</div><div className="dx-cell-sub">{shopTotals(biz.name).orders} orders · GHS {money(bizRevenue(biz.name))}</div></div>
                                                            </div>
                                                            {statusTag(biz.status || "pending")}
                                                        </div>
                                                        <div>{waTag(biz)}
                                                        </div>
                                                        <div className="dx-row" style={{ gap: 6 }}>
                                                            <button type="button" className="dx-btn is-sm" onClick={() => openBotConfig(biz)}>Bot</button>
                                                            <button type="button" className="dx-btn is-sm" onClick={() => openPaymentConfig(biz)}>Payouts</button>
                                                            {biz.status === "pending" && <button type="button" className="dx-btn is-sm is-primary" onClick={() => approveBusiness(biz.id)}>Approve</button>}
                                                            {biz.status === "active" && <button type="button" className="dx-btn is-sm" onClick={() => { if (window.confirm(`Suspend ${biz.name}?`)) suspendBusiness(biz.id, biz.status); }}>Suspend</button>}
                                                            {biz.status === "suspended" && <button type="button" className="dx-btn is-sm" onClick={() => suspendBusiness(biz.id, biz.status)}>Reactivate</button>}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* CUSTOMERS */}
                        {activePage === "customers" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">Customers</h1>
                                        <p className="dx-sub">{totals?.customerCount ?? registeredCustomers.length} people who signed up through the WhatsApp form.{(totals?.customerCount ?? 0) > registeredCustomers.length ? ` Showing the latest ${registeredCustomers.length}.` : ""}</p>
                                    </div>
                                </div>
                                <div className="dx-panel">
                                    {registeredCustomers.length === 0 ? (
                                        <div className="dx-empty"><h3>No sign-ups yet</h3><p>Customers appear here after they finish the WhatsApp sign-up form.</p></div>
                                    ) : (
                                        <div className="dx-table-wrap">
                                            <table className="dx-table" style={{ minWidth: 560 }}>
                                                <thead><tr><th>Name</th><th>WhatsApp</th><th>Email</th><th>Signed up</th></tr></thead>
                                                <tbody>
                                                    {registeredCustomers.map(c => (
                                                        <tr key={c.id || c.phone}>
                                                            <td className="dx-cell-main">{c.full_name || c.first_name || "—"}</td>
                                                            <td className="num">{phoneOf(c.phone)}</td>
                                                            <td className="muted">{c.email || "—"}</td>
                                                            <td className="muted num nowrap">{dateOf(c.registered_at)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* MESSAGE LOG */}
                        {activePage === "webhooks" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">Message log</h1>
                                        <p className="dx-sub">Live feed of messages customers send the bot, and what the bot did with each.</p>
                                    </div>
                                </div>
                                {webhookLogsError && <p className="dx-msg is-error" role="alert" style={{ marginBottom: 14 }}>{webhookLogsError}</p>}
                                <div className="dx-row" style={{ marginBottom: 14 }}>
                                    <input className="dx-input" style={{ maxWidth: 420 }} type="search" value={webhookFilter} onChange={e => setWebhookFilter(e.target.value)}
                                        placeholder="Search phone, shop, message or outcome" aria-label="Search the message log" />
                                    <span className="dx-hint num">{filteredWebhookLogs.length} {filteredWebhookLogs.length === 1 ? "message" : "messages"}</span>
                                </div>
                                <div className="dx-panel dx-table-wrap" style={{ maxHeight: "70vh" }}>
                                    <table className="dx-table" style={{ minWidth: 920 }}>
                                        <thead style={{ position: "sticky", top: 0, zIndex: 1 }}><tr><th>Time</th><th>Customer</th><th>Shop</th><th>Message</th><th>Outcome</th><th>Note or reply</th></tr></thead>
                                        <tbody>
                                            {filteredWebhookLogs.length === 0 && !webhookLogsError && (
                                                <tr><td colSpan={6}><div className="dx-empty" style={{ padding: 24 }}><p>No messages yet.</p></div></td></tr>
                                            )}
                                            {filteredWebhookLogs.map(row => {
                                                const note = row.skip_reason || row.error_message || row.reply_preview || "—";
                                                return (
                                                    <tr key={row.id} style={{ verticalAlign: "top" }}>
                                                        <td className="muted num nowrap">{row.created_at ? new Date(row.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) : "—"}</td>
                                                        <td className="num nowrap">{phoneOf(row.customer_phone) || "—"}{row.source && <div className="dx-cell-sub">{row.source}</div>}</td>
                                                        <td className="muted">{row.business_name || "—"}</td>
                                                        <td style={{ maxWidth: 280 }} title={row.body || ""}><div style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{row.body || "—"}</div></td>
                                                        <td>{outcomeTag(row.outcome)}</td>
                                                        <td className="muted" style={{ maxWidth: 320 }} title={note}><div style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{note}</div></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* SYSTEM HEALTH */}
                        {activePage === "health" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">System health</h1>
                                        <p className="dx-sub">Checked every minute while this page is on screen.</p>
                                    </div>
                                    <button type="button" className="dx-btn" onClick={checkHealth}><Icon name="refresh" size={16} />Check now</button>
                                </div>
                                <div className="dx-stack" style={{ gap: 20 }}>
                                    <section className="dx-panel dx-list">
                                        {[
                                            { label: "Backend API", sub: "api.delivagh.app", status: health.backend, detail: health.backend === "ok" ? "Responding" : "Not reachable" },
                                            { label: "Database", sub: "Supabase", status: health.supabase, detail: health.supabase === "ok" ? "Queries working" : "Connection failed" },
                                            { label: "WhatsApp bot", sub: "Webhook route and Meta settings", status: health.groq, detail: health.groq === "ok" ? "Responding, Meta settings present" : "Unreachable, or Meta settings missing" },
                                        ].map(s => (
                                            <div key={s.label} className="dx-list-row" style={{ padding: "16px 18px" }}>
                                                <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600 }}>{s.label}</div><div className="dx-cell-sub">{s.sub} · {s.detail}</div></div>
                                                {health_(s.status)}
                                            </div>
                                        ))}
                                        <div className="dx-list-row" style={{ padding: "16px 18px" }}>
                                            <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>WhatsApp delivery</div><div className="dx-cell-sub">Meta's own status isn't visible from here. Check Meta Business Manager if messages stop arriving.</div></div>
                                            <a className="dx-btn is-sm is-ghost" href="https://business.facebook.com/" target="_blank" rel="noopener noreferrer"><Icon name="external" size={15} />Open</a>
                                        </div>
                                    </section>
                                    <section className="dx-panel">
                                        <div className="dx-panel-head"><h2 className="dx-panel-title">Shops' own WhatsApp numbers</h2><span className="dx-hint num">{waConnected.length} connected · {waAccounts.length - waConnected.length} disconnected</span></div>
                                        {waAccounts.length === 0 ? <div className="dx-empty"><p>No shop has connected its own number yet. They all use the shared Delivagh number.</p></div> : (
                                            <div className="dx-table-wrap">
                                                <table className="dx-table" style={{ minWidth: 720 }}>
                                                    <thead><tr><th>Shop</th><th>Number</th><th>Status</th><th>Since</th><th>Reason</th></tr></thead>
                                                    <tbody>
                                                        {waAccounts.map(a => (
                                                            <tr key={a.business_name}>
                                                                <td className="dx-cell-main">{a.business_name}{a.verified_name && <div className="dx-cell-sub">{a.verified_name}</div>}</td>
                                                                <td className="num nowrap">{a.display_phone_number || "—"}{a.coexistence && <div className="dx-cell-sub">Also on the Business app</div>}</td>
                                                                <td>{a.status === "connected" ? <span className="dx-tag is-accent">Connected</span> : <span className="dx-tag">Disconnected</span>}</td>
                                                                <td className="muted num nowrap">{dateOf(a.status === "connected" ? a.connected_at : a.disconnected_at)}</td>
                                                                <td className={a.last_error ? "danger-text" : "faint"} style={{ maxWidth: 320 }} title={a.last_error || ""}>{a.last_error || (a.status === "connected" ? "None" : "—")}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </section>
                                    <section className="dx-panel">
                                        <div className="dx-panel-head"><h2 className="dx-panel-title">Latest orders</h2><span className="dx-hint num">{orders.length} loaded · {businesses.length} shops</span></div>
                                        <div className="dx-table-wrap">
                                            <table className="dx-table">
                                                <thead><tr><th>Order</th><th>Shop</th><th>Customer</th><th className="is-right">GHS</th><th>Status</th><th>Time</th></tr></thead>
                                                <tbody>
                                                    {orders.slice(0, 10).map(o => (
                                                        <tr key={o.id}>
                                                            <td className="mono">{shortId(o.id)}</td>
                                                            <td className="dx-cell-main">{o.business_name}</td>
                                                            <td className="muted num">{phoneOf(o.customer_phone)}</td>
                                                            <td className="is-right dx-price">{money(o.total_amount)}</td>
                                                            <td>{orderTag(o)}</td>
                                                            <td className="muted num nowrap">{new Date(o.created_at).toLocaleString("en-GH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        )}

                        {/* ANALYTICS */}
                        {activePage === "analytics" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">Analytics</h1>
                                        <p className="dx-sub">{totals ? `Based on all ${totals.orderCount} orders.` : "Based on the latest 500 orders. Totals over all orders are still loading."}</p>
                                    </div>
                                </div>
                                <div className="dx-kpis" style={{ "--cols": 3, marginBottom: 20 }}>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Paid order value</p><p className="dx-kpi-value"><small>GHS</small>{money(paidTotal)}</p></div>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Delivagh fees</p><p className="dx-kpi-value"><small>GHS</small>{money(feeIncome)}</p><p className="dx-kpi-note">Each shop's fee on paid orders (3% unless changed)</p></div>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Average order</p><p className="dx-kpi-value"><small>GHS</small>{money(avgOrder)}</p></div>
                                </div>
                                <section className="dx-panel">
                                    <div className="dx-panel-head"><h2 className="dx-panel-title">By shop</h2></div>
                                    <div className="dx-table-wrap">
                                        <table className="dx-table" style={{ minWidth: 760 }}>
                                            <thead><tr><th>Shop</th><th className="is-right">Orders</th><th className="is-right">Today</th><th className="is-right">Delivered</th><th className="is-right">Waiting</th><th className="is-right">Paid (GHS)</th><th className="is-right">Fees (GHS)</th></tr></thead>
                                            <tbody>
                                                {businesses.map(biz => {
                                                    const t = shopTotals(biz.name);
                                                    return (
                                                        <tr key={biz.id}>
                                                            <td><div className="dx-cell-main">{biz.name}</div><div className="dx-cell-sub">{statusTag(biz.status || "pending")}</div></td>
                                                            <td className="is-right num">{t.orders}</td>
                                                            <td className="is-right num">{t.today}</td>
                                                            <td className="is-right num">{t.delivered}</td>
                                                            <td className={"is-right num" + (t.waiting ? " attn-text" : "")}>{t.waiting}</td>
                                                            <td className="is-right dx-price">{money(bizRevenue(biz.name))}</td>
                                                            <td className="is-right dx-price">{money(bizFee(biz.name))}</td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            </div>
                        )}

                        {/* PAYOUTS */}
                        {activePage === "payments" && (
                            <div>
                                {!selectedBiz ? (
                                    <>
                                        <div className="dx-page-head">
                                            <div>
                                                <h1 className="dx-title">Payouts</h1>
                                                <p className="dx-sub">MoMo payments land in the Delivagh Kora account. Pay each shop its share yourself, using these figures. {totals ? "Counts all paid orders." : "Still loading totals over all orders: these figures only count the latest 500 for now."}</p>
                                            </div>
                                        </div>
                                        <div className="dx-panel dx-table-wrap">
                                            <table className="dx-table" style={{ minWidth: 640 }}>
                                                <thead><tr><th>Shop</th><th className="is-right">MoMo held</th><th className="is-right">Delivagh fee</th><th className="is-right">To pay the shop</th><th><span className="sr-only">Open</span></th></tr></thead>
                                                <tbody>
                                                    {businesses.filter(b => b.status !== "rejected").map(b => {
                                                        const p = bizPayout(b.name);
                                                        return (
                                                            <tr key={b.id} className="is-clickable" onClick={() => openPaymentConfig(b)}>
                                                                <td className="dx-cell-main">{b.name}</td>
                                                                <td className="is-right dx-price">{money(p.momo)}</td>
                                                                <td className="is-right num muted">{money(p.fee)}</td>
                                                                <td className={"is-right dx-price" + (p.owed < 0 ? " danger-text" : "")}>{p.owed < 0 ? "−" : ""}{money(Math.abs(p.owed))}</td>
                                                                <td className="is-right faint"><Icon name="chevronRight" size={16} /></td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
                                ) : (() => {
                                    const p = bizPayout(selectedBiz.name);
                                    return (
                                        <>
                                            <div className="dx-page-head">
                                                <div>
                                                    <button type="button" className="dx-link dx-row" style={{ gap: 4, marginBottom: 8 }} onClick={() => { setSelectedBiz(null); setPaymentMsg(""); }}><Icon name="chevronLeft" size={15} />All payouts</button>
                                                    <h1 className="dx-title">{selectedBiz.name}</h1>
                                                    <p className="dx-sub">{totals ? "All paid orders so far." : "Latest 500 orders only, totals still loading."}</p>
                                                </div>
                                            </div>
                                            <div className="dx-kpis" style={{ marginBottom: 24 }}>
                                                <div className="dx-kpi"><p className="dx-kpi-label">MoMo held by Delivagh</p><p className="dx-kpi-value"><small>GHS</small>{money(p.momo)}</p><p className="dx-kpi-note">In the Kora account</p></div>
                                                <div className="dx-kpi"><p className="dx-kpi-label">Cash taken by the shop</p><p className="dx-kpi-value"><small>GHS</small>{money(p.cash)}</p><p className="dx-kpi-note">Already with them</p></div>
                                                <div className="dx-kpi"><p className="dx-kpi-label">Delivagh fee</p><p className="dx-kpi-value"><small>GHS</small>{money(p.fee)}</p><p className="dx-kpi-note">{feePct(selectedBiz)}% of all paid orders, MoMo and cash</p></div>
                                                <div className={"dx-kpi" + (p.owed < 0 ? " is-attn" : "")}><p className="dx-kpi-label">{p.owed >= 0 ? "To pay the shop" : "Shop owes Delivagh"}</p><p className="dx-kpi-value"><small>GHS</small>{money(Math.abs(p.owed))}</p><p className="dx-kpi-note">MoMo held minus the fee</p></div>
                                            </div>
                                            <section className="dx-setting-group" style={{ paddingTop: 0, borderTop: 0 }}>
                                                <div><h2>Fee</h2><p>What Delivagh keeps from each paid order of this shop. 3% unless you change it.</p></div>
                                                <form className="dx-setting-fields" onSubmit={e => { e.preventDefault(); savePaymentConfig(); }}>
                                                    <label className="dx-field" style={{ maxWidth: 220 }}><span className="dx-label">Fee on paid orders (%)</span>
                                                        <input className="dx-input num" type="number" min="0" max="20" step="0.5" value={feeInput} onChange={e => setFeeInput(e.target.value)} /></label>
                                                    {paymentMsg && <p className={"dx-msg " + (paymentMsg.startsWith("Could not") ? "is-error" : "is-ok")} role="status">{paymentMsg}</p>}
                                                    <button type="submit" className="dx-btn is-primary" style={{ alignSelf: "flex-start" }} disabled={paymentSaving}>{paymentSaving ? "Saving…" : "Save fee"}</button>
                                                </form>
                                            </section>
                                        </>
                                    );
                                })()}
                            </div>
                        )}

                        {/* BOT SETTINGS (per shop) */}
                        {activePage === "botconfig" && selectedBiz && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <button type="button" className="dx-link dx-row" style={{ gap: 4, marginBottom: 8 }} onClick={() => go("businesses")}><Icon name="chevronLeft" size={15} />Shops</button>
                                        <h1 className="dx-title">{selectedBiz.name}</h1>
                                        <p className="dx-sub">What this shop's WhatsApp bot knows and how it talks.</p>
                                    </div>
                                </div>
                                <form className="dx-settings" onSubmit={e => { e.preventDefault(); saveBotConfig(); }}>
                                    <section className="dx-setting-group">
                                        <div><h2>Kind of shop</h2><p>Changes how the bot words things, e.g. "being prepared" or "being packed".</p></div>
                                        <div className="dx-setting-fields">
                                            <div role="radiogroup" aria-label="Kind of shop" className="dx-choice-grid">
                                                {[
                                                    { id: "food", label: "Restaurant", desc: "Meals, delivery or pickup" },
                                                    { id: "food_fast", label: "Fast food", desc: "Quick orders, combos" },
                                                    { id: "chop_bar", label: "Chop bar", desc: "Local dishes, daily specials" },
                                                    { id: "bakery", label: "Bakery", desc: "Bread, cakes, pre-orders" },
                                                    { id: "grocery", label: "Groceries", desc: "Shopping lists, sizes" },
                                                    { id: "retail", label: "Shop", desc: "Clothes, phones, beauty" },
                                                ].map(type => (
                                                    <button key={type.id} type="button" role="radio" aria-checked={(botConfig.bot_type || "food") === type.id} className="dx-choice"
                                                        onClick={() => setBotConfig(c => ({ ...c, bot_type: type.id }))}>
                                                        <strong>{type.label}</strong><span>{type.desc}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </section>
                                    <section className="dx-setting-group">
                                        <div><h2>Voice</h2><p>How the bot introduces itself and sounds.</p></div>
                                        <div className="dx-setting-fields">
                                            <label className="dx-field"><span className="dx-label">Bot name</span>
                                                <input className="dx-input" value={botConfig.bot_name || ""} onChange={e => setBotConfig(c => ({ ...c, bot_name: e.target.value }))} placeholder="e.g. Esi" /></label>
                                            <label className="dx-field"><span className="dx-label">Tone</span>
                                                <textarea className="dx-textarea" rows={2} value={botConfig.bot_persona || ""} onChange={e => setBotConfig(c => ({ ...c, bot_persona: e.target.value }))} placeholder="e.g. Warm and motherly, like a friendly Ghanaian auntie." /></label>
                                            <label className="dx-field"><span className="dx-label">Welcome message</span>
                                                <textarea className="dx-textarea" rows={2} value={botConfig.bot_greeting || ""} onChange={e => setBotConfig(c => ({ ...c, bot_greeting: e.target.value }))} placeholder={`e.g. Welcome to ${selectedBiz?.name}! What can I get you?`} /></label>
                                        </div>
                                    </section>
                                    <section className="dx-setting-group">
                                        <div><h2>What the bot knows</h2><p>The bot only states facts written here or on the menu. Anything else, it tells the customer the shop will confirm.</p></div>
                                        <div className="dx-setting-fields">
                                            <label className="dx-field"><span className="dx-label">Location and pickup</span>
                                                <input className="dx-input" value={botConfig.bot_location || ""} onChange={e => setBotConfig(c => ({ ...c, bot_location: e.target.value }))} placeholder="e.g. Behind the Engineering Block, UMaT" /></label>
                                            <label className="dx-field"><span className="dx-label">Delivery areas</span>
                                                <input className="dx-input" value={botConfig.delivery_zones || ""} onChange={e => setBotConfig(c => ({ ...c, delivery_zones: e.target.value }))} placeholder="e.g. East Legon, Madina, Osu" />
                                                <span className="dx-hint">For anywhere not listed, the bot says the shop will confirm.</span></label>
                                            <label className="dx-field"><span className="dx-label">Special instructions</span>
                                                <textarea className="dx-textarea" rows={3} value={botConfig.bot_special_instructions || ""} onChange={e => setBotConfig(c => ({ ...c, bot_special_instructions: e.target.value }))} placeholder="e.g. Closed on Sundays. Ask campus customers for their hall and room number." /></label>
                                            <label className="dx-field"><span className="dx-label">Rules the bot must follow</span>
                                                <input className="dx-input" value={botConfig.bot_boundaries || ""} onChange={e => setBotConfig(c => ({ ...c, bot_boundaries: e.target.value }))} placeholder="e.g. Only talk about our food. Never mention other shops." /></label>
                                            <label className="dx-field"><span className="dx-label">Extra information <span className="faint" style={{ fontWeight: 400 }}>(optional)</span></span>
                                                <textarea className="dx-textarea" rows={4} value={botConfig.business_context || ""} onChange={e => setBotConfig(c => ({ ...c, business_context: e.target.value }))} placeholder="Anything else, e.g. 'We cater for events. Large orders need a day's notice.'" /></label>
                                        </div>
                                    </section>
                                    <section className="dx-setting-group">
                                        <div><h2>Orders</h2><p>Limits the bot checks at checkout.</p></div>
                                        <div className="dx-setting-fields">
                                            <label className="dx-field" style={{ maxWidth: 220 }}><span className="dx-label">Minimum order (GHS)</span>
                                                <input className="dx-input num" type="number" min="0" step="1" value={botConfig.min_order_amount || ""} onChange={e => setBotConfig(c => ({ ...c, min_order_amount: e.target.value }))} placeholder="0" />
                                                <span className="dx-hint">0 means no minimum.</span></label>
                                        </div>
                                    </section>
                                    <div className="dx-savebar">
                                        <span className={saveMsg ? (flashIsError ? "danger-text" : "accent-text") : "dx-hint"} role="status" style={{ fontSize: 13, fontWeight: saveMsg ? 550 : 400 }}>
                                            {saveMsg ? saveMsg.replace("Saved!", "Saved. The bot uses the new settings from the next message.") : "Changes apply to the bot's next reply."}
                                        </span>
                                        <button type="submit" className="dx-btn is-primary" disabled={saving}>{saving ? "Saving…" : "Save bot settings"}</button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {/* BOT SWITCH */}
                        {activePage === "assistant" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">AI assistant</h1>
                                        <p className="dx-sub">Each shop's plan, kind of shop and whether the smart assistant answers its customers. If the Claude key is ever missing, shops fall back to the classic bot.</p>
                                    </div>
                                </div>
                                <div className="dx-kpis" style={{ marginBottom: 20 }}>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Smart assistant on</p><p className="dx-kpi-value">{agentShops.length}</p><p className="dx-kpi-note">of {businesses.length} shops</p></div>
                                    <div className="dx-kpi"><p className="dx-kpi-label">Chats waiting</p><p className={"dx-kpi-value" + (waitingChats ? " attn-text" : "")}>{waitingChats}</p><p className="dx-kpi-note">handed to owners, not answered</p></div>
                                    {assistant.usageByShop
                                        ? <div className="dx-kpi"><p className="dx-kpi-label">Near or over a limit</p><p className={"dx-kpi-value" + (nearLimit.length ? " attn-text" : "")}>{nearLimit.length}</p><p className="dx-kpi-note truncate">{nearLimit.length ? nearLimit.map(b => b.name).join(", ") : "live shops, this plan month"}</p></div>
                                        : <div className="dx-kpi"><p className="dx-kpi-label">Plan income</p><p className="dx-kpi-value"><small>GHS</small>{money(planIncome)}</p><p className="dx-kpi-note">a month, live shops</p></div>}
                                    <div className="dx-kpi"><p className="dx-kpi-label">Fees on paid orders</p><p className="dx-kpi-value"><small>GHS</small>{money(feeIncome)}</p><p className="dx-kpi-note">{ordersScope}</p></div>
                                </div>
                                <div className="dx-panel">
                                    {businesses.length === 0 ? <div className="dx-empty"><p>No shops yet.</p></div> : (
                                        <div className="dx-table-wrap">
                                            <table className="dx-table">
                                                <thead><tr><th>Shop</th><th>Kind of shop</th><th>Plan</th><th>Used this plan month</th><th>Answered by</th><th className="is-right">Waiting</th><th><span className="sr-only">Actions</span></th></tr></thead>
                                                <tbody>
                                                    {businesses.map(biz => {
                                                        const w = assistant.waitingByShop[biz.name] || 0;
                                                        return (
                                                            <tr key={biz.id}>
                                                                <td><div className="dx-row" style={{ flexWrap: "nowrap", gap: 10 }}><div className="dx-avatar">{shopInitial(biz.name)}</div><div style={{ minWidth: 0 }}><div className="dx-cell-main truncate">{biz.name}</div><div className="dx-cell-sub">{statusTag(biz.status || "pending")}</div></div></div></td>
                                                                <td>{industryLabel(biz.industry)}</td>
                                                                <td style={{ whiteSpace: "nowrap" }}>{planOf(biz)?.name || biz.plan || "—"}<div className="dx-cell-sub num">{planOf(biz) ? `GHS ${planOf(biz).price_ghs} + ` : ""}{feePct(biz)}%</div></td>
                                                                <td>{usageOf(biz).length ? <><Usage rows={usageOf(biz)} short />{resetDay(assistant.usageByShop?.[biz.name]) && <p className="dx-hint">Starts again {resetDay(assistant.usageByShop[biz.name])}</p>}</> : <span className="faint">—</span>}</td>
                                                                <td>{engineTag(biz)}</td>
                                                                <td className="is-right">{w ? <span className="dx-count">{w}</span> : <span className="faint num">0</span>}</td>
                                                                <td className="is-right"><button type="button" className="dx-btn is-sm" onClick={() => { setShopError(""); setEditShop({ name: biz.name, plan: biz.plan || "starter", ai_engine: biz.ai_engine || "legacy", industry: biz.industry || "restaurant", transaction_fee_pct: feePct(biz) }); }}>Change</button></td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activePage === "botcontrol" && (
                            <div>
                                <div className="dx-page-head">
                                    <div>
                                        <h1 className="dx-title">Switches</h1>
                                        <p className="dx-sub">Turn the website or the WhatsApp bot off for everyone at once. Use them for maintenance or an emergency. They work separately.</p>
                                    </div>
                                </div>
                                <section className="dx-stack" style={{ maxWidth: 640, gap: 14, marginBottom: 32 }} aria-labelledby="dx-site-switch">
                                    <h2 className="dx-title-sm" id="dx-site-switch" style={{ margin: 0 }}>Website</h2>
                                    <div className="dx-panel dx-panel-body dx-spread" style={siteActive ? undefined : { background: "var(--danger-soft)", borderColor: "var(--danger-line)" }}>
                                        <div>
                                            <strong style={{ fontSize: 16 }}>{siteActive ? "The website is on" : "The website is off"}</strong>
                                            <p className="dx-hint" style={{ marginTop: 2 }}>{siteActive ? "Homepage, sign-up, sign-in and shop dashboards are open." : "Visitors and shop owners see the message below. This page, Privacy and Terms stay up."}</p>
                                        </div>
                                        <button type="button" role="switch" aria-checked={siteActive} aria-label="Website on" className="dx-switch" disabled={siteSaving} onClick={() => saveSiteSwitch(!siteActive)} />
                                    </div>
                                    <label className="dx-field"><span className="dx-label">Message while the website is off</span>
                                        <textarea className="dx-textarea" rows={2} maxLength={500} placeholder="The Delivagh website is down for a short while. Please check back later." value={siteMessage} onChange={e => setSiteMessage(e.target.value)} /></label>
                                    <div className="dx-row">
                                        <button type="button" className="dx-btn" disabled={siteSaving} onClick={() => saveSiteSwitch(siteActive)}>{siteSaving ? "Saving…" : "Save message"}</button>
                                        {siteSaved && <span className={(siteSaved.startsWith("Couldn't") ? "danger-text" : "accent-text") + " dx-row"} style={{ gap: 4, fontSize: 13, fontWeight: 550 }} role="status">{siteSaved}</span>}
                                    </div>
                                </section>
                                <h2 className="dx-title-sm" style={{ margin: "0 0 14px" }}>WhatsApp bot</h2>
                                <form className="dx-stack" style={{ maxWidth: 640, gap: 18 }} onSubmit={e => {
                                    e.preventDefault();
                                    if (!botActive && !window.confirm("Turn the bot off for every shop? Customers will only get the offline message.")) return;
                                    saveBotSwitch();
                                }}>
                                    <div className={"dx-panel dx-panel-body dx-spread"} style={botActive ? undefined : { background: "var(--danger-soft)", borderColor: "var(--danger-line)" }}>
                                        <div>
                                            <strong style={{ fontSize: 16 }}>{botActive ? "The bot is replying to customers" : "The bot is off for everyone"}</strong>
                                            <p className="dx-hint" style={{ marginTop: 2 }}>{botActive ? "Switch off and save to send the offline message instead." : "Customers get the offline message below."}</p>
                                        </div>
                                        <button type="button" role="switch" aria-checked={botActive} aria-label="Bot replies" className="dx-switch" onClick={() => setBotActive(v => !v)} />
                                    </div>
                                    <label className="dx-field"><span className="dx-label">Offline message</span>
                                        <textarea className="dx-textarea" rows={3} value={botOfflineMessage} onChange={e => setBotOfflineMessage(e.target.value)} /></label>
                                    <div className="dx-chat" aria-label="Preview"><div className="dx-bubble">{botOfflineMessage || <span className="faint">Offline message</span>}<small>now</small></div></div>
                                    <div className="dx-row">
                                        <button type="submit" className="dx-btn is-primary" disabled={botSwitchLoading}>{botSwitchLoading ? "Saving…" : "Save"}</button>
                                        {botSwitchSaved && (botSwitchSaved === "Saved"
                                            ? <span className="accent-text dx-row" style={{ gap: 4, fontSize: 13, fontWeight: 550 }} role="status"><Icon name="check" size={15} />Saved</span>
                                            : <span className="danger-text" style={{ fontSize: 13, fontWeight: 550 }} role="alert">{botSwitchSaved}</span>)}
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {editShop && (
                <div className="dx-overlay" onClick={e => { if (e.target === e.currentTarget) setEditShop(null); }}>
                    <form className="dx-sheet" role="dialog" aria-modal="true" aria-label={"AI assistant for " + editShop.name} onSubmit={saveShopAssistant}>
                        <div className="dx-sheet-head">
                            <h2 className="dx-title-sm" style={{ margin: 0 }}>{editShop.name}</h2>
                            <button type="button" className="dx-icon-btn" aria-label="Close" onClick={() => setEditShop(null)}><Icon name="close" /></button>
                        </div>
                        <div className="dx-sheet-body dx-stack" style={{ gap: 14 }}>
                            <div className="dx-field"><span className="dx-label">Answered by</span>
                                <div className="dx-seg" role="radiogroup" aria-label="Answered by" style={{ alignSelf: "flex-start" }}>
                                    <button type="button" role="radio" aria-checked={editShop.ai_engine === "agent"} aria-pressed={editShop.ai_engine === "agent"} onClick={() => setEditShop({ ...editShop, ai_engine: "agent" })}>Smart assistant</button>
                                    <button type="button" role="radio" aria-checked={editShop.ai_engine !== "agent"} aria-pressed={editShop.ai_engine !== "agent"} onClick={() => setEditShop({ ...editShop, ai_engine: "legacy" })}>Classic bot</button>
                                </div></div>
                            <label className="dx-field"><span className="dx-label">Plan</span>
                                <select className="dx-select" value={editShop.plan} onChange={e => setEditShop({ ...editShop, plan: e.target.value })}>
                                    {assistant.plans.map(pl => <option key={pl.id} value={pl.id}>{pl.name}, GHS {money(pl.price_ghs)} a month</option>)}
                                </select>
                                <span className="dx-hint">{planById[editShop.plan]?.description || ""}</span></label>
                            <label className="dx-field"><span className="dx-label">Kind of shop</span>
                                <select className="dx-select" value={editShop.industry} onChange={e => setEditShop({ ...editShop, industry: e.target.value })}>
                                    {assistant.industries.map(i => <option key={i.id} value={i.id}>{industryLabel(i.id)}</option>)}
                                </select></label>
                            <label className="dx-field"><span className="dx-label">Fee on paid orders (%)</span>
                                <input className="dx-input num" type="number" min="0" max="20" step="0.5" value={editShop.transaction_fee_pct} onChange={e => setEditShop({ ...editShop, transaction_fee_pct: e.target.value })} /></label>
                            {shopError && <p className="dx-msg is-error" role="alert">{shopError}</p>}
                        </div>
                        <div className="dx-sheet-foot">
                            <button type="button" className="dx-btn" onClick={() => setEditShop(null)}>Cancel</button>
                            <button type="submit" className="dx-btn is-primary" disabled={shopSaving}>{shopSaving ? "Saving…" : "Save"}</button>
                        </div>
                    </form>
                </div>
            )}

            {showCreateVendorModal && (
                <div className="dx-overlay" onClick={closeCreateVendorModal}>
                    <form className="dx-sheet" role="dialog" aria-modal="true" aria-label="Add a shop" onClick={e => e.stopPropagation()} onSubmit={createVendor}>
                        <div className="dx-sheet-head">
                            <div>
                                <h2 className="dx-title-sm">Add a shop</h2>
                                <p className="dx-sub" style={{ marginTop: 4 }}>Creates the owner's login and the shop together.</p>
                            </div>
                            <button type="button" className="dx-icon-btn" aria-label="Close" onClick={closeCreateVendorModal}><Icon name="close" /></button>
                        </div>
                        <div className="dx-sheet-body">
                            <label className="dx-field"><span className="dx-label">Shop name</span>
                                <input className="dx-input" required value={vendorForm.businessName} onChange={e => setVendorForm(p => ({ ...p, businessName: e.target.value }))} placeholder="e.g. Auntie Esi's Kitchen" /></label>
                            <label className="dx-field"><span className="dx-label">Owner's full name</span>
                                <input className="dx-input" required value={vendorForm.ownerName} onChange={e => setVendorForm(p => ({ ...p, ownerName: e.target.value }))} placeholder="e.g. Esi Quansah" /></label>
                            <div className="dx-form-grid">
                                <label className="dx-field"><span className="dx-label">Email</span>
                                    <input className="dx-input" type="email" required value={vendorForm.email} onChange={e => setVendorForm(p => ({ ...p, email: e.target.value }))} placeholder="owner@example.com" /></label>
                                <label className="dx-field"><span className="dx-label">WhatsApp number</span>
                                    <input className="dx-input num" type="tel" required value={vendorForm.phone} onChange={e => setVendorForm(p => ({ ...p, phone: e.target.value }))} placeholder="024 123 4567" /></label>
                            </div>
                            <div className="dx-field">
                                <label className="dx-label" htmlFor="vendor-pw">Temporary password</label>
                                <div className="dx-row" style={{ flexWrap: "nowrap" }}>
                                    <input id="vendor-pw" className="dx-input mono" value={vendorForm.password} onChange={e => setVendorForm(p => ({ ...p, password: e.target.value }))} />
                                    <button type="button" className="dx-btn" onClick={() => setVendorForm(p => ({ ...p, password: randomPassword() }))}>New</button>
                                </div>
                                <span className="dx-hint">Send it to the owner privately. They can change it in Settings.</span>
                            </div>
                            {createVendorErr && <p className="dx-msg is-error" role="alert">{createVendorErr}</p>}
                            {createVendorMsg && <p className="dx-msg is-ok" role="status">Shop created.</p>}
                        </div>
                        <div className="dx-sheet-foot">
                            <button type="button" className="dx-btn" onClick={closeCreateVendorModal} disabled={creatingVendor}>Cancel</button>
                            <button type="submit" className="dx-btn is-primary" disabled={creatingVendor}>{creatingVendor ? "Creating…" : "Create shop"}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
