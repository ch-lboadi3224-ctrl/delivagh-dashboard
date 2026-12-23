// Sales above the line, spending below it, one pair of bars for each day.
// The entries list under the chart holds the same numbers as a table.
import React, { useState } from "react";
import { ghs } from "../pages/vendorApi";

export default function MoneyChart({ from, to, entries }) {
    const [on, setOn] = useState(null);
    const days = [];
    const last = new Date(Math.min(new Date(to + "T00:00:00Z") - 1, new Date()));   // `to` is the day after the period
    for (let d = new Date(from + "T00:00:00Z"); d <= last && days.length < 32; d.setUTCDate(d.getUTCDate() + 1)) {
        days.push({ key: d.toISOString().slice(0, 10), sale: 0, exp: 0 });
    }
    const at = new Map(days.map(d => [d.key, d]));
    entries.forEach(e => { const d = at.get(String(e.entry_date).slice(0, 10)); if (d) d[e.kind === "sale" ? "sale" : "exp"] += parseFloat(e.amount) || 0; });
    // The server sends at most 500 entries; a longer period would draw short bars.
    if (days.length < 2 || entries.length === 0 || entries.length >= 500) return null;
    const up = Math.max(...days.map(d => d.sale)), down = Math.max(...days.map(d => d.exp));
    const span = up + down || 1;
    const name = d => new Date(d.key + "T00:00:00Z").toLocaleDateString("en-GH", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    const every = Math.ceil(days.length / 8);
    const cur = days.find(d => d.key === on);
    return (
        <section className="dx-panel mchart" aria-label="Sales and spending by day">
            <div className="dx-panel-head">
                <h2 className="dx-panel-title">Day by day</h2>
                <p className="mchart-read num">
                    {cur && <b>{name(cur)}</b>}
                    <span><i className="is-sale" />{cur ? "Sales " + ghs(cur.sale) : "Sales"}</span>
                    <span><i className="is-exp" />{cur ? "Spent " + ghs(cur.exp) : "Spent"}</span>
                </p>
            </div>
            <div className="mchart-plot" style={{ "--up": up / span, "--n": days.length }} onPointerLeave={() => setOn(null)}>
                {days.map((d, i) => (
                    <button key={d.key} type="button" className={"mchart-day" + (on === d.key ? " is-on" : "")} aria-label={`${name(d)}: sales ${ghs(d.sale)}, spent ${ghs(d.exp)}`}
                        onPointerEnter={() => setOn(d.key)} onFocus={() => setOn(d.key)} onClick={() => setOn(d.key)} style={{ "--d": i * 18 + "ms" }}>
                        <i className="is-sale" style={{ height: (d.sale / span) * 100 + "%" }} />
                        <i className="is-exp" style={{ height: (d.exp / span) * 100 + "%" }} />
                    </button>
                ))}
            </div>
            <div className="mchart-days num" style={{ "--n": days.length }} aria-hidden="true">
                {days.map((d, i) => <span key={d.key}>{i % every === 0 ? parseInt(d.key.slice(8), 10) : ""}</span>)}
            </div>
        </section>
    );
}
