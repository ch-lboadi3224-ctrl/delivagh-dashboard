// How much of a plan's monthly limits a shop has used. Used by the admin page and
// the owner's AI assistant page. Shows nothing until the server sends the counts.
import React from "react";

const n = v => v.toLocaleString("en-GH");
const STATE = { "is-close": "close to the limit", "is-over": "limit reached" };

export default function Usage({ rows, short = false }) {
    return (
        <ul className="dx-usage">
            {rows.map(r => (
                <li key={r.kind} className={r.state}>
                    <span className="dx-usage-top"><span>{short ? r.shortLabel : r.label}</span><span className="num"><b>{n(r.used)}</b> of {n(r.limit)}</span></span>
                    <span className="dx-usage-track" aria-hidden="true"><i style={{ width: Math.min(100, r.used / r.limit * 100) + "%" }} /></span>
                    {r.state && <span className="dx-usage-state">{STATE[r.state]}</span>}
                </li>
            ))}
        </ul>
    );
}
