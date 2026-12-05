import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { normalizeEmail } from "./authValidators";
import { authReturnUrl } from "./plans";
import AuthShell, { GoogleIcon } from "./ui/AuthShell";
import Icon from "./ui/Icon";

const STATUS_MESSAGES = {
    pending: { tone: "attn", text: "Your shop is still waiting for approval. You can sign in once it's approved." },
    rejected: { tone: "error", text: "Your shop wasn't approved. Message us on WhatsApp if you think this is a mistake." },
    suspended: { tone: "error", text: "Your shop is suspended. Message us on WhatsApp to sort it out." },
};

function LoginAside() {
    return (
        <>
            <h2>Your assistant kept answering while you were away.</h2>
            <p>Sign in to see new orders, the chats it handed to you, and today's sales.</p>
            <div className="dx-auth-demo" aria-hidden="true">
                <div className="dx-phone">
                    <div className="who">A customer and Mama's Kitchen on WhatsApp</div>
                    <div className="msg out">Good evening, do you have waakye today?<small>19:02</small></div>
                    <div className="msg in">Good evening! Yes, waakye with egg and wele is GHS 35. Pickup or delivery?<small>19:02</small></div>
                    <div className="msg out">Delivery to Dansoman, 2 packs<small>19:03</small></div>
                    <div className="msg in">That's GHS 70 plus GHS 10 delivery. I'll send the MoMo prompt now 🙏<small>19:03</small></div>
                </div>
                <div className="dx-auth-flag">
                    <span className="dx-auth-flag-icon"><Icon name="chat" size={17} /></span>
                    <span><strong>1 chat waiting for you</strong><span>Asked for a refund on a late order</span></span>
                </div>
            </div>
        </>
    );
}

