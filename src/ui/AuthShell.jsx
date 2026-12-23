import React from "react";
import Cloth from "./Cloth.jsx";
import "./dash.css";
import "./auth.css";

export const HELP_WHATSAPP = "https://wa.me/233276295769?text=" + encodeURIComponent("Hi, I need help with my Delivagh account");

// The frame shared by sign in, sign up and "add your shop":
// a top bar back to the homepage, the form, and an example on the side (desktop only).
export default function AuthShell({ children, aside, cloth = "chopbar", alt, wide = false }) {
    return (
        <div className="dx" data-theme="light">
            <div className="dx-auth">
                <div className="dx-auth-main">
                    <header className="dx-auth-top">
                        <a href="/" className="dx-wordmark dx-auth-home" aria-label="Delivagh home">Delivagh<i>.</i></a>
                        {alt && <p className="dx-auth-alt"><span className="dx-hide-phone">{alt.text} </span><a className="dx-link" href={alt.href}>{alt.label}</a></p>}
                    </header>
                    <main className={"dx-auth-form" + (wide ? " is-wide" : "")}>
                        <div>{children}</div>
                    </main>
                    <footer className="dx-auth-foot">
                        <a href="/">Home</a>
                        <a href="/terms">Terms</a>
                        <a href="/privacy">Privacy</a>
                        <a href={HELP_WHATSAPP} target="_blank" rel="noreferrer">Help on WhatsApp</a>
                    </footer>
                </div>
                {aside && <aside className="dx-auth-side"><Cloth kind={cloth} /><div className="dx-auth-label">{aside}</div></aside>}
            </div>
        </div>
    );
}

export const GoogleIcon = () => (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.283 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.591 6.115 29.018 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/><path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.591 6.115 29.018 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c5.265 0 9.61-3.527 11.191-8.36l6.57 5.045C40.556 39.661 32.831 44 24 44z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/></svg>
);
