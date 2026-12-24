// Bookings: appointments customers booked through the assistant (fittings,
// tests, hair, ...). A two-week day strip with a count per day, and that day's
// agenda. After booking calendars that mark open and busy days.
import React, { useEffect, useState, useCallback } from "react";
import { vendorApi, localPhone, timeOf, dayKey } from "./vendorApi";
import { pollWhileVisible } from "../poll";

const STATUS = {
    booked: { label: "Booked", tag: "is-accent" },
    done: { label: "Done", tag: "is-plain" },
    no_show: { label: "No-show", tag: "is-attn" },
    cancelled: { label: "Cancelled", tag: "is-danger" },
};

export default function Bookings({ notify }) {
    const [bookings, setBookings] = useState(null);
    const [day, setDay] = useState(dayKey(Date.now()));
    const [busy, setBusy] = useState(null);

    const load = useCallback(async () => {
        try {
            const { bookings } = await vendorApi("/bookings?from=" + dayKey(Date.now()) + "&days=14");
            setBookings(bookings);
        } catch (e) {
            notify?.("Could not load bookings: " + e.message, "error");
            setBookings(b => b || []);
        }
    }, [notify]);
    useEffect(() => { load(); return pollWhileVisible(load, 60000); }, [load]);

    async function setStatus(b, status) {
        if (status === "cancelled" && !window.confirm(`Cancel ${b.customer_name || "this customer"}'s ${b.service_name}? They get a WhatsApp message.`)) return;
        setBusy(b.id);
        try {
            const r = await vendorApi("/bookings/" + b.id + "/status", { method: "POST", body: { status } });
            notify?.(status === "cancelled" ? (r.notified ? "Cancelled, customer told on WhatsApp" : "Cancelled, but the WhatsApp message failed") : "Booking updated", r.notified === false && status === "cancelled" ? "error" : "success");
            await load();
        } catch (e) {
            notify?.(e.message, "error");
        } finally {
            setBusy(null);
        }
    }

    const days = Array.from({ length: 14 }, (_, i) => dayKey(Date.now() + i * 86400000));
    const active = (bookings || []).filter(b => b.status !== "cancelled");
    const countOn = d => active.filter(b => dayKey(b.starts_at) === d).length;
    const list = (bookings || []).filter(b => dayKey(b.starts_at) === day);
    const nextUp = active.find(b => b.status === "booked" && new Date(b.starts_at) > new Date());

    return (
        <div>
            <div className="dx-page-head">
                <div>
                    <h1 className="dx-title">Bookings</h1>
                    <p className="dx-sub">Appointments customers booked on WhatsApp. They get a reminder 2 hours before.</p>
                </div>
            </div>

            <div className="dx-kpis" style={{ "--cols": 3, marginBottom: 20 }}>
                <div className="dx-kpi"><p className="dx-kpi-label">Today</p><p className="dx-kpi-value">{countOn(days[0])}</p></div>
                <div className="dx-kpi"><p className="dx-kpi-label">Next 14 days</p><p className="dx-kpi-value">{active.length}</p></div>
                <div className="dx-kpi"><p className="dx-kpi-label">Next up</p>
                    <p className="dx-kpi-value" style={{ fontSize: 20 }}>{nextUp ? timeOf(nextUp.starts_at) : "–"}</p>
                    <p className="dx-kpi-note truncate">{nextUp ? `${nextUp.customer_name || localPhone(nextUp.customer_phone)}, ${new Date(nextUp.starts_at).toLocaleDateString("en-GH", { weekday: "short", day: "numeric", timeZone: "UTC" })}` : "Nothing booked"}</p></div>
            </div>

            <div className="dx-days" role="tablist" aria-label="Pick a day">
                {days.map((d, i) => {
                    const date = new Date(d + "T00:00:00Z");
                    const n = countOn(d);
                    return (
                        <button key={d} type="button" role="tab" aria-selected={day === d} className="dx-day" onClick={() => setDay(d)}>
                            <span className="dx-day-wd">{i === 0 ? "Today" : date.toLocaleDateString("en-GH", { weekday: "short", timeZone: "UTC" })}</span>
                            <span className="dx-day-n num">{date.getUTCDate()}</span>
                            <span className={"dx-day-dot" + (n ? " is-on" : "")} aria-label={n + " bookings"}>{n || ""}</span>
                        </button>
                    );
                })}
            </div>

            <div className="dx-panel">
                <div className="dx-panel-head">
                    <p className="dx-panel-title">{new Date(day + "T00:00:00Z").toLocaleDateString("en-GH", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</p>
                    <span className="dx-cell-sub">{list.length} {list.length === 1 ? "booking" : "bookings"}</span>
                </div>
                {bookings === null ? (
                    <div className="dx-stack" style={{ padding: 16, gap: 8 }}>{[0, 1, 2].map(i => <div key={i} className="dx-skel" style={{ height: 56 }} />)}</div>
                ) : list.length === 0 ? (
                    <div className="dx-empty"><h3>Free day</h3><p>When a customer books through WhatsApp, it shows up here and you get a message.</p></div>
                ) : (
                    <ol className="dx-agenda">
                        {list.map(b => (
                            <li key={b.id} className={"dx-agenda-row" + (b.status === "cancelled" ? " is-cancelled" : "")}>
                                <div className="dx-agenda-time num">{timeOf(b.starts_at)}<small>{b.duration_minutes} min</small></div>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div className="dx-cell-main">{b.service_name}</div>
                                    <div className="dx-cell-sub">{b.customer_name || "Customer"}, <span className="num">{localPhone(b.customer_phone)}</span>{b.notes ? ", " + b.notes : ""}</div>
                                </div>
                                <span className={"dx-tag " + (STATUS[b.status]?.tag || "")}>{STATUS[b.status]?.label || b.status}</span>
                                {b.status === "booked" && (
                                    <div className="dx-row" style={{ flexWrap: "nowrap" }}>
                                        <button type="button" className="dx-btn is-sm" disabled={busy === b.id} onClick={() => setStatus(b, "done")}>Done</button>
                                        <button type="button" className="dx-btn is-sm is-ghost dx-hide-phone" disabled={busy === b.id} onClick={() => setStatus(b, "no_show")}>No-show</button>
                                        <button type="button" className="dx-btn is-sm is-danger" disabled={busy === b.id} onClick={() => setStatus(b, "cancelled")}>Cancel</button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </div>
    );
}
