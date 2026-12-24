// AI assistant settings: which engine answers customers, what kind of shop it
// is, which number gets "a customer needs you" alerts, and the plan.
import React, { useEffect, useState, useCallback } from "react";
import Icon from "../ui/Icon";
import { vendorApi, localPhone } from "./vendorApi";
import WhatsAppNumber from "./WhatsAppNumber";
import Usage from "../ui/Usage";
import { planUsage, resetDay } from "../ui/planUsage";

const MODULE_LABELS = { sales: "Orders and payments", support: "Customer questions", bookings: "Bookings", bookkeeping: "Money and expenses", marketing: "Follow-ups and broadcasts" };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export default function Assistant({ notify }) {
    const [data, setData] = useState(null);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const d = await vendorApi("/assistant");
            setData(d);
            const b = d.businesses[0];
            if (b) setForm({ business_name: b.name, ai_engine: b.ai_engine || "legacy", industry: b.industry || "general", owner_phone: b.owner_phone ? localPhone(b.owner_phone) : "", description: b.description || "" });
        } catch (e) {
            notify?.("Could not load assistant settings: " + e.message, "error");
            setData(d => d || { businesses: [], plans: [], industries: [] });
        }
    }, [notify]);
    useEffect(() => { load(); }, [load]);

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        try {
            await vendorApi("/assistant", { method: "POST", body: form });
            notify?.("Assistant settings saved", "success");
            await load();
        } catch (err) {
            notify?.(err.message, "error");
        } finally {
            setSaving(false);
        }
    }

    if (!data) return <div className="dx-skel" style={{ height: 320 }} />;
    const biz = data.businesses[0];
    if (!biz || !form) return <div className="dx-panel"><div className="dx-empty"><h3>No shop found</h3><p>Finish setting up your shop first.</p></div></div>;
    const plan = data.plans.find(p => p.id === biz.plan);
    const used = planUsage(plan, data.usage?.[biz.name]);
    const again = resetDay(data.usage?.[biz.name]);
    const set = (k, v) => setForm({ ...form, [k]: v });
    const isAgent = form.ai_engine === "agent";

    return (
        <form onSubmit={save}>
            <div className="dx-page-head">
                <div>
                    <h1 className="dx-title">AI assistant</h1>
                    <p className="dx-sub">How your assistant talks to customers on WhatsApp, and when it calls you in.</p>
                </div>
            </div>

            <div className="dx-assist">
                <div className="dx-stack" style={{ gap: 20 }}>
                    <WhatsAppNumber businessName={biz.name} notify={notify} />

                    <section className="dx-panel">
                        <div className="dx-panel-head"><p className="dx-panel-title">Who answers customers</p></div>
                        <div className="dx-panel-body">
                            <div className="dx-choice-grid" role="radiogroup" aria-label="Assistant engine">
                                <button type="button" role="radio" aria-checked={isAgent} className="dx-engine" onClick={() => set("ai_engine", "agent")}>
                                    <span className="dx-engine-icon"><Icon name="sparkle" size={20} /></span>
                                    <strong>Smart assistant</strong>
                                    <span>Chats naturally in English and Pidgin, answers questions, takes orders and bookings, and hands tricky chats to you.</span>
                                </button>
                                <button type="button" role="radio" aria-checked={!isAgent} className="dx-engine" onClick={() => set("ai_engine", "legacy")}>
                                    <span className="dx-engine-icon"><Icon name="bot" size={20} /></span>
                                    <strong>Classic order bot</strong>
                                    <span>The menu-and-buttons ordering flow you have today. Predictable, but it can't answer other questions.</span>
                                </button>
                            </div>
                        </div>
                    </section>

                    <section className="dx-panel">
                        <div className="dx-panel-head"><p className="dx-panel-title">About your shop</p></div>
                        <div className="dx-panel-body dx-stack" style={{ gap: 14 }}>
                            <label className="dx-field"><span className="dx-label">Kind of shop</span>
                                <select className="dx-select" value={form.industry} onChange={e => set("industry", e.target.value)}>
                                    {data.industries.map(i => <option key={i.id} value={i.id}>{cap(i.label)}</option>)}
                                </select>
                                <span className="dx-hint">Changes how the assistant talks and what it asks, for example sizes for a boutique or prescriptions for a pharmacy.</span></label>
                            <label className="dx-field"><span className="dx-label">What customers should know</span>
                                <textarea className="dx-textarea" rows={3} maxLength={600} value={form.description} onChange={e => set("description", e.target.value)} placeholder="Family-run chop bar in Adum since 2009. Known for jollof and banku with tilapia." />
                                <span className="dx-hint">{form.description.length}/600. The assistant uses this when customers ask about you.</span></label>
                            <label className="dx-field"><span className="dx-label">Your WhatsApp number for alerts</span>
                                <input className="dx-input num" inputMode="tel" value={form.owner_phone} onChange={e => set("owner_phone", e.target.value)} placeholder="024XXXXXXX" />
                                <span className="dx-hint">When a customer needs a person, the Delivagh number messages you here. You can also send it "sales today" or "I bought gas for 150".</span></label>
                        </div>
                    </section>
                </div>

                <aside className="dx-panel dx-plan" aria-label="Your plan">
                    <p className="dx-kpi-label">Your plan</p>
                    <p className="dx-plan-name">{plan ? plan.name : "No plan yet"}</p>
                    {plan && <p className="dx-plan-price num">GHS {Number(plan.price_ghs).toLocaleString()}<small>/month</small></p>}
                    <p className="dx-cell-sub">+ {Number(biz.transaction_fee_pct ?? 3)}% on paid orders</p>
                    {used.length > 0 && <>
                        <Usage rows={used} />
                        <p className="dx-hint" style={{ marginTop: 10 }}>Used this plan month.{again && ` The count starts again on ${again}.`} Nothing stops at the limit.</p>
                    </>}
                    <ul className="dx-plan-mods">
                        {Object.keys(MODULE_LABELS).map(m => {
                            const on = !!(biz.modules || plan?.modules || {})[m];
                            return <li key={m} className={on ? "is-on" : ""}><Icon name={on ? "check" : "close"} size={14} />{MODULE_LABELS[m]}</li>;
                        })}
                    </ul>
                    <p className="dx-hint">To change plan, message Delivagh support.</p>
                </aside>
            </div>

            <div className="dx-row" style={{ justifyContent: "flex-end", marginTop: 20 }}>
                <button type="submit" className="dx-btn is-primary" disabled={saving}>{saving ? "Saving…" : "Save assistant settings"}</button>
            </div>
        </form>
    );
}
