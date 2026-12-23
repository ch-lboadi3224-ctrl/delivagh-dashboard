import React, { useEffect, useRef, useState } from "react";

import { SHOP_NAME_KEY } from "../plans";

const AWNING = ["#ffc21a", "#ff4a35", "#0e9355", "#fff4d6", "#2743d9"];

const STEPS = [
    ["Tell it about your shop", "Pick your kind of shop, add what you sell with prices, and write answers to the questions you get every day."],
    ["Share your WhatsApp link", "Put it on your status, Instagram or flyers. Customers tap it and start chatting with your assistant."],
    ["Step in only when needed", "Orders, bookings and payments arrive in your dashboard. You get a WhatsApp message when a customer needs you."],
];

// Setting up, shown as a kiosk that gets its sign, its link and its lights.
// The visitor can paint their own shop name; sign-up starts with it filled in.
export default function Kiosk() {
    const [name, setName] = useState("");
    const [stage, setStage] = useState(0);
    const ref = useRef(null);
    useEffect(() => {
        const io = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            [1, 2, 3].forEach(n => setTimeout(() => setStage(n), 250 + (n - 1) * 900));
        }, { threshold: 0.45 });
        io.observe(ref.current);
        return () => io.disconnect();
    }, []);
    const change = v => {
        setName(v);
        try { v.trim() ? localStorage.setItem(SHOP_NAME_KEY, v.trim()) : localStorage.removeItem(SHOP_NAME_KEY); } catch { /* private mode */ }
    };
    const sign = name.trim() || "Your shop here";
    return (
        <div className="st-kiosk-grid">
            <div>
                <h2 className="st-h2">Open in an afternoon, not a month</h2>
                <p className="st-owner-lede">No website to build and nothing for customers to install. If you can use WhatsApp, you can use Delivagh.</p>
                <ol className="st-how">
                    {STEPS.map(([t, p], i) => (
                        <li key={t} className={stage > i ? "is-on" : ""}><h3>{t}</h3><p>{p}</p></li>
                    ))}
                </ol>
            </div>
            <div className={"st-kiosk is-stage-" + stage} ref={ref}>
                <svg viewBox="0 0 560 470" role="img" aria-label={"A kiosk with the sign " + sign}>
                    <rect className="k-ground" x="0" y="440" width="560" height="30" />
                    <rect className="k-wall" x="70" y="120" width="420" height="322" />
                    {Array.from({ length: 13 }, (_, i) => <path key={i} className="k-ridge" d={`M${102 + i * 30} 120V442`} />)}
                    <rect className="k-window" x="104" y="216" width="236" height="136" />
                    <g className="k-goods">
                        <path d="M104 290h236" /><rect x="118" y="262" width="22" height="28" fill="#ff4a35" /><rect x="146" y="252" width="16" height="38" fill="#2743d9" /><rect x="168" y="266" width="30" height="24" fill="#fff4d6" />
                        <circle cx="222" cy="278" r="12" fill="#0e9355" /><circle cx="246" cy="278" r="12" fill="#ffc21a" /><rect x="268" y="248" width="18" height="42" fill="#fff4d6" /><rect x="292" y="260" width="34" height="30" fill="#ff4a35" />
                    </g>
                    <rect className="k-counter" x="92" y="352" width="260" height="16" />
                    <rect className="k-door" x="372" y="216" width="92" height="226" />
                    <g className="k-poster">
                        <rect x="386" y="242" width="64" height="86" rx="3" fill="#fff" />
                        <path d="M404 262h28a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5h-17l-8 7v-7h-3a5 5 0 0 1-5-5v-14a5 5 0 0 1 5-5z" fill="#0e9355" />
                        <path d="M398 304h40M404 313h28" stroke="#0a3325" strokeWidth="4" />
                    </g>
                    <g className="k-awning">
                        {Array.from({ length: 12 }, (_, i) => <path key={i} style={{ "--i": i }} fill={AWNING[i % 5]} d={`M${58 + i * 37} 176h37l0 26q-18.5 18 -37 0z`} />)}
                    </g>
                    <g className="k-sign">
                        <rect x="52" y="66" width="456" height="96" fill="#0a3325" />
                        <rect x="60" y="74" width="440" height="80" fill="none" stroke="#ffc21a" strokeWidth="3" />
                    </g>
                    <circle className="k-bulb" cx="222" cy="226" r="7" />
                    <path className="k-light" d="M222 226 L112 352 H332 Z" />
                    <foreignObject x="66" y="80" width="428" height="68">
                        <div className="k-name" key={sign.length > 18 ? "s" : "l"} style={{ fontSize: Math.min(46, 720 / Math.max(10, sign.length)) }}>{sign}</div>
                    </foreignObject>
                </svg>
                <label className="st-kiosk-input">
                    <span>What's your shop called?</span>
                    <input className="dx-input" value={name} maxLength={32} onChange={e => change(e.target.value)} placeholder="Auntie Esi's Kitchen" autoComplete="off" />
                </label>
            </div>
        </div>
    );
}
