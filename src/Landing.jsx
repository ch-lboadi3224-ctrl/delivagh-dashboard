import React, { useCallback, useState } from "react";
import Icon from "./ui/Icon";
import Cloth from "./ui/Cloth.jsx";
import { SiteFooter, SiteNav, SitePage } from "./ui/Site";
import HeroChat from "./landing/HeroChat";
import Story from "./landing/Story";
import Strips from "./landing/Strips";
import OwnerChat from "./landing/OwnerChat";
import Kiosk from "./landing/Kiosk";
import Pricing from "./landing/Pricing";
import { FEE_PCT } from "./plans";

const FAQS = [
    ["Do my customers need to download anything?", "No. They message your shop on WhatsApp the way they already do. You share your WhatsApp link on your status, Instagram or flyers."],
    ["What if the assistant doesn't know the answer?", "It says so and passes the chat to you on WhatsApp, with the reason. It doesn't guess prices or promise things you haven't told it."],
    ["Does it understand Twi?", "It understands English and Pidgin in text. Twi voice notes aren't supported yet, so it politely asks the customer to type."],
    ["How do customers pay?", "With MTN, Telecel or AirtelTigo MoMo. The assistant sends the payment prompt and tells you when the order is paid."],
    ["Can I change what it says?", "Yes. It works from your catalogue, prices and the answers on your FAQs page. Changes apply from the next message."],
];

export default function Landing() {
    const [kind, setKind] = useState("chopbar");
    const pick = useCallback(k => setKind(k), []);
    return (
        <SitePage>
            <SiteNav />
            <main>
                <section className="st-hero">
                    <div className="st-hero-cloth"><Cloth kind={kind} /></div>
                    <div className="st-wrap">
                        <div className="st-hero-copy">
                            <h1 className="st-h1" aria-label="Your shop's assistant, on WhatsApp">
                                {["Your shop's", "assistant,", "on WhatsApp"].map((l, i) => <span key={l} aria-hidden="true" style={{ "--i": i }}><b>{l}</b></span>)}
                            </h1>
                            <p className="st-lede">Delivagh answers your customers day and night. It takes orders and MoMo payments, books appointments and keeps your books. When a chat needs a person, it hands it to you.</p>
                            <div className="st-actions">
                                <a href="/signup" className="dx-btn is-primary">Create a shop account</a>
                                <a href="#watch" className="dx-btn">See how an order works</a>
                            </div>
                            <ul className="st-facts">
                                <li><Icon name="check" size={16} strokeWidth={2.4} />No app for customers</li>
                                <li><Icon name="check" size={16} strokeWidth={2.4} />MTN, Telecel and AirtelTigo MoMo</li>
                                <li><Icon name="check" size={16} strokeWidth={2.4} />Set up in an afternoon</li>
                            </ul>
                        </div>
                        <HeroChat kind={kind} onKind={pick} />
                    </div>
                </section>

                <Story />

                <section id="features" className="st-section">
                    <div className="st-wrap">
                        <div className="st-head">
                            <h2 className="st-h2">Six jobs, sewn into one assistant</h2>
                            <p>It knows what kind of shop you run. A chop bar's assistant asks about pepper, and a pharmacy's asks for the prescription.</p>
                        </div>
                        <Strips />
                    </div>
                </section>

                <section id="owner" className="st-section st-gold">
                    <div className="st-wrap st-owner">
                        <div>
                            <h2 className="st-h2">Run the shop by texting your assistant</h2>
                            <p className="st-owner-lede">Message it from your own number like you'd message a manager. Tap a message on the phone and watch the day's profit change.</p>
                            <p className="st-owner-lede">It's all in your dashboard too: chats, orders, bookings, money and FAQs.</p>
                        </div>
                        <OwnerChat />
                    </div>
                </section>

                <section id="how" className="st-section">
                    <div className="st-wrap">
                        <Kiosk />
                    </div>
                </section>

                <section id="pricing" className="st-section is-tint">
                    <div className="st-wrap">
                        <div className="st-head">
                            <h2 className="st-h2">Pay for what your shop needs</h2>
                            <p>A monthly plan, plus {FEE_PCT}% on orders paid through Delivagh. No setup fee.</p>
                        </div>
                        <Pricing />
                    </div>
                </section>

                <section id="faq" className="st-section">
                    <div className="st-wrap st-faq-wrap">
                        <div>
                            <h2 className="st-h2">What shop owners ask</h2>
                            <p className="st-owner-lede">Something else? Email <a href="mailto:hello@delivagh.app">hello@delivagh.app</a>.</p>
                        </div>
                        <div className="st-faq">
                            {FAQS.map(([q, a], i) => (
                                <details key={q} open={i === 0} name="faq">
                                    <summary>{q}<Icon name="plus" size={20} strokeWidth={2} /></summary>
                                    <p>{a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="st-cta">
                    <Cloth kind={kind} fringe={0} thread={7} woven />
                    <div className="st-wrap">
                        <div className="st-cta-card">
                            <h2>Let your assistant answer the next customer</h2>
                            <p>No setup fee. Plans start at GHS 100 a month.</p>
                            <a href="/signup" className="dx-btn is-primary">Create a shop account</a>
                        </div>
                    </div>
                </section>
            </main>
            <SiteFooter />
        </SitePage>
    );
}
