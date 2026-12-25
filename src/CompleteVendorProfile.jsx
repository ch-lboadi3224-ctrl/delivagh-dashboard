import React, { useState } from "react";
import { supabase } from "./supabase";
import { checkBusinessAvailable } from "./api";
import { handleAuthError } from "./authUtils";
import { normalizeGhanaPhone, validateBusinessName } from "./authValidators";
import { clearSignupChoice, readSignupChoice } from "./plans";
import AuthShell from "./ui/AuthShell";
import Field from "./ui/Field";
import { PlanPicker, ShopTypeSelect, SignupAside } from "./Signup";

// After Google sign-up: the shop details email sign-up asks for up front.
export default function CompleteVendorProfile({ user, onRegistered }) {
    const saved = readSignupChoice();
    const [plan, setPlan] = useState(saved.plan);
    const [industry, setIndustry] = useState(saved.industry);
    const [businessName, setBusinessName] = useState("");
    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    async function handleSubmit() {
        const e = {};
        if (!industry) e.industry = "Choose the kind of shop";
        const bn = validateBusinessName(businessName);
        if (!bn.ok) e.businessName = bn.message;
        const ph = normalizeGhanaPhone(phone);
        if (ph.error) e.phone = ph.error;
        setFieldErrors(e);
        if (Object.keys(e).length) return;

        setLoading(true);
        setError("");
        const name = bn.value;

        const avail = await checkBusinessAvailable(name, ph.display);
        if (avail.phoneTaken || avail.nameTaken) {
            setFieldErrors(p => ({
                ...p,
                ...(avail.phoneTaken ? { phone: "This phone number is already in use" } : {}),
                ...(avail.nameTaken ? { businessName: "This business name is already taken" } : {}),
            }));
            setLoading(false);
            return;
        }

        const base = { name, phone: ph.display, user_id: user.id, status: "pending" };
        let { error: ins } = await supabase.from("businesses").insert([{ ...base, plan, industry }]);
        if (ins && /plan|industry/i.test(ins.message || "") && /column|schema cache/i.test(ins.message || "")) {
            ({ error: ins } = await supabase.from("businesses").insert([base]));
        }

        if (ins) {
            if (await handleAuthError(ins)) return;
            setError(ins.message);
            setLoading(false);
            return;
        }

        await supabase.auth.updateUser({ data: { pending_business_name: null, pending_business_phone: null, pending_plan: null, pending_industry: null } });
        clearSignupChoice();
        onRegistered();
        setLoading(false);
    }

    const clr = key => setFieldErrors(p => ({ ...p, [key]: "" }));

    return (
        <AuthShell wide aside={<SignupAside planId={plan} />}>
            <form className="dx-stack" style={{ gap: 18 }} onSubmit={e => { e.preventDefault(); if (!loading) handleSubmit(); }} noValidate>
                <div className="dx-auth-head">
                    <h1 className="dx-title">Add your shop</h1>
                    <p className="dx-sub">You're signed in{user?.email ? <> as <strong>{user.email}</strong></> : null}. Tell us about your shop so we can check it.</p>
                </div>
                {error && <p className="dx-msg is-error" role="alert">{error}</p>}
                <fieldset className="dx-auth-group">
                    <legend className="dx-auth-legend">Your plan</legend>
                    <PlanPicker value={plan} onChange={setPlan} />
                </fieldset>
                <fieldset className="dx-auth-group">
                    <legend className="dx-auth-legend">Your shop</legend>
                    <ShopTypeSelect value={industry} onChange={v => { setIndustry(v); clr("industry"); }} error={fieldErrors.industry} />
                    <Field id="shop-name" label="Shop name" error={fieldErrors.businessName}>
                        <input id="shop-name" className={`dx-input${fieldErrors.businessName ? " is-invalid" : ""}`} value={businessName} onChange={e => { setBusinessName(e.target.value); clr("businessName"); }} placeholder="e.g. Auntie Esi's Kitchen" autoComplete="organization" aria-invalid={!!fieldErrors.businessName} />
                    </Field>
                    <Field id="shop-phone" label="Shop's WhatsApp number" error={fieldErrors.phone} hint="A Ghana number. We use it to reach you about your shop and its orders.">
                        <input id="shop-phone" className={`dx-input num${fieldErrors.phone ? " is-invalid" : ""}`} value={phone} onChange={e => { setPhone(e.target.value); clr("phone"); }} placeholder="024 400 0000" type="tel" inputMode="tel" autoComplete="tel" aria-invalid={!!fieldErrors.phone} />
                    </Field>
                </fieldset>
                <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={loading}>{loading ? "Saving…" : "Send for approval"}</button>
                <p className="dx-auth-fine">Wrong account? <button type="button" className="dx-link" onClick={() => supabase.auth.signOut().then(() => window.location.replace("/signup"))}>Sign out</button></p>
            </form>
        </AuthShell>
    );
}
