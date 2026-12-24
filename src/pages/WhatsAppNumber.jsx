// Which WhatsApp number the shop's customers write to: the shared Delivagh
// number, or the shop's own number connected through Meta's Embedded Signup.
// The owner keeps using the WhatsApp Business app on that number; what they
// type there shows in Chats.
import React, { useCallback, useEffect, useRef, useState } from "react";
import Icon from "../ui/Icon";
import { vendorApi } from "./vendorApi";

const SDK_URL = "https://connect.facebook.net/en_US/sdk.js";

let sdkPromise = null;
function loadFacebookSdk(appId, version) {
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
        window.fbAsyncInit = () => {
            window.FB.init({ appId, autoLogAppEvents: true, xfbml: false, version });
            resolve(window.FB);
        };
        const s = document.createElement("script");
        s.src = SDK_URL;
        s.async = true;
        s.defer = true;
        s.crossOrigin = "anonymous";
        s.onerror = () => { sdkPromise = null; reject(new Error("Could not load Facebook. Check your internet and try again.")); };
        document.body.appendChild(s);
    });
    return sdkPromise;
}

// Runs Embedded Signup. Resolves with { code, phone_number_id, waba_id, coexistence },
// or null when the owner closes the window before finishing.
function runEmbeddedSignup(FB, configId) {
    return new Promise((resolve, reject) => {
        let session = null;
        let code = null;
        let settled = false;
        const finish = value => {
            if (settled) return;
            settled = true;
            window.removeEventListener("message", onMessage);
            value instanceof Error ? reject(value) : resolve(value);
        };
        const tryFinish = () => { if (code && session) finish({ code, ...session }); };

        function onMessage(event) {
            let host = "";
            try { host = new URL(event.origin).hostname; } catch { return; }
            if (host !== "facebook.com" && !host.endsWith(".facebook.com")) return;
            let data;
            try { data = typeof event.data === "string" ? JSON.parse(event.data) : event.data; } catch { return; }
            if (data?.type !== "WA_EMBEDDED_SIGNUP") return;
            if (data.event === "FINISH" || data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING") {
                session = {
                    phone_number_id: data.data?.phone_number_id,
                    waba_id: data.data?.waba_id,
                    coexistence: data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
                };
                tryFinish();
            } else if (data.event === "CANCEL") {
                finish(null);
            } else if (data.event === "ERROR") {
                finish(new Error(data.data?.error_message || "WhatsApp could not finish the setup."));
            }
        }
        window.addEventListener("message", onMessage);

        // The callback must not be async (the SDK rejects it).
        FB.login(response => {
            code = response?.authResponse?.code || null;
            if (!code) return finish(null);
            // The number's ids arrive as a message from the window; give it a moment.
            tryFinish();
            setTimeout(() => finish(session ? { code, ...session } : new Error("WhatsApp did not say which number was connected. Please try again.")), 8000);
        }, {
            config_id: configId,
            response_type: "code",
            override_default_response_type: true,
            extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" },
        });
    });
}

