import React, { useState } from "react";
import Icon from "../ui/Icon";

const JOBS = [
    { id: "ask", icon: "help", title: "Answers questions", text: "Prices, opening hours, delivery areas, what's in stock. It uses your catalogue and the answers you write.",
        demo: [["out", "Are you open on Sunday?"], ["in", "Yes, from 7:00 to 22:00. Delivery to Adum is GHS 10."]] },
    { id: "sell", icon: "orders", title: "Takes orders and payment", text: "It adds up the order, asks pickup or delivery and sends a MoMo prompt. The order lands in your dashboard once it's paid.",
        demo: [["out", "3 waakye, I'll pick it up"], ["in", "That's GHS 105.00. I've sent the MoMo prompt to your phone."]] },
    { id: "book", icon: "calendar", title: "Books appointments", text: "For salons, fittings and consultations. It offers free times, books the slot and reminds the customer 2 hours before.",
        demo: [["out", "Can I come tomorrow for braids?"], ["in", "9:00 and 14:30 are free. Which one should I book?"]] },
    { id: "hand", icon: "chat", title: "Hands tricky chats to you", text: "Refunds, complaints or anything it isn't sure about come straight to your WhatsApp. You reply, then hand the chat back.",
        demo: [["out", "My food came cold, I want a refund"], ["in", "I'm sorry about that. I've asked the owner to look at it now."]] },
    { id: "books", icon: "wallet", title: "Keeps your books", text: "Paid orders are recorded as sales. Tell it what you spent and it records the expense. Ask for today's profit anytime.",
        demo: [["out", "I bought gas for 150"], ["in", "Recorded: GHS 150 for gas, today ✅"]] },
    { id: "care", icon: "approvals", title: "Careful with medicine", text: "For pharmacies, prescription items wait for a photo and your approval. It gives no medical advice beyond your own notes.",
        demo: [["out", "Can I take this with my BP tablets?"], ["in", "That's one for the pharmacist. I've passed your question on."]] },
];

// Six coloured strips side by side, the way kente strips are sewn into one
// cloth. The picked strip opens and shows the assistant doing that job.
export default function Strips() {
    const [open, setOpen] = useState(1);
    return (
        <div className="st-strips" style={{ "--open": open }}>
            {JOBS.map((j, i) => (
                <article key={j.id} className={"st-strip is-" + j.id + (open === i ? " is-open" : "")}
                    onPointerEnter={e => { if (e.pointerType === "mouse") setOpen(i); }}>
                    <h3>
                        <button type="button" aria-expanded={open === i} aria-controls={"job-" + j.id} onClick={() => setOpen(i)}>
                            <Icon name={j.icon} size={24} /><span>{j.title}</span>
                        </button>
                    </h3>
                    <div className="st-strip-body" id={"job-" + j.id} inert={open !== i}>
                        <div>
                            <p>{j.text}</p>
                            <div className="st-strip-demo">
                                {j.demo.map(([dir, t]) => <div key={t} className={"st-msg is-in-view is-" + dir}>{t}</div>)}
                            </div>
                        </div>
                    </div>
                </article>
            ))}
        </div>
    );
}
