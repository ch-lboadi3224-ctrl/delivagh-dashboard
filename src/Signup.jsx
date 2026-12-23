import React, { useState } from "react";
import { supabase } from "./supabase";
import { checkBusinessAvailable } from "./api";
import { normalizeGhanaPhone, validateBusinessName, normalizeEmail, validatePassword } from "./authValidators";
import { FEE_PCT, PLANS, SHOP_NAME_KEY, SHOP_TYPES, authReturnUrl, clearSignupChoice, planFromUrl, saveSignupChoice } from "./plans";
import AuthShell, { GoogleIcon, HELP_WHATSAPP } from "./ui/AuthShell";
import Icon from "./ui/Icon";

export function Field({ id, label, error, hint, children }) {
    return (
        <div className="dx-field">
            <label className="dx-label" htmlFor={id} style={error ? { color: "var(--danger)" } : undefined}>{label}</label>
            {children}
            {error ? <span id={id + "-err"} className="dx-hint danger-text" role="alert">{error}</span> : hint ? <span id={id + "-hint"} className="dx-hint">{hint}</span> : null}
        </div>
    );
}

export function PlanPicker({ value, onChange }) {
    const plan = PLANS.find(p => p.id === value) || PLANS[1];
    return (
        <>
            <div className="dx-planpick" role="radiogroup" aria-label="Plan">
                {PLANS.map(p => (
                    <label key={p.id}>
                        <input type="radio" name="plan" value={p.id} checked={value === p.id} onChange={() => onChange(p.id)} />
                        <span className="dx-planpick-card">
                            <strong>{p.name}</strong>
                            <span className="num">GHS {p.price}<small>/mo</small></span>
                            {p.popular && <em>Recommended</em>}
                        </span>
                    </label>
                ))}
            </div>
            <p className="dx-planpick-note" aria-live="polite"><span><strong>{plan.name}:</strong> {plan.for.charAt(0).toLowerCase() + plan.for.slice(1)}.</span><span>+ {FEE_PCT}% on paid orders</span></p>
        </>
    );
}

