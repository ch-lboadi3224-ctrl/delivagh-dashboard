import React, { useEffect, useRef, useState } from "react";
import Icon from "../ui/Icon";
import { CHATS, reducedMotion } from "./chats";

const ids = Object.keys(CHATS);
const PACE = [500, 1500, 1300, 1600];   // wait before each message

// A chat that types itself out, then shows what lands on the owner's side.
// The kind of shop is picked above it and also changes the cloth behind it.
export default function HeroChat({ kind, onKind }) {
    const chat = CHATS[kind];
    const [played, setPlayed] = useState({ kind: null, n: 0 });
    const shown = reducedMotion() ? 5 : played.kind === kind ? played.n : 0;
    const touched = useRef(false);

    useEffect(() => {
        if (reducedMotion()) return undefined;
        const timers = [];
        let t = 0;
        PACE.forEach((ms, i) => { t += ms; timers.push(setTimeout(() => setPlayed({ kind, n: i + 1 }), t)); });
        timers.push(setTimeout(() => setPlayed({ kind, n: 5 }), t + 900));
        // Move on to the next kind of shop until the visitor picks one.
        timers.push(setTimeout(() => {
            if (!touched.current && !document.hidden) onKind(ids[(ids.indexOf(kind) + 1) % ids.length]);
        }, t + 6500));
        return () => timers.forEach(clearTimeout);
    }, [kind, onKind]);

    const pick = id => { touched.current = true; onKind(id); };
    const onKey = e => {
        const i = ids.indexOf(kind);
        const next = e.key === "ArrowRight" ? ids[(i + 1) % ids.length] : e.key === "ArrowLeft" ? ids[(i - 1 + ids.length) % ids.length] : null;
        if (next) { e.preventDefault(); pick(next); document.getElementById("st-tab-" + next)?.focus(); }
    };
    const typing = shown < 4 && chat.msgs[shown][0] === "in";

    return (
        <div className="st-demo" onPointerEnter={() => { touched.current = true; }}>
            <div className="st-demo-tabs" role="tablist" aria-label="See it for your kind of shop" onKeyDown={onKey}>
                {ids.map(id => (
                    <button key={id} id={"st-tab-" + id} type="button" role="tab" aria-selected={kind === id} tabIndex={kind === id ? 0 : -1}
                        aria-controls="st-demo-panel" onClick={() => pick(id)}>{CHATS[id].label}</button>
                ))}
            </div>
            <div id="st-demo-panel" className="st-phone" role="tabpanel" aria-label={chat.shop + " on WhatsApp"}>
                <PhoneHead name={chat.shop} typing={typing} />
                <div className="st-phone-body">
                    {chat.msgs.map(([dir, text], i) => (
                        <div key={kind + i} className={"st-msg is-" + dir + (i < shown ? " is-in-view" : "")}>{text}</div>
                    ))}
                    {typing && <Typing at={shown} msgs={chat.msgs.length} />}
                </div>
            </div>
            <div className={"st-demo-card" + (shown >= 5 ? " is-in-view" : "")}>
                <span className="st-demo-card-icon"><Icon name={chat.done.icon} size={18} /></span>
                <div><strong>{chat.done.title}</strong><span>{chat.done.text}</span></div>
            </div>
        </div>
    );
}

export function PhoneHead({ name, typing, sub }) {
    return (
        <div className="st-phone-head">
            <span className="st-phone-pic" aria-hidden="true">{name.charAt(0)}</span>
            <div><strong>{name}</strong><span aria-hidden="true">{typing ? "typing…" : sub || "AI assistant"}</span></div>
        </div>
    );
}
export function Typing() {
    return <div className="st-typing" aria-hidden="true"><i /><i /><i /></div>;
}
