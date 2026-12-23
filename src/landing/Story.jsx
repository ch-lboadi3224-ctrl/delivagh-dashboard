import React, { useRef } from "react";
import Icon from "../ui/Icon";
import Ticker from "../ui/Ticker";
import useScrollStep from "./useScrollStep";
import { PhoneHead, Typing } from "./HeroChat";
import { FEE_PCT } from "../plans";

const STEPS = [
    ["Kofi messages your shop", "He writes on WhatsApp the way he always does. There's no app for him to install and nothing to learn."],
    ["Your assistant works it out", "Prices come from your menu and the delivery fee from your settings. It never makes up a price."],
    ["Kofi pays with MoMo", "The prompt goes to his phone. He enters his PIN there, and nobody has to chase him for the money."],
    ["The paid order reaches you", "Your dashboard chimes. Tap Accept and start cooking. Kofi hears about every step on WhatsApp."],
    ["Your books are already done", `The sale is recorded and Delivagh's ${FEE_PCT}% is taken off. Ask for today's profit whenever you like.`],
];
const TOTAL = 105, FEE = TOTAL * FEE_PCT / 100;

// One order followed from the first message to the books, driven by scrolling.
export default function Story() {
    const ref = useRef(null);
    const step = useScrollStep(ref, STEPS.length);
    const at = n => (step >= n ? " is-in-view" : "");
    const jump = i => {
        const el = ref.current;
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * ((i + 0.5) / STEPS.length), behavior: "smooth" });
    };
    return (
        <section id="watch" className="st-story" ref={ref} data-step={step} aria-labelledby="story-h">
            <div className="st-story-stage">
                <div className="st-wrap st-story-grid">
                    <div className="st-story-copy">
                        <h2 id="story-h" className="st-h2">Follow one order</h2>
                        <ol className="st-story-steps">
                            {STEPS.map(([title, text], i) => (
                                <li key={title} className={i === step ? "is-on" : i < step ? "is-done" : ""}>
                                    <button type="button" onClick={() => jump(i)} aria-current={i === step ? "step" : undefined}>{title}</button>
                                    <div className="st-story-text"><p>{text}</p></div>
                                </li>
                            ))}
                        </ol>
                    </div>

                    <div className="st-story-scene" role="img" aria-label="Kofi orders two jollof and a sobolo on WhatsApp, pays GHS 105 with MoMo, and the paid order appears on the shop's dashboard and in its books.">
                        <svg className="st-thread" viewBox="0 0 640 560" preserveAspectRatio="none" aria-hidden="true">
                            <path pathLength="1" d="M150 250 C 330 210, 300 110, 460 120 S 640 260, 520 330 S 330 380, 440 450" />
                            <path className="is-b" pathLength="1" d="M150 262 C 330 222, 300 122, 460 132 S 640 272, 520 342 S 330 392, 440 462" />
                        </svg>
                        <div className="st-phone st-story-phone" aria-hidden="true">
                            <PhoneHead name="Auntie Ama's Kitchen" typing={step === 0} />
                            <div className="st-phone-body">
                                <div className="st-msg is-out is-in-view">Hi, 2 jollof with chicken and 1 sobolo. Delivery to East Legon</div>
                                {step === 0 && <Typing />}
                                <div className={"st-msg is-in" + at(1)}>2× Jollof with chicken and 1× Sobolo. With delivery that's <b>GHS 105.00</b>. Pay with MoMo?</div>
                                <div className={"st-msg is-out" + at(2)}>Yes, MTN 024 123 4567</div>
                                <div className={"st-msg is-in" + at(3)}>Paid, thank you ✅ Auntie Ama has your order.</div>
                            </div>
                            <div className={"st-momo" + (step === 2 ? " is-in-view" : "")}>
                                <strong>MoMo payment</strong>
                                <span>Pay GHS 105.00 to Auntie Ama's Kitchen?</span>
                                <div className="st-momo-pin"><i /><i /><i /><i /></div>
                                <div className="st-momo-go">Approve</div>
                            </div>
                        </div>
                        <div className={"st-ticket" + at(3)} aria-hidden="true">
                            <div className="st-ticket-top"><strong>Kofi Mensah</strong><span>Delivery to East Legon</span></div>
                            <ul>
                                <li><b>2×</b>Jollof with chicken<span className="num">90.00</span></li>
                                <li><b>1×</b>Sobolo<span className="num">5.00</span></li>
                                <li><b />Delivery<span className="num">10.00</span></li>
                            </ul>
                            <div className="st-ticket-foot"><span className="num">GHS 105.00</span><em className="st-stamp">Paid</em></div>
                        </div>
                        <div className={"st-books" + at(4)} aria-hidden="true">
                            <div><span>Sale</span><b className="num">+ {TOTAL.toFixed(2)}</b></div>
                            <div><span>Delivagh {FEE_PCT}%</span><b className="num">− {FEE.toFixed(2)}</b></div>
                            <div className="is-total"><span>Yours</span><b className="num">GHS <Ticker value={step >= 4 ? TOTAL - FEE : 0} /></b></div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
