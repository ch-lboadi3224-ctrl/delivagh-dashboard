import React, { useEffect, useState } from "react";
import Icon from "./ui/Icon";
import { SiteFooter, SiteNav, SitePage } from "./ui/Site";
import { FEE_PCT, PLANS } from "./plans";
import WatchVideos from "./ui/WatchVideos";

// One short example chat per kind of shop, shown in the hero phone.
const CHATS = {
    chopbar: {
        label: "Chop bar",
        shop: "Auntie Ama's Kitchen",
        msgs: [
            ["out", "Hi, 2 jollof with chicken and 1 sobolo. Delivery to East Legon"],
            ["in", "Got it 👍 2× Jollof with Chicken and 1× Sobolo. With delivery to East Legon your total is GHS 105.00. Pay with MoMo?"],
            ["out", "Yes, MTN 024 123 4567"],
            ["in", "I've sent a payment prompt to 024 123 4567. Approve it and Auntie Ama starts cooking 🍳"],
        ],
    },
    pharmacy: {
        label: "Pharmacy",
        shop: "GoodHealth Pharmacy",
        msgs: [
            ["out", "Do you have Amoxicillin 500mg?"],
            ["in", "Yes, GHS 35 a pack. It needs a prescription, so please send a photo of yours and the pharmacist will check it."],
            ["out", "📷 Photo"],
            ["in", "Thanks, I've passed it to the pharmacist. You'll get a message here once it's approved."],
        ],
    },
    boutique: {
        label: "Boutique",
        shop: "Kente & Co.",
        msgs: [
            ["out", "Is the green kente dress available in M?"],
            ["in", "Yes, 2 left in M at GHS 450. Should I deliver it, or would you like to book a fitting?"],
            ["out", "Fitting on Saturday please"],
            ["in", "Saturday is free at 10:00 or 14:30. Which one should I book for you?"],
        ],
    },
    salon: {
        label: "Salon",
        shop: "Glow Beauty Salon",
        msgs: [
            ["out", "How much for medium knotless braids?"],
            ["in", "Medium knotless is GHS 300 and takes about 4 hours. The earliest free slot is tomorrow at 9:00. Shall I book it?"],
            ["out", "Yes please"],
            ["in", "Booked for tomorrow at 9:00 ✅ I'll send you a reminder 2 hours before."],
        ],
    },
};

const FEATURES = [
    { icon: "help", title: "Answers questions", text: "Prices, opening hours, delivery areas, what's in stock. It uses your catalogue and the answers you write, and it never makes up a price." },
    { icon: "orders", title: "Takes orders and payment", text: "It adds up the order, asks pickup or delivery and sends a MoMo prompt. The order lands in your dashboard once it's paid." },
    { icon: "calendar", title: "Books appointments", text: "For salons, fittings and consultations. It offers free times, books the slot and reminds the customer 2 hours before." },
    { icon: "chat", title: "Hands tricky chats to you", text: "Refunds, complaints or anything it isn't sure about come straight to your WhatsApp. You reply, then hand the chat back." },
    { icon: "wallet", title: "Keeps your books", text: "Paid orders are recorded as sales. Tell it \"I bought gas for 150\" and it records the expense. Ask for today's profit anytime." },
    { icon: "approvals", title: "Careful with medicine", text: "For pharmacies, prescription items wait for a photo and your approval, and it doesn't give medical advice beyond your own notes." },
];


const FAQS = [
    ["Do my customers need to download anything?", "No. They message your shop on WhatsApp the way they already do. You share your WhatsApp link on your status, Instagram or flyers."],
    ["What if the assistant doesn't know the answer?", "It says so and passes the chat to you on WhatsApp, with the reason. It doesn't guess prices or promise things you haven't told it."],
    ["Does it understand Twi?", "It understands English and Pidgin in text. Twi voice notes aren't supported yet, so it politely asks the customer to type."],
    ["How do customers pay?", "With MTN, Telecel or AirtelTigo MoMo. The assistant sends the payment prompt and tells you when the order is paid."],
    ["Can I change what it says?", "Yes. It works from your catalogue, prices and the answers on your FAQs page. Changes apply from the next message."],
];