export default function Login({ notice = "" }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [statusMsg, setStatusMsg] = useState(null);
    const [showPass, setShowPass] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [resendMsg, setResendMsg] = useState("");
    const [showResendButton, setShowResendButton] = useState(false);
    const [forgotMode, setForgotMode] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [forgotSent, setForgotSent] = useState(false);
    const [forgotLoading, setForgotLoading] = useState(false);

    // Already signed in (for example after a Google sign-in)? Go straight to the dashboard.
    useEffect(() => {
        if (!supabase || window.location.pathname.replace(/\/+$/, "") !== "/login") return;
        supabase.auth.getSession().then(({ data }) => {
            if (data?.session) window.location.replace("/dashboard");
        });
    }, []);

    async function handleGoogle() {
        setError("");
        setResendMsg("");
        const { error: oerr } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: authReturnUrl("/dashboard") } });
        if (oerr) setError(oerr.message);
    }

    async function handleResendConfirmation() {
        const em = normalizeEmail(email);
        if (!em.ok) {
            setResendMsg("");
            setError("Enter the email you signed up with, then tap the button again.");
            return;
        }
        setResendLoading(true);
        setResendMsg("");
        setError("");
        const { error: rerr } = await supabase.auth.resend({ type: "signup", email: em.value, options: { emailRedirectTo: authReturnUrl("/dashboard") } });
        setResendLoading(false);
        if (rerr) setError(rerr.message);
        else setResendMsg("Check your inbox for a new confirmation link.");
    }

    async function handleLogin() {
        setResendMsg("");
        setStatusMsg(null);
        const em = normalizeEmail(email);
        if (!em.ok) {
            setShowResendButton(false);
            setError(em.message);
            document.getElementById("login-email")?.focus();
            return;
        }
        if (!password) {
            setShowResendButton(false);
            setError("Enter your password.");
            document.getElementById("login-password")?.focus();
            return;
        }
        setLoading(true);
        setError("");
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email: em.value, password });
        if (authError) {
            const lower = (authError.message || "").toLowerCase();
            const unconfirmed = lower.includes("confirm") || lower.includes("verified");
            let msg = authError.message;
            if (unconfirmed) msg = "Confirm your email first. Open the link we sent you, or send a new one below.";
            else if (lower.includes("invalid login credentials")) msg = "That email and password don't match. Check them, or reset your password.";
            setError(msg);
            setShowResendButton(unconfirmed);
            setLoading(false);
            return;
        }

        const { data: bizData } = await supabase.from("businesses").select("status").eq("user_id", data.user.id).limit(1);
        const status = bizData?.[0]?.status;
        if (STATUS_MESSAGES[status]) {
            await supabase.auth.signOut();
            setShowResendButton(false);
            setStatusMsg(STATUS_MESSAGES[status]);
            setLoading(false);
            return;
        }
        window.location.replace("/dashboard");
    }

    async function sendReset(e) {
        e.preventDefault();
        const em = normalizeEmail(forgotEmail);
        if (!em.ok) {
            setError(em.message);
            return;
        }
        setForgotLoading(true);
        setError("");
        const { error: rerr } = await supabase.auth.resetPasswordForEmail(em.value, { redirectTo: authReturnUrl("/reset-password") });
        setForgotLoading(false);
        if (!rerr) setForgotSent(true);
        else setError(rerr.message);
    }

    const alt = { text: "New to Delivagh?", href: "/signup", label: "Create an account" };
    const backToSignIn = () => { setForgotMode(false); setForgotSent(false); setForgotEmail(""); setError(""); };

    if (forgotMode) {
        return (
            <AuthShell alt={alt} aside={<LoginAside />}>
                <div className="dx-stack" style={{ gap: 18 }}>
                    <div className="dx-auth-head">
                        <h1 className="dx-title">Reset your password</h1>
                        <p className="dx-sub">We'll email you a link to set a new one.</p>
                    </div>
                    {forgotSent ? (
                        <>
                            <p className="dx-msg is-ok" role="status">If <strong>{normalizeEmail(forgotEmail).value}</strong> has an account, the link is on its way. Check your spam folder too.</p>
                            <button type="button" className="dx-btn is-lg is-block" onClick={backToSignIn}>Back to sign in</button>
                        </>
                    ) : (
                        <form className="dx-stack" style={{ gap: 14 }} noValidate onSubmit={sendReset}>
                            <div className="dx-field">
                                <label className="dx-label" htmlFor="forgot-email">Email</label>
                                <input id="forgot-email" className="dx-input" type="email" autoComplete="email" autoFocus value={forgotEmail} onChange={e => { setForgotEmail(e.target.value); setError(""); }} placeholder="you@example.com" />
                            </div>
                            {error && <p className="dx-msg is-error" role="alert">{error}</p>}
                            <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={forgotLoading}>{forgotLoading ? "Sending…" : "Send reset link"}</button>
                            <button type="button" className="dx-btn is-ghost is-block" onClick={backToSignIn}>Back to sign in</button>
                        </form>
                    )}
                </div>
            </AuthShell>
        );
    }

    return (
        <AuthShell alt={alt} aside={<LoginAside />}>
            <div className="dx-stack" style={{ gap: 18 }}>
                <div className="dx-auth-head">
                    <h1 className="dx-title">Welcome back</h1>
                    <p className="dx-sub">Sign in to your shop's dashboard.</p>
                </div>
                {notice && !statusMsg && <p className="dx-msg is-attn" role="status">{notice}</p>}
                {statusMsg && <p className={"dx-msg is-" + statusMsg.tone} role="alert">{statusMsg.text}</p>}
                {error && <p className="dx-msg is-error" role="alert">{error}</p>}
                {resendMsg && <p className="dx-msg is-ok" role="status">{resendMsg}</p>}

                <button type="button" className="dx-btn is-lg is-block" onClick={handleGoogle}><GoogleIcon />Continue with Google</button>
                <div className="dx-or">or with email</div>
                <form className="dx-stack" style={{ gap: 14 }} noValidate onSubmit={e => { e.preventDefault(); if (!loading) handleLogin(); }}>
                    <div className="dx-field">
                        <label className="dx-label" htmlFor="login-email">Email</label>
                        <input id="login-email" className="dx-input" type="email" autoComplete="email" value={email} onChange={e => { setShowResendButton(false); setError(""); setEmail(e.target.value); }} placeholder="you@example.com" />
                    </div>
                    <div className="dx-field">
                        <div className="dx-spread">
                            <label className="dx-label" htmlFor="login-password">Password</label>
                            <button type="button" className="dx-link" onClick={() => { setForgotMode(true); setForgotEmail(email); setError(""); }}>Forgot password?</button>
                        </div>
                        <div className="dx-pass">
                            <input id="login-password" className="dx-input" type={showPass ? "text" : "password"} autoComplete="current-password" value={password} onChange={e => { setShowResendButton(false); setError(""); setPassword(e.target.value); }} />
                            <button type="button" onClick={() => setShowPass(p => !p)} aria-label={showPass ? "Hide password" : "Show password"}>{showPass ? "Hide" : "Show"}</button>
                        </div>
                    </div>
                    <button type="submit" className="dx-btn is-primary is-lg is-block" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
                </form>
                {showResendButton && (
                    <button type="button" className="dx-btn is-block" onClick={handleResendConfirmation} disabled={resendLoading}>{resendLoading ? "Sending…" : "Send the confirmation email again"}</button>
                )}
            </div>
        </AuthShell>
    );
}