export default function WhatsAppNumber({ businessName, notify }) {
    const [info, setInfo] = useState(null);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const mounted = useRef(true);
    useEffect(() => () => { mounted.current = false; }, []);

    const load = useCallback(async () => {
        try {
            const d = await vendorApi("/whatsapp" + (businessName ? "?business_name=" + encodeURIComponent(businessName) : ""));
            if (mounted.current) setInfo(d);
        } catch (e) {
            if (mounted.current) setInfo({ account: null, signup: null, failed: e.message });
        }
    }, [businessName]);
    useEffect(() => { load(); }, [load]);

    async function connect() {
        setError("");
        setBusy("connect");
        try {
            const { signup } = info;
            const result = signup.preview
                ? { code: "preview", phone_number_id: "5551", waba_id: "7771", coexistence: true }
                : await runEmbeddedSignup(await loadFacebookSdk(signup.app_id, signup.graph_version), signup.config_id);
            if (!result) { setBusy(""); return; }
            setBusy("saving");
            const d = await vendorApi("/whatsapp/connect", { method: "POST", body: { ...result, business_name: businessName } });
            notify?.("Your WhatsApp number is connected", "success");
            setInfo(i => ({ ...i, account: d.account, last: null }));
        } catch (e) {
            setError(e.message);
        } finally {
            if (mounted.current) setBusy("");
        }
    }

    async function disconnect() {
        if (!window.confirm("Disconnect your number? Customers will need to message the Delivagh number to reach your assistant.")) return;
        setError("");
        setBusy("disconnect");
        try {
            await vendorApi("/whatsapp/disconnect", { method: "POST", body: { business_name: businessName } });
            notify?.("Your number is disconnected", "success");
            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            if (mounted.current) setBusy("");
        }
    }

    if (!info) return <section className="dx-panel"><div className="dx-skel" style={{ height: 150 }} /></section>;
    const acct = info.account;

    return (
        <section className="dx-panel dx-wa" aria-labelledby="dx-wa-title">
            <div className="dx-panel-head">
                <p className="dx-panel-title" id="dx-wa-title">Your WhatsApp number</p>
                {acct && <span className="dx-tag is-accent">Connected</span>}
            </div>
            <div className="dx-panel-body dx-stack" style={{ gap: 14 }}>
                {error && <p className="dx-msg is-error" role="alert">{error}</p>}

                {acct ? (
                    <>
                        <div className="dx-wa-number">
                            <span className="dx-wa-icon" aria-hidden="true"><Icon name="chat" size={20} /></span>
                            <div>
                                <p className="dx-wa-big num">{acct.display_phone_number || "Your number"}</p>
                                <p className="dx-cell-sub">{acct.verified_name ? acct.verified_name + ", " : ""}customers message this number</p>
                            </div>
                        </div>
                        <ul className="dx-wa-points">
                            <li><Icon name="check" size={14} />The assistant answers here, from your own number.</li>
                            {acct.coexistence && <li><Icon name="check" size={14} />You can still chat from the WhatsApp Business app on your phone. Open it at least every two weeks so it stays linked.</li>}
                            {acct.coexistence && <li><Icon name="check" size={14} />When you reply from the app, the chat shows in Chats and the assistant leaves that customer to you. If they write again and wait 1 hour without a reply, it helps them again.</li>}
                        </ul>
                        <div className="dx-row">
                            <button type="button" className="dx-btn is-ghost" onClick={disconnect} disabled={!!busy}>{busy === "disconnect" ? "Disconnecting…" : "Disconnect number"}</button>
                        </div>
                    </>
                ) : (
                    <>
                        <p className="dx-wa-lead">Right now your customers reach your assistant on the <strong>Delivagh number</strong>. Connect your shop's own WhatsApp number so they can message you where they already do.</p>
                        <ul className="dx-wa-points">
                            <li><Icon name="check" size={14} />Keep using the WhatsApp Business app on your phone, with your chats and contacts.</li>
                            <li><Icon name="check" size={14} />The assistant answers on the same number, and your replies from the app show in Chats.</li>
                            <li><Icon name="check" size={14} />Takes about 5 minutes. You need a Facebook account and WhatsApp Business app version 2.24.17 or newer.</li>
                        </ul>
                        {info.last?.last_error && <p className="dx-hint">Last time: {info.last.last_error}</p>}
                        <div className="dx-row" style={{ gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                            <button type="button" className="dx-btn is-primary" onClick={connect} disabled={!info.signup || !!busy}>
                                <Icon name="chat" size={16} />
                                {busy === "connect" ? "Finish the steps in the Facebook window…" : busy === "saving" ? "Connecting…" : "Connect your WhatsApp number"}
                            </button>
                            {!info.signup && <span className="dx-hint">{info.failed ? "Could not check your number. Refresh to try again." : "Coming soon: Delivagh is finishing its setup with Meta."}</span>}
                        </div>
                        {busy === "connect" && <p className="dx-hint">A Facebook window has opened. Log in, choose your business, and pick “Connect your existing WhatsApp Business app”. Then scan the code with the WhatsApp Business app on your phone.</p>}
                    </>
                )}
            </div>
        </section>
    );
}