function HeroChat() {
    const [kind, setKind] = useState("chopbar");
    const chat = CHATS[kind];
    const ids = Object.keys(CHATS);
    const onKey = e => {
        const i = ids.indexOf(kind);
        const next = e.key === "ArrowRight" ? ids[(i + 1) % ids.length] : e.key === "ArrowLeft" ? ids[(i - 1 + ids.length) % ids.length] : null;
        if (next) { e.preventDefault(); setKind(next); document.getElementById("st-tab-" + next)?.focus(); }
    };
    return (
        <div className="st-demo">
            <div className="st-demo-tabs" role="tablist" aria-label="See it for your kind of shop" onKeyDown={onKey}>
                {ids.map(id => (
                    <button key={id} id={"st-tab-" + id} type="button" role="tab" aria-selected={kind === id} tabIndex={kind === id ? 0 : -1}
                        aria-controls="st-demo-panel" onClick={() => setKind(id)}>{CHATS[id].label}</button>
                ))}
            </div>
            <div id="st-demo-panel" className="dx-phone" role="tabpanel" aria-label={chat.shop + " on WhatsApp"}>
                <div className="who">{chat.shop} · AI assistant</div>
                {chat.msgs.map(([dir, text], i) => (
                    <div key={kind + i} className={"msg " + dir} style={{ animationDelay: i * 90 + "ms" }}>{text}</div>
                ))}
            </div>
            <div className="st-demo-card" aria-hidden="true">
                <span className="st-demo-card-icon"><Icon name="chat" size={16} /></span>
                <div>
                    <strong>A customer needs you</strong>
                    <span>Kofi asked for a refund. Reply in Chats.</span>
                </div>
            </div>
        </div>
    );
}

