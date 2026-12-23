import React, { useEffect, useRef, useState } from "react";
import { PhoneHead, Typing } from "./HeroChat";
import Ticker from "../ui/Ticker";

// Made-up shop day. The answers add up: profit = sales - 3% fee - spending.
const START = { sales: 1860, spent: 310 };
const fee = START.sales * 0.03;
const ASKS = [
    { id: "sales", text: "How much did we sell today?", reply: s => `Today so far: 14 paid orders, GHS 1,860 in sales. You spent GHS ${s.spent.toLocaleString()}, so profit is about GHS ${Math.round(START.sales - fee - s.spent).toLocaleString()} after Delivagh fees.` },
    { id: "rider", text: "I paid the rider 40 cedis", spend: 40, reply: () => "Recorded: GHS 40 for transport, today ✅" },
    { id: "tomorrow", text: "Who is booked tomorrow?", reply: () => "Two people. Abena at 9:00 for knotless braids and Efua at 14:30 for a wash and set." },
    { id: "tomato", text: "I bought tomatoes for 120", spend: 120, reply: () => "Recorded: GHS 120 for stock, today ✅" },
];

// The visitor plays the owner: tap a message and the assistant answers.
export default function OwnerChat() {
    const [log, setLog] = useState([{ dir: "out", text: "Good morning" }, { dir: "in", text: "Good morning ☀️ Two orders came in before 8. What do you need?" }]);
    const [spent, setSpent] = useState(START.spent);
    const [busy, setBusy] = useState(false);
    const [asked, setAsked] = useState([]);
    const body = useRef(null);
    const timer = useRef(0);
    useEffect(() => () => clearTimeout(timer.current), []);
    useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" }); }, [log, busy]);

    const ask = a => {
        if (busy) return;
        const nextSpent = spent + (a.spend || 0);
        setLog(l => [...l, { dir: "out", text: a.text }]);
        setAsked(x => [...x, a.id]);
        setBusy(true);
        timer.current = setTimeout(() => {
            setBusy(false);
            setSpent(nextSpent);
            setLog(l => [...l, { dir: "in", text: a.reply({ spent: nextSpent }) }]);
        }, 1000);
    };
    const left = ASKS.filter(a => !asked.includes(a.id));

    return (
        <div className="st-owner-demo">
            <div className="st-phone">
                <PhoneHead name="Your assistant" typing={busy} sub="online" />
                <div className="st-phone-body" ref={body} aria-live="polite">
                    {log.map((m, i) => <div key={i} className={"st-msg is-in-view is-" + m.dir}>{m.text}</div>)}
                    {busy && <Typing />}
                </div>
                <div className="st-asks">
                    {left.map(a => <button key={a.id} type="button" disabled={busy} onClick={() => ask(a)}>{a.text}</button>)}
                    {left.length === 0 && <button type="button" onClick={() => { setAsked([]); setSpent(START.spent); setLog(l => l.slice(0, 2)); }}>Start again</button>}
                </div>
            </div>
            <dl className="st-owner-sum" aria-label="Example shop's day">
                <div><dt>Sales</dt><dd className="num">{START.sales.toLocaleString()}</dd></div>
                <div><dt>Spent</dt><dd className="num"><Ticker value={spent} decimals={0} /></dd></div>
                <div><dt>Profit</dt><dd className="num"><Ticker value={START.sales - fee - spent} decimals={0} /></dd></div>
            </dl>
        </div>
    );
}
