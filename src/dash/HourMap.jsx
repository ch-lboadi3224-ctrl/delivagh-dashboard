// When customers order: a weekday by hour grid. Darker means more orders.
import React, { useState } from "react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const hourLabel = h => (h % 12 || 12) + (h < 12 ? "am" : "pm");

export default function HourMap({ orders }) {
    const [on, setOn] = useState(null);
    const count = {};
    orders.forEach(o => {
        const d = new Date(o.created_at);
        const k = ((d.getDay() + 6) % 7) + "-" + d.getHours();
        count[k] = (count[k] || 0) + 1;
    });
    const keys = Object.keys(count);
    if (keys.length === 0) return <p className="dx-hint">Your busy hours show up after your first orders.</p>;
    const hrs = keys.map(k => +k.split("-")[1]);
    const from = Math.min(8, ...hrs), to = Math.max(20, ...hrs);
    const cols = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const max = Math.max(...Object.values(count));
    const top = keys.reduce((a, b) => (count[b] > count[a] ? b : a));
    const say = k => { const [d, h] = k.split("-").map(Number); const n = count[k] || 0; return `${DAYS[d]} ${hourLabel(h)}: ${n} ${n === 1 ? "order" : "orders"}`; };
    return (
        <div className="hmap" onPointerLeave={() => setOn(null)}>
            <p className="hmap-read num" aria-live="off">{on ? say(on) : max > 1 ? "Busiest is " + say(top) : "Point at a block to see its orders"}</p>
            <div className="hmap-grid" style={{ "--cols": cols.length }} role="img" aria-label={"Orders by day and hour. Busiest is " + say(top)}>
                {DAYS.map((d, r) => (
                    <React.Fragment key={d}>
                        <span className="hmap-day">{d.slice(0, 3)}</span>
                        {cols.map(h => {
                            const k = r + "-" + h; const n = count[k] || 0;
                            return <i key={h} className={on === k ? "is-on" : ""} style={{ "--v": n ? 25 + (n / max) * 75 : 0, "--d": (r + h - from) * 14 + "ms" }} onPointerEnter={() => setOn(k)} onClick={() => setOn(k)} />;
                        })}
                    </React.Fragment>
                ))}
                <span />
                {cols.map((h, i) => <span key={h} className="hmap-hour num">{i % 3 === 0 ? hourLabel(h) : ""}</span>)}
            </div>
        </div>
    );
}
