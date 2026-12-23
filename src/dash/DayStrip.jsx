// Today as a strip of cloth: one column for each hour, one block for each order.
// Threads are the hours still to come. Tap a block to open its order.
import React, { useState } from "react";

const TONE = { pending: "is-new", confirmed: "is-active", preparing: "is-active", ready: "is-active", delivered: "is-done", rejected: "is-off", cancelled: "is-off" };
const hourLabel = h => (h % 12 || 12) + (h < 12 ? "am" : "pm");

export default function DayStrip({ orders, openHour, closeHour, nameOf, labelOf, money, onOpen }) {
    const [tip, setTip] = useState(null);
    const now = new Date();
    const hours = orders.map(o => new Date(o.created_at).getHours());
    const from = Math.min(openHour, now.getHours(), ...hours);
    const to = Math.max(closeHour > openHour ? closeHour - 1 : 23, now.getHours(), ...hours);
    const cols = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const byHour = new Map(cols.map(h => [h, []]));
    [...orders].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach(o => byHour.get(new Date(o.created_at).getHours())?.push(o));
    const tallest = Math.max(3, ...[...byHour.values()].map(l => l.length));
    const rows = Math.min(tallest, 7);
    const needle = ((now.getHours() + now.getMinutes() / 60 - from) / cols.length) * 100;
    const every = cols.length > 12 ? 2 : 1;

    return (
        <div className="day" style={{ "--cols": cols.length, "--rows": rows }}>
            <div className="day-grid">
                {cols.map((h, c) => {
                    const list = byHour.get(h);
                    const extra = list.length - rows;
                    return (
                        <div key={h} className={"day-col" + (h > now.getHours() ? " is-later" : "")}>
                            {(extra > 0 ? list.slice(extra) : list).map((o, i) => (
                                <button key={o.id} type="button" className={"day-block " + (TONE[o.status] || "is-off")} style={{ "--d": c * 28 + i * 45 + "ms" }}
                                    aria-label={`${nameOf(o)}, GHS ${money(o.total_amount)}, ${labelOf(o)}`} onClick={() => onOpen(o)}
                                    onPointerEnter={e => { if (e.pointerType === "mouse") setTip({ o, c }); }} onPointerLeave={() => setTip(null)}
                                    onFocus={() => setTip({ o, c })} onBlur={() => setTip(null)} />
                            ))}
                        </div>
                    );
                })}
                <span className="day-now" style={{ left: needle + "%" }} aria-hidden="true" />
                {tip && (
                    <div className={"day-tip" + (tip.c > cols.length / 2 ? " is-left" : "")} style={{ left: ((tip.c + 0.5) / cols.length) * 100 + "%" }} aria-hidden="true">
                        <strong>{nameOf(tip.o)}</strong>
                        <span className="num">GHS {money(tip.o.total_amount)}</span>
                        <span>{labelOf(tip.o)}, {new Date(tip.o.created_at).toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                )}
            </div>
            <div className="day-hours num" aria-hidden="true">
                {cols.map((h, i) => <span key={h} className={h === now.getHours() ? "is-now" : ""}>{h === now.getHours() || (i % every === 0 && (every === 1 || Math.abs(h - now.getHours()) > 1)) ? hourLabel(h) : ""}</span>)}
            </div>
            <div className="day-key">
                <span><i className="is-new" />New</span><span><i className="is-active" />In progress</span><span><i className="is-done" />Delivered</span><span><i className="is-off" />Cancelled</span>
            </div>
        </div>
    );
}