export function ShopTypeSelect({ id = "shop-type", value, onChange, error }) {
    return (
        <Field id={id} label="What kind of shop is it?" error={error} hint="So your assistant talks like your kind of shop.">
            <select id={id} className={"dx-select" + (error ? " is-invalid" : "")} value={value} onChange={e => onChange(e.target.value)} aria-invalid={!!error}>
                <option value="" disabled>Choose one</option>
                {SHOP_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
        </Field>
    );
}

// Picking a kind of shop re-weaves the cloth at the side
const CLOTH_FOR = { restaurant: "chopbar", grocery: "provisions", pharmacy: "pharmacy", boutique: "boutique", salon: "salon" };

export function SignupAside({ planId }) {
    const plan = PLANS.find(p => p.id === planId) || PLANS[1];
    return (
        <>
            <h2>Your assistant starts with what you tell it.</h2>
            <p>Add your prices and answers once. It replies to customers on WhatsApp, takes orders and MoMo, and hands you the chats it can't handle.</p>
            <div className="dx-auth-plan" aria-live="polite">
                <div className="dx-auth-plan-top">
                    <h3>{plan.name}</h3>
                    {plan.popular && <span className="dx-tag is-accent">Recommended</span>}
                </div>
                <p className="dx-amount num">GHS {plan.price}<small>/month</small></p>
                <p className="dx-auth-plan-fee">+ {FEE_PCT}% on orders paid through Delivagh</p>
                <ul>{plan.items.map(t => <li key={t}><Icon name="check" size={17} />{t}</li>)}</ul>
            </div>
        </>
    );
}

export default function Signup() {
    const [plan, setPlan] = useState(planFromUrl);
    const [industry, setIndustry] = useState("");
    const [businessName, setBusinessName] = useState(() => { try { return localStorage.getItem(SHOP_NAME_KEY) || ""; } catch { return ""; } });   // painted on the homepage kiosk
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [step, setStep] = useState("form"); // form | phone | check_email | review
    const [otp, setOtp] = useState("");
    const [phoneE164, setPhoneE164] = useState("");
    const [phoneDisplay, setPhoneDisplay] = useState("");
    const [smsHint, setSmsHint] = useState("");
    const [resendMsg, setResendMsg] = useState("");

    const redirectUrl = authReturnUrl("/dashboard");

    const pickPlan = id => {
        setPlan(id);
        const u = new URL(window.location.href);
        u.searchParams.set("plan", id);
        window.history.replaceState(null, "", u.pathname + u.search);
    };

    function validate() {
        const e = {};
        if (!industry) e.industry = "Choose the kind of shop";
        const bn = validateBusinessName(businessName);
        if (!bn.ok) e.businessName = bn.message;
        const ph = normalizeGhanaPhone(phone);
        if (ph.error) e.phone = ph.error;
        const em = normalizeEmail(email);
        if (!em.ok) e.email = em.message;
        const pw = validatePassword(password);
        if (!pw.ok) e.password = pw.message;
        setFieldErrors(e);
        const ids = { industry: "shop-type", businessName: "shop-name", phone: "shop-phone", email: "email", password: "password" };
        const first = Object.keys(ids).find(k => e[k]);
        if (first) document.getElementById(ids[first])?.focus();
        return !first;
    }

    async function insertBusinessRow(userId, name, phoneLocal) {
        const row = { name, phone: phoneLocal, user_id: userId, status: "pending", plan, industry };
        let { error: be } = await supabase.from("businesses").insert([row]);
        // A database without the plan/industry columns: save the shop anyway.
        if (be && /column|schema cache/i.test(be.message || "") && /plan|industry/i.test(be.message || "")) {
            ({ error: be } = await supabase.from("businesses").insert([{ name, phone: phoneLocal, user_id: userId, status: "pending" }]));
        }
        if (be) console.error("[signup] Supabase insert error:", be.message, be.details, be.hint);
        return be;
    }

    async function finishSignupAfterVerified({ userId, name, phoneLocal }) {
        const be = await insertBusinessRow(userId, name, phoneLocal);
        if (be) {
            setStep("form");
            if (be.message.includes("phone")) setFieldErrors(p => ({ ...p, phone: "This phone number is already in use" }));
            else if (be.message.includes("name")) setFieldErrors(p => ({ ...p, businessName: "This business name is already taken" }));
            else setError(be.message);
            return false;
        }
        await supabase.auth.updateUser({ data: { pending_business_name: null, pending_business_phone: null, pending_plan: null, pending_industry: null } });
        clearSignupChoice();
        // New shops wait for approval, and the dashboard signs pending shops out anyway.
        await supabase.auth.signOut();
        setStep("review");
        return true;
    }

    async function handleGoogleSignup() {
        setError("");
        saveSignupChoice({ plan, industry });
        const { error: oerr } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectUrl } });
        if (oerr) setError(oerr.message);
    }

    async function handleSignup() {
        if (!validate()) return;
        setLoading(true);
        setError("");
        setSmsHint("");

        const bn = validateBusinessName(businessName).value;
        const ph = normalizeGhanaPhone(phone);
        const em = normalizeEmail(email).value;

        const avail = await checkBusinessAvailable(bn, ph.display);
        if (avail.phoneTaken || avail.nameTaken) {
            setFieldErrors(p => ({
                ...p,
                ...(avail.phoneTaken ? { phone: "This phone number is already in use" } : {}),
                ...(avail.nameTaken ? { businessName: "This business name is already taken" } : {}),
            }));
            setLoading(false);
            return;
        }

        const { data, error: ae } = await supabase.auth.signUp({
            email: em,
            password,
            options: {
                emailRedirectTo: redirectUrl,
                data: { pending_business_name: bn, pending_business_phone: ph.display, pending_plan: plan, pending_industry: industry },
            },
        });

        if (ae) {
            if (ae.message.toLowerCase().includes("already")) setFieldErrors(p => ({ ...p, email: "This email already has an account. Sign in instead." }));
            else setError(ae.message);
            setLoading(false);
            return;
        }
        // With email confirmation on, Supabase answers an existing email with an empty identities list.
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            setFieldErrors(p => ({ ...p, email: "This email already has an account. Sign in instead." }));
            setLoading(false);
            return;
        }
        if (!data?.user?.id) {
            setError("We couldn't create your account. Please try again.");
            setLoading(false);
            return;
        }

        setPhoneE164(ph.e164);
        setPhoneDisplay(ph.display);

        if (!data.session) {
            // Email confirmation is on: the dashboard saves the shop from the metadata after they click the link.
            setStep("check_email");
            setLoading(false);
            return;
        }

        try {
            const { error: uerr } = await supabase.auth.updateUser({ phone: ph.e164 });
            if (uerr) throw uerr;
            setStep("phone");
            setSmsHint(`We sent a 6-digit code by SMS to ${ph.display}.`);
        } catch (smsErr) {
            console.warn("Phone OTP not sent:", smsErr);
            await finishSignupAfterVerified({ userId: data.user.id, name: bn, phoneLocal: ph.display });
        }
        setLoading(false);
    }

    async function finishWithCurrentUser() {
        const { data: u } = await supabase.auth.getUser();
        const uid = u?.user?.id;
        if (!uid) {
            setError("Your session ended. Please sign in again.");
            return;
        }
        await finishSignupAfterVerified({ userId: uid, name: validateBusinessName(businessName).value, phoneLocal: phoneDisplay });
    }

    async function handleVerifyOtp() {
        const code = otp.replace(/\D/g, "");
        if (code.length < 6) {
            setError("Enter the 6-digit code from the SMS");
            return;
        }
        setLoading(true);
        setError("");
        // The code comes from updateUser({ phone }), so it is a phone change, not a phone sign-in.
        const { error: verr } = await supabase.auth.verifyOtp({ phone: phoneE164, token: code, type: "phone_change" });
        if (verr) {
            setError(verr.message);
            setLoading(false);
            return;
        }
        await finishWithCurrentUser();
        setLoading(false);
    }

    async function skipPhoneAndFinish() {
        setLoading(true);
        setError("");
        await finishWithCurrentUser();
        setLoading(false);
    }

    async function resendConfirmation() {
        setResendMsg("");
        const { error: rerr } = await supabase.auth.resend({ type: "signup", email: normalizeEmail(email).value, options: { emailRedirectTo: redirectUrl } });
        setResendMsg(rerr ? rerr.message : "Sent. Check your inbox and your spam folder.");
    }

    const clr = key => setFieldErrors(p => ({ ...p, [key]: "" }));
    const rules = [
        { l: "8+ characters", ok: password.length >= 8 },
        { l: "a capital letter", ok: /[A-Z]/.test(password) },
        { l: "a number", ok: /[0-9]/.test(password) },
    ];
    const planName = (PLANS.find(p => p.id === plan) || PLANS[1]).name;
    const alt = { text: "Already have an account?", href: "/login", label: "Sign in" };
    const aside = <SignupAside planId={plan} />;

    if (step === "check_email") {
        return (
            <AuthShell alt={alt} aside={aside} cloth={CLOTH_FOR[industry]}>
                <div className="dx-auth-done">
                    <span className="dx-auth-done-icon" aria-hidden="true"><Icon name="check" size={24} /></span>
                    <div className="dx-auth-head">
                        <h1 className="dx-title">Check your email</h1>
                        <p className="dx-sub">We sent a link to <strong>{normalizeEmail(email).value}</strong>. Open it to confirm your account.</p>
                    </div>
                    <ol className="dx-auth-next">
                        <li className="is-done"><strong>Account created</strong><span>{businessName.trim()}, on the {planName} plan.</span></li>
                        <li><strong>Confirm your email</strong><span>The link brings you back to Delivagh.</span></li>
                        <li><strong>We check your shop</strong><span>Every new shop is checked before it goes live. Sign in once it's approved.</span></li>
                    </ol>
                    {resendMsg && <p className="dx-msg is-ok" role="status">{resendMsg}</p>}
                    <button type="button" className="dx-btn is-lg is-block" onClick={resendConfirmation}>Send the email again</button>
                    <p className="dx-auth-fine">Wrong email? <a href={"/signup?plan=" + plan} className="dx-link">Start again</a></p>
                </div>
            </AuthShell>
        );
    }

    if (step === "review") {
        return (
            <AuthShell alt={alt} aside={aside} cloth={CLOTH_FOR[industry]}>
                <div className="dx-auth-done">
                    <span className="dx-auth-done-icon is-attn" aria-hidden="true"><Icon name="clock" size={24} /></span>
                    <div className="dx-auth-head">
                        <h1 className="dx-title">We're checking your shop</h1>
                        <p className="dx-sub">Thanks for signing up {businessName.trim()}. Every new shop is checked before it goes live.</p>
                    </div>
                    <ol className="dx-auth-next">
                        <li className="is-done"><strong>Account created</strong><span>{planName} plan, + {FEE_PCT}% on paid orders.</span></li>
                        <li><strong>We approve your shop</strong><span>Questions while you wait? Message us on WhatsApp.</span></li>
                        <li><strong>Sign in and set up your assistant</strong><span>Add your prices and answers, then share your WhatsApp link.</span></li>
                    </ol>
                    <div className="dx-row" style={{ flexWrap: "nowrap", gap: 10 }}>
                        <a className="dx-btn is-lg" style={{ flex: 1 }} href={HELP_WHATSAPP} target="_blank" rel="noreferrer">Message us</a>
                        <a className="dx-btn is-primary is-lg" style={{ flex: 1 }} href="/">Back to homepage</a>
                    </div>
                </div>
            </AuthShell>
        );
    }

    if (step === "phone") {
        return (
            <AuthShell alt={alt} aside={aside} cloth={CLOTH_FOR[industry]}>
                <form className="dx-stack" style={{ gap: 16 }} onSubmit={e => { e.preventDefault(); if (!loading) handleVerifyOtp(); }}>
                    <div className="dx-auth-head">
                        <h1 className="dx-title">Check your phone</h1>
                        <p className="dx-sub">{smsHint || `We sent a code to ${phoneDisplay}.`}</p>
                    </div>
                    {error && <p className="dx-msg is-error" role="alert">{error}</p>}
                    <Field id="otp" label="6-digit code">
                        <input id="otp" className="dx-input num" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8} value={otp} onChange={e => setOtp(e.target.value)}
                            style={{ letterSpacing: "0.3em", textAlign: "center", fontSize: 20, height: 52 }} />
                    </Field>
                    <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={loading}>{loading ? "Checking…" : "Verify and finish"}</button>
                    <button type="button" className="dx-btn is-ghost is-block" onClick={skipPhoneAndFinish} disabled={loading}>Skip for now</button>
                </form>
            </AuthShell>
        );
    }

    return (
        <AuthShell alt={alt} wide aside={aside} cloth={CLOTH_FOR[industry]}>
            <div className="dx-stack" style={{ gap: 20 }}>
                <div className="dx-auth-head">
                    <h1 className="dx-title">Put your shop's assistant on WhatsApp</h1>
                    <p className="dx-sub">It takes about two minutes. We check every new shop before it goes live.</p>
                </div>
                {error && <p className="dx-msg is-error" role="alert">{error}</p>}

                <form className="dx-stack" style={{ gap: 18 }} noValidate onSubmit={e => { e.preventDefault(); if (!loading) handleSignup(); }}>
                    <fieldset className="dx-auth-group">
                        <legend className="dx-auth-legend">Your plan</legend>
                        <PlanPicker value={plan} onChange={pickPlan} />
                    </fieldset>

                    <fieldset className="dx-auth-group">
                        <legend className="dx-auth-legend">Your shop</legend>
                        <ShopTypeSelect value={industry} onChange={v => { setIndustry(v); clr("industry"); }} error={fieldErrors.industry} />
                        <Field id="shop-name" label="Shop name" error={fieldErrors.businessName}>
                            <input id="shop-name" className={"dx-input" + (fieldErrors.businessName ? " is-invalid" : "")} type="text" value={businessName} onChange={e => { setBusinessName(e.target.value); clr("businessName"); }}
                                placeholder="e.g. Auntie Esi's Kitchen" autoComplete="organization" aria-invalid={!!fieldErrors.businessName} />
                        </Field>
                        <Field id="shop-phone" label="Shop's WhatsApp number" error={fieldErrors.phone} hint="A Ghana number. We use it to reach you about your shop and its orders.">
                            <input id="shop-phone" className={"dx-input num" + (fieldErrors.phone ? " is-invalid" : "")} type="tel" inputMode="tel" value={phone} onChange={e => { setPhone(e.target.value); clr("phone"); }}
                                placeholder="024 400 0000" autoComplete="tel" aria-invalid={!!fieldErrors.phone} />
                        </Field>
                    </fieldset>

                    <fieldset className="dx-auth-group">
                        <legend className="dx-auth-legend">Your login</legend>
                        <button type="button" className="dx-btn is-lg is-block" onClick={handleGoogleSignup} disabled={loading}><GoogleIcon />Sign up with Google</button>
                        <div className="dx-or">or with email</div>
                        <Field id="email" label="Email" error={fieldErrors.email}>
                            <input id="email" className={"dx-input" + (fieldErrors.email ? " is-invalid" : "")} type="email" value={email} onChange={e => { setEmail(e.target.value); clr("email"); }}
                                placeholder="you@example.com" autoComplete="email" aria-invalid={!!fieldErrors.email} />
                        </Field>
                        <Field id="password" label="Password" error={fieldErrors.password}>
                            <div className="dx-pass">
                                <input id="password" className={"dx-input" + (fieldErrors.password ? " is-invalid" : "")} type={showPass ? "text" : "password"} value={password}
                                    onChange={e => { setPassword(e.target.value); clr("password"); }} autoComplete="new-password" aria-describedby="pw-rules" aria-invalid={!!fieldErrors.password} />
                                <button type="button" onClick={() => setShowPass(p => !p)} aria-label={showPass ? "Hide password" : "Show password"}>{showPass ? "Hide" : "Show"}</button>
                            </div>
                            <ul id="pw-rules" className="dx-pw-rules" aria-label="Password needs">
                                {rules.map(r => <li key={r.l} className={r.ok ? "is-ok" : ""}>{r.ok ? <Icon name="check" size={13} strokeWidth={2.4} /> : <span aria-hidden="true">·</span>}{r.l}{r.ok && <span className="sr-only"> (done)</span>}</li>)}
                            </ul>
                        </Field>
                    </fieldset>

                    <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={loading}>{loading ? "Creating your account…" : "Create account"}</button>
                    <p className="dx-auth-fine">By creating an account you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy policy</a>.</p>
                </form>
            </div>
        </AuthShell>
    );
}
