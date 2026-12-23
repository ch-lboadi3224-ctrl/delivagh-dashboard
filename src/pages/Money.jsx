// Money: sales, expenses, Delivagh fees and profit, with the entries behind them.
// Paid orders are recorded as sales automatically; expenses come from here or
// from WhatsApp ("I bought gas for 150"). After payment summary cards: one big
// number, a split bar of where the money went, then the list.
import React, { useEffect, useState, useCallback } from "react";
import Icon from "../ui/Icon";
import { vendorApi, ghs } from "./vendorApi";
import Ticker from "../ui/Ticker";
import MoneyChart from "../dash/MoneyChart";

const PERIODS = [
    { id: "today", label: "Today" },
    { id: "yesterday", label: "Yesterday" },
    { id: "this_week", label: "This week" },
    { id: "this_month", label: "This month" },
];
const CATEGORIES = ["stock", "gas", "transport", "salary", "rent", "packaging", "airtime", "other"];

export default function Money({ notify }) {
    const [period, setPeriod] = useState("this_month");
    const [data, setData] = useState(null);
    const [adding, setAdding] = useState(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try { setData(await vendorApi("/money?period=" + period)); }
        catch (e) { notify?.("Could not load money: " + e.message, "error"); }
    }, [period, notify]);
    useEffect(() => { setData(null); load(); }, [load]);

    async function addExpense(e) {
        e.preventDefault();
        setSaving(true);
        try {
            await vendorApi("/money/expense", { method: "POST", body: adding });
            notify?.("Expense saved", "success");
            setAdding(null);
            await load();
        } catch (err) {
            notify?.(err.message, "error");
        } finally {
            setSaving(false);
        }
    }
    async function remove(entry) {
        if (!window.confirm(`Delete the ${ghs(entry.amount)} ${entry.category} expense?`)) return;
        try { await vendorApi("/money/" + entry.id, { method: "DELETE" }); await load(); }
        catch (err) { notify?.(err.message, "error"); }
    }

    const s = data?.summary;
    const total = s ? Math.max(s.sales, s.expenses + s.fees, 0.01) : 1;
    const pct = n => Math.max(0, Math.min(100, (n / total) * 100)) + "%";

    return (
        <div>
            <div className="dx-page-head">
                <div>
                    <h1 className="dx-title">Money</h1>
                    <p className="dx-sub">Paid orders are counted as sales automatically. Add what you spend so profit is real.</p>
                </div>
                <button type="button" className="dx-btn is-primary" onClick={() => setAdding({ amount: "", category: "stock", description: "" })}><Icon name="plus" size={16} />Add expense</button>
            </div>

            <div className="dx-seg" role="radiogroup" aria-label="Period" style={{ marginBottom: 16 }}>
                {PERIODS.map(p => <button key={p.id} type="button" role="radio" aria-checked={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</button>)}
            </div>

            <section className="dx-panel dx-profit" aria-label="Summary">
                {!s ? <div className="dx-skel" style={{ height: 120 }} /> : (
                    <>
                        <p className="dx-kpi-label">Profit</p>
                        <p className={"dx-profit-value num" + (s.profit < 0 ? " is-neg" : "")}><small>GHS</small><Ticker value={s.profit} /></p>
                        <div className="dx-split" aria-hidden="true">
                            <span className="is-exp" style={{ width: pct(s.expenses) }} />
                            <span className="is-fee" style={{ width: pct(s.fees) }} />
                            <span className="is-profit" style={{ width: pct(Math.max(s.profit, 0)) }} />
                        </div>
                        <dl className="dx-split-legend">
                            <div><dt>Sales</dt><dd className="num">{ghs(s.sales)}</dd><dd className="dx-cell-sub">{s.paid_or_delivered} paid of {s.orders} orders</dd></div>
                            <div><dt><i className="is-exp" />Expenses</dt><dd className="num">{ghs(s.expenses)}</dd></div>
                            <div><dt><i className="is-fee" />Delivagh fees</dt><dd className="num">{ghs(s.fees)}</dd></div>
                            <div><dt><i className="is-profit" />Profit</dt><dd className="num">{ghs(s.profit)}</dd></div>
                        </dl>
                    </>
                )}
            </section>

            {data && <MoneyChart key={period} from={data.from} to={data.to} entries={data.entries} />}

            <div className="dx-panel" style={{ marginTop: 20 }}>
                <div className="dx-panel-head"><p className="dx-panel-title">Entries</p><span className="dx-cell-sub">{data ? `${data.from} to ${data.to}` : ""}</span></div>
                {!data ? <div className="dx-skel" style={{ height: 80, margin: 16 }} /> : data.entries.length === 0 ? (
                    <div className="dx-empty"><h3>Nothing recorded</h3><p>Sales appear when orders are paid. Tell your assistant on WhatsApp "I bought stock for 200" or add an expense here.</p></div>
                ) : (
                    <ul className="dx-ledger">
                        {data.entries.map(e => (
                            <li key={e.id} className="dx-ledger-row">
                                <span className={"dx-ledger-kind " + (e.kind === "sale" ? "is-sale" : "is-exp")}>{e.kind === "sale" ? "Sale" : e.category}</span>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div className="dx-ledger-what">{e.description || (e.kind === "sale" ? "Order" : "Expense")}</div>
                                    <div className="dx-cell-sub"><span className="dx-show-phone dx-ledger-cat">{e.kind === "sale" ? "Sale" : e.category}, </span>{new Date(e.entry_date + "T00:00:00Z").toLocaleDateString("en-GH", { day: "numeric", month: "short", timeZone: "UTC" })}{e.source === "whatsapp" ? ", from WhatsApp" : e.source === "auto" ? ", automatic" : ""}</div>
                                </div>
                                <span className={"dx-price num" + (e.kind === "expense" ? " is-neg" : "")}>{e.kind === "expense" ? "−" : "+"}{ghs(e.amount)}</span>
                                {e.kind === "expense"
                                    ? <button type="button" className="dx-icon-btn" aria-label="Delete expense" onClick={() => remove(e)}><Icon name="trash" size={16} /></button>
                                    : <span className="dx-hide-phone" style={{ width: 36 }} />}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {adding && (
                <div className="dx-overlay" onClick={e => { if (e.target === e.currentTarget) setAdding(null); }}>
                    <form className="dx-sheet" role="dialog" aria-modal="true" aria-label="Add expense" onSubmit={addExpense}>
                        <div className="dx-sheet-head">
                            <h2 className="dx-title-sm" style={{ margin: 0 }}>Add expense</h2>
                            <button type="button" className="dx-icon-btn" aria-label="Close" onClick={() => setAdding(null)}><Icon name="close" /></button>
                        </div>
                        <div className="dx-sheet-body">
                            <label className="dx-field"><span className="dx-label">Amount (GHS)</span>
                                <input className="dx-input num" inputMode="decimal" autoFocus value={adding.amount} onChange={e => setAdding({ ...adding, amount: e.target.value })} placeholder="150" /></label>
                            <div className="dx-field"><span className="dx-label">What for</span>
                                <div className="dx-row">{CATEGORIES.map(c => (
                                    <button key={c} type="button" className="dx-chip" aria-pressed={adding.category === c} onClick={() => setAdding({ ...adding, category: c })}>{c}</button>
                                ))}</div></div>
                            <label className="dx-field"><span className="dx-label">Note <span className="faint">(optional)</span></span>
                                <input className="dx-input" value={adding.description} maxLength={300} onChange={e => setAdding({ ...adding, description: e.target.value })} placeholder="Gas refill at Shell, Adum" /></label>
                        </div>
                        <div className="dx-sheet-foot">
                            <button type="button" className="dx-btn" onClick={() => setAdding(null)}>Cancel</button>
                            <button type="submit" className="dx-btn is-primary" disabled={saving || !(parseFloat(adding.amount) > 0)}>{saving ? "Saving…" : "Save expense"}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
