import React, { useState } from "react";
import { PhoneHead } from "./HeroChat";
import { SHOP_NAME_KEY } from "../plans";

const STEPS = [
    ["Tell it about your shop", "Pick your kind of shop, add what you sell with prices, and write answers to the questions you get every day."],
    ["Share your WhatsApp link", "Put it on your status, Instagram or flyers. Customers tap it and start chatting with your assistant."],
    ["Step in only when needed", "Orders, bookings and payments arrive in your dashboard. You get a WhatsApp message when a customer needs you."],
];

// Three steps, and a chat that takes the visitor's own shop name as they type.
// Sign-up starts with that name filled in.
export default function Setup() {
    const [name, setName] = useState("");
    const change = v => {
        setName(v);
        try { v.trim() ? localStorage.setItem(SHOP_NAME_KEY, v.trim()) : localStorage.removeItem(SHOP_NAME_KEY); } catch { /* private mode */ }
    };
    const shop = name.trim() || "Your shop";
    return (
        <div className="st-setup">
            <div>
                <h2 className="st-h2">Open in an afternoon, not a month</h2>
                <p className="st-owner-lede">No website to build and nothing for customers to install. If you can use WhatsApp, you can use Delivagh.</p>
                <ol className="st-how">
                    {STEPS.map(([t, p]) => <li key={t}><h3>{t}</h3><p>{p}</p></li>)}
                </ol>
            </div>
            <div className="st-try">
                <label className="dx-field">
                    <span>See it with your shop's name</span>
                    <input className="dx-input" value={name} maxLength={32} onChange={e => change(e.target.value)} placeholder="Auntie Esi's Kitchen" autoComplete="off" />
                </label>
                <div className="st-phone">
                    <PhoneHead name={shop} />
                    <div className="st-phone-body">
                        <div className="st-msg is-out is-in-view">Hello</div>
                        <div className="st-msg is-in is-in-view">Hello, welcome to <b>{shop}</b>. What can I get for you today?</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
