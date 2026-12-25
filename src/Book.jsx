import React, { useState } from "react";
import { bookSetup } from "./api";
import { normalizeGhanaPhone, validateBusinessName } from "./authValidators";
import { CONTACT_WHATSAPP_URL } from "./contact";
import { PLANS, SHOP_NAME_KEY, isPlan } from "./plans";
import AuthShell from "./ui/AuthShell";
import Field from "./ui/Field";
import Icon from "./ui/Icon";

const TIMES = [
    { id: "", label: "Any time" },
    { id: "morning", label: "Morning" },
    { id: "afternoon", label: "Afternoon" },
    { id: "evening", label: "Evening" },
];

// The next seven days, as dates in Ghana (UTC).
function nextDays() {
    const now = Date.now();
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now + i * 86400000);
        const name = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
        return { id: d.toISOString().slice(0, 10), label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : name };
    });
}

function BookAside() {
    return (
        <>
            <h2>We set it up with you.</h2>
            <p>You don't need to prepare much. Have your prices ready, and the questions customers ask you most.</p>
            <ol className="dx-auth-next">
                <li><strong>You book</strong><span>Tell us your name, your business and when to reach you.</span></li>
                <li><strong>We message you on WhatsApp</strong><span>We ask about your shop and answer your questions.</span></li>
                <li><strong>Your assistant goes live</strong><span>We create your account and you start sharing your link.</span></li>
            </ol>
        </>
    );
}

// Takes the place of sign-up while SIGNUPS_OPEN is false (plans.js).
export default function Book() {
    const [days] = useState(nextDays);
    const [plan] = useState(() => { const p = new URLSearchParams(window.location.search).get("plan"); return isPlan(p) ? p : null; });
    const [name, setName] = useState("");
    const [business, setBusiness] = useState(() => { try { return localStorage.getItem(SHOP_NAME_KEY) || ""; } catch { return ""; } });   // typed on the homepage
    const [phone, setPhone] = useState("");
    const [day, setDay] = useState("");
    const [time, setTime] = useState("");
    const [website, setWebsite] = useState("");   // hidden: only bots fill it in
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);

    const planName = PLANS.find(p => p.id === plan)?.name;
    const when = [days.find(d => d.id === day)?.label, TIMES.find(t => t.id && t.id === time)?.label].filter(Boolean).join(", ");
    const whatsapp = CONTACT_WHATSAPP_URL + "?text=" + encodeURIComponent(
        `Hi Delivagh, I'd like to set up my shop.\nName: ${name.trim()}\nBusiness: ${business.trim()}` + (when ? `\nBest time: ${when}` : "") + (planName ? `\nPlan: ${planName}` : ""));
    const clr = key => setErrors(p => ({ ...p, [key]: "" }));

    async function submit(ev) {
        ev.preventDefault();
        if (loading) return;
        const e = {};
        if (name.trim().length < 2) e.name = "Enter your name";
        const bn = validateBusinessName(business);
        if (!bn.ok) e.business = bn.message;
        const ph = normalizeGhanaPhone(phone);
        if (ph.error) e.phone = ph.error;
        setErrors(e);
        const first = ["name", "business", "phone"].find(k => e[k]);
        if (first) { document.getElementById("book-" + first)?.focus(); return; }

        setLoading(true);
        setError("");
        const r = await bookSetup({ name: name.trim(), business_name: bn.value, phone: ph.display, preferred_day: day || null, preferred_time: time || null, plan, website });
        setLoading(false);
        if (r.error) setError(r.error);
        else setDone(true);
    }

    const alt = { text: "Already have an account?", href: "/login", label: "Sign in" };

    if (done) {
        return (
            <AuthShell alt={alt} aside={<BookAside />}>
                <div className="dx-auth-done" role="status">
                    <span className="dx-auth-done-icon" aria-hidden="true"><Icon name="check" size={24} /></span>
                    <div className="dx-auth-head">
                        <h1 className="dx-title">You're booked in</h1>
                        <p className="dx-sub">Thanks, {name.trim()}. We'll message you on <strong className="num">{normalizeGhanaPhone(phone).display}</strong> to set up {business.trim()}{when ? <> ({when.replace(/^To(?=day|morrow)/, "to").replace(/(Morning|Afternoon|Evening)$/, m => m.toLowerCase())})</> : null}.</p>
                    </div>
                    <div className="dx-row" style={{ flexWrap: "nowrap", gap: 10 }}>
                        <a className="dx-btn is-lg" style={{ flex: 1 }} href={whatsapp} target="_blank" rel="noreferrer">Message us now</a>
                        <a className="dx-btn is-primary is-lg" style={{ flex: 1 }} href="/">Back to homepage</a>
                    </div>
                </div>
            </AuthShell>
        );
    }

    return (
        <AuthShell alt={alt} wide aside={<BookAside />}>
            <form className="dx-stack" style={{ gap: 18 }} noValidate onSubmit={submit}>
                <div className="dx-auth-head">
                    <h1 className="dx-title">Book your setup</h1>
                    <p className="dx-sub">Leave your details and we'll message you on WhatsApp to set up your shop's assistant{planName ? <> on the <strong>{planName}</strong> plan</> : null}.</p>
                </div>
                {error && <p className="dx-msg is-error" role="alert">{error} <a href={whatsapp} target="_blank" rel="noreferrer">Book on WhatsApp instead</a></p>}
                <Field id="book-name" label="Your name" error={errors.name}>
                    <input id="book-name" className={"dx-input" + (errors.name ? " is-invalid" : "")} value={name} maxLength={80} onChange={e => { setName(e.target.value); clr("name"); }} placeholder="e.g. Esi Quaye" autoComplete="name" aria-invalid={!!errors.name} />
                </Field>
                <Field id="book-business" label="Business name" error={errors.business}>
                    <input id="book-business" className={"dx-input" + (errors.business ? " is-invalid" : "")} value={business} maxLength={80} onChange={e => { setBusiness(e.target.value); clr("business"); }} placeholder="e.g. Auntie Esi's Kitchen" autoComplete="organization" aria-invalid={!!errors.business} />
                </Field>
                <Field id="book-phone" label="WhatsApp number" error={errors.phone} hint="A Ghana number we can message you on.">
                    <input id="book-phone" className={"dx-input num" + (errors.phone ? " is-invalid" : "")} type="tel" inputMode="tel" value={phone} onChange={e => { setPhone(e.target.value); clr("phone"); }} placeholder="024 400 0000" autoComplete="tel" aria-invalid={!!errors.phone} />
                </Field>
                <div className="dx-book-when">
                    <Field id="book-day" label="Best day">
                        <select id="book-day" className="dx-select" value={day} onChange={e => setDay(e.target.value)}>
                            <option value="">Any day</option>
                            {days.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                        </select>
                    </Field>
                    <Field id="book-time" label="Best time">
                        <select id="book-time" className="dx-select" value={time} onChange={e => setTime(e.target.value)}>
                            {TIMES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                    </Field>
                </div>
                <div className="dx-book-trap" aria-hidden="true">
                    <label htmlFor="book-website">Leave this empty</label>
                    <input id="book-website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
                </div>
                <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={loading}>{loading ? "Booking…" : "Book my setup"}</button>
                <p className="dx-auth-fine">We only use these details to set up your shop. See our <a href="/privacy">Privacy policy</a>.</p>
            </form>
        </AuthShell>
    );
}