export default function Landing() {
    useEffect(() => {
        const els = document.querySelectorAll(".st-reveal");
        if (!("IntersectionObserver" in window)) { els.forEach(el => el.classList.add("is-in")); return undefined; }
        const obs = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) { e.target.classList.add("is-in"); obs.unobserve(e.target); }
            });
        }, { threshold: 0.12 });
        els.forEach(el => obs.observe(el));
        return () => obs.disconnect();
    }, []);

    return (
        <SitePage>
            <SiteNav />
            <main>
                <section className="st-hero">
                    <div className="st-wrap">
                        <div>
                            <p className="st-kicker"><span className="dx-led" />For small businesses in Ghana</p>
                            <h1 className="st-h1">Your shop's assistant, <em>on WhatsApp.</em></h1>
                            <p className="st-lede">Delivagh answers your customers day and night. It takes orders and MoMo payments, books appointments and keeps your books. When a chat needs a person, it hands it to you.</p>
                            <div className="st-actions">
                                <a href="/signup" className="dx-btn is-primary">Create a shop account<Icon name="chevronRight" size={16} /></a>
                                <a href="#watch" className="dx-btn"><Icon name="play" size={15} />Watch it work</a>
                            </div>
                            <ul className="st-facts">
                                <li><Icon name="check" size={15} />No app for customers</li>
                                <li><Icon name="check" size={15} />MTN, Telecel and AirtelTigo MoMo</li>
                                <li><Icon name="check" size={15} />Set up in an afternoon</li>
                            </ul>
                        </div>
                        <HeroChat />
                    </div>
                </section>

                <section className="st-band" aria-label="Who it's for">
                    <div className="st-wrap">
                        <span className="st-band-label">Made for</span>
                        <ul>
                            <li><Icon name="menu" size={18} />Chop bars and restaurants</li>
                            <li><Icon name="approvals" size={18} />Pharmacies</li>
                            <li><Icon name="bag" size={18} />Boutiques</li>
                            <li><Icon name="sparkle" size={18} />Salons and barbers</li>
                            <li><Icon name="store" size={18} />Provisions shops</li>
                        </ul>
                    </div>
                </section>

                <section id="watch" className="st-section">
                    <div className="st-wrap">
                        <div className="st-head st-reveal">
                            <div>
                                <p className="st-eyebrow">See it work</p>
                                <h2 className="st-h2">Watch your assistant at work</h2>
                            </div>
                            <p>Three short clips, about 15 seconds each, with no sound. They show the same WhatsApp chats and dashboard your shop gets.</p>
                        </div>
                        <WatchVideos />
                    </div>
                </section>

                <section id="features" className="st-section">
                    <div className="st-wrap">
                        <div className="st-head st-reveal">
                            <div>
                                <p className="st-eyebrow">What it does</p>
                                <h2 className="st-h2">One assistant for the work that fills your WhatsApp</h2>
                            </div>
                            <p>It knows what kind of shop you run. A chop bar's assistant asks about pepper, and a pharmacy's asks for the prescription.</p>
                        </div>
                        <ul className="st-features st-reveal">
                            {FEATURES.map(f => (
                                <li key={f.title}>
                                    <span className="st-feat-icon"><Icon name={f.icon} size={20} /></span>
                                    <h3>{f.title}</h3>
                                    <p>{f.text}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section id="owner" className="st-section is-tint">
                    <div className="st-wrap st-owner">
                        <div className="st-reveal">
                            <p className="st-eyebrow">For you, the owner</p>
                            <h2 className="st-h2">Run the shop by texting your assistant</h2>
                            <p className="st-owner-lede">Message it from your own number like you'd message a manager. Ask how the day went, record what you spent, or check tomorrow's bookings.</p>
                            <ul className="st-checks">
                                <li><Icon name="check" size={18} />"How much did we sell today?"</li>
                                <li><Icon name="check" size={18} />"I paid the rider 40 cedis"</li>
                                <li><Icon name="check" size={18} />"Who is booked tomorrow?"</li>
                            </ul>
                            <p className="dx-hint" style={{ marginTop: 18 }}>It's all in your dashboard too: chats, orders, bookings, money and FAQs.</p>
                        </div>
                        <div className="dx-phone st-owner-phone st-reveal" role="img" aria-label="Example chat: the owner asks for today's sales and records an expense">
                            <div className="who">You and your assistant</div>
                            <div className="msg out">sales today?</div>
                            <div className="msg in">Today so far: 14 paid orders, GHS 1,860 in sales. You spent GHS 310 on gas and transport, so profit is about GHS 1,513 after Delivagh fees.</div>
                            <div className="msg out">I bought tomatoes for 120</div>
                            <div className="msg in">Recorded: GHS 120 for stock, today ✅</div>
                        </div>
                    </div>
                </section>

                <section id="how" className="st-section">
                    <div className="st-wrap">
                        <div className="st-head st-reveal">
                            <div>
                                <p className="st-eyebrow">How it works</p>
                                <h2 className="st-h2">Set up in an afternoon, not a month</h2>
                            </div>
                            <p>No website to build and nothing for customers to install. If you can use WhatsApp, you can use Delivagh.</p>
                        </div>
                        <ol className="st-how st-reveal">
                            <li>
                                <h3>Tell it about your shop</h3>
                                <p>Pick your kind of shop, add what you sell with prices, and write answers to the questions you get every day.</p>
                            </li>
                            <li>
                                <h3>Share your WhatsApp link</h3>
                                <p>Put it on your status, Instagram or flyers. Customers tap it and start chatting with your assistant.</p>
                            </li>
                            <li>
                                <h3>Step in only when needed</h3>
                                <p>Orders, bookings and payments arrive in your dashboard. You get a WhatsApp message when a customer needs you.</p>
                            </li>
                        </ol>
                    </div>
                </section>

                <section id="pricing" className="st-section is-tint">
                    <div className="st-wrap">
                        <div className="st-head st-reveal">
                            <div>
                                <p className="st-eyebrow">Pricing</p>
                                <h2 className="st-h2">Pay for what your shop needs</h2>
                            </div>
                            <p>A monthly plan, plus 2% on orders paid through Delivagh. No setup fee.</p>
                        </div>
                        <ul className="st-plans st-reveal">
                            {PLANS.map(p => (
                                <li key={p.id} className={"st-plan" + (p.popular ? " is-popular" : "")}>
                                    <div className="st-plan-top">
                                        <h3>{p.name}</h3>
                                        {p.popular && <span className="dx-tag is-accent">Recommended</span>}
                                    </div>
                                    <p className="st-plan-for">{p.for}</p>
                                    <div className="st-amount num">GHS {p.price}<small>/month</small></div>
                                    <p className="st-plan-fee">+ {FEE_PCT}% on paid orders</p>
                                    <a href={"/signup?plan=" + p.id} className={"dx-btn is-block" + (p.popular ? " is-primary" : "")}>Start with {p.name}</a>
                                    <ul className="st-price-list">
                                        {p.items.map(t => <li key={t}><Icon name="check" size={17} />{t}</li>)}
                                    </ul>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section id="faq" className="st-section">
                    <div className="st-wrap st-faq-wrap">
                        <div className="st-reveal">
                            <p className="st-eyebrow">Questions</p>
                            <h2 className="st-h2">What shop owners ask</h2>
                            <p className="st-owner-lede">Something else? Email <a href="mailto:hello@delivagh.app">hello@delivagh.app</a>.</p>
                        </div>
                        <div className="st-faq st-reveal">
                            {FAQS.map(([q, a], i) => (
                                <details key={q} open={i === 0}>
                                    <summary>{q}<Icon name="plus" size={18} /></summary>
                                    <p>{a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="st-cta">
                    <div className="st-wrap">
                        <div>
                            <h2>Let your assistant answer the next customer</h2>
                            <p>No setup fee · Plans from GHS 100 a month</p>
                        </div>
                        <a href="/signup" className="dx-btn">Create a shop account<Icon name="chevronRight" size={16} /></a>
                    </div>
                </section>
            </main>
            <SiteFooter />
        </SitePage>
    );
}
