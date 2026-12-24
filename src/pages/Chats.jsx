// Chats: every WhatsApp conversation the assistant has had, and the ones waiting
// for a person. The owner can take a chat over, reply from here, and hand it back.
// Layout after two-pane support inboxes (queue + thread + reply box).
import React, { useEffect, useRef, useState, useCallback } from "react";
import Icon from "../ui/Icon";
import { vendorApi, localPhone, ago } from "./vendorApi";

const FILTERS = [
    { id: "all", label: "All" },
    { id: "human", label: "Waiting for you" },
    { id: "bot", label: "Bot answering" },
];
const SENDER = { customer: "Customer", bot: "Assistant", owner: "You", system: "" };

export default function Chats({ notify, onWaitingChange }) {
    const [chats, setChats] = useState(null);
    const [filter, setFilter] = useState("all");
    const [query, setQuery] = useState("");
    const [openId, setOpenId] = useState(null);
    const [thread, setThread] = useState(null);
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const endRef = useRef(null);

    const loadChats = useCallback(async () => {
        try {
            const { chats } = await vendorApi("/chats");
            setChats(chats);
            setError("");
            onWaitingChange?.(chats.filter(c => c.status === "human").length);
        } catch (e) {
            setError(e.message);
            setChats(c => c || []);
        }
    }, [onWaitingChange]);

    const loadThread = useCallback(async id => {
        try { setThread(await vendorApi("/chats/" + id + "/messages")); }
        catch (e) { notify?.("Could not open the chat: " + e.message, "error"); }
    }, [notify]);

    useEffect(() => {
        loadChats();
        const t = setInterval(loadChats, 10000);
        return () => clearInterval(t);
    }, [loadChats]);
    useEffect(() => {
        if (!openId) { setThread(null); return; }
        loadThread(openId);
        const t = setInterval(() => loadThread(openId), 6000);
        return () => clearInterval(t);
    }, [openId, loadThread]);
    useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [thread?.messages?.length]);

    async function act(path, body, done) {
        setBusy(true);
        try {
            await vendorApi("/chats/" + openId + path, { method: "POST", body });
            done?.();
            await Promise.all([loadThread(openId), loadChats()]);
        } catch (e) {
            notify?.(e.message, "error");
        } finally {
            setBusy(false);
        }
    }
    const send = e => {
        e.preventDefault();
        if (!draft.trim()) return;
        act("/reply", { message: draft.trim() }, () => setDraft(""));
    };

    const q = query.trim().toLowerCase();
    const shown = (chats || []).filter(c => (filter === "all" || c.status === filter)
        && (!q || (c.customer_name || "").toLowerCase().includes(q) || localPhone(c.customer_phone).includes(q.replace(/\D/g, "") || "~")));
    const waiting = (chats || []).filter(c => c.status === "human").length;
    const chat = thread?.chat;
    // The owner had not replied for an hour, so the assistant is helping again. Still waiting for the owner.
    const botIsBack = chat?.status === "human" && !!chat.bot_resumed_at;

    return (
        <div>
            <div className="dx-page-head">
                <div>
                    <h1 className="dx-title">Chats</h1>
                    <p className="dx-sub">Your assistant answers customers on WhatsApp. Step in when a chat needs you.</p>
                </div>
                {waiting > 0 && <span className="dx-status-pill is-attn"><span className="dx-count">{waiting}</span>waiting for you</span>}
            </div>

            <div className={"dx-inbox" + (openId ? " has-open" : "")}>
                <section className="dx-inbox-list dx-panel" aria-label="Conversations">
                    <div className="dx-inbox-tools">
                        <input className="dx-input" type="search" placeholder="Search name or number" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search chats" />
                        <div className="dx-seg" role="radiogroup" aria-label="Filter chats">
                            {FILTERS.map(f => (
                                <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} onClick={() => setFilter(f.id)}>
                                    {f.label}{f.id === "human" && waiting > 0 ? ` (${waiting})` : ""}
                                </button>
                            ))}
                        </div>
                    </div>
                    {error && <p className="dx-msg is-error" style={{ margin: 12 }}>{error}</p>}
                    {chats === null ? (
                        <div className="dx-stack" style={{ padding: 12, gap: 8 }}>{[0, 1, 2, 3].map(i => <div key={i} className="dx-skel" style={{ height: 52 }} />)}</div>
                    ) : shown.length === 0 ? (
                        <div className="dx-empty"><h3>{filter === "human" ? "Nobody is waiting" : "No chats yet"}</h3>
                            <p>{filter === "human" ? "When the assistant hands a chat to you, it shows up here and on your WhatsApp." : "Chats appear here once customers message your shop on WhatsApp."}</p></div>
                    ) : (
                        <ul className="dx-inbox-rows">
                            {shown.map(c => (
                                <li key={c.id}>
                                    <button type="button" className="dx-inbox-row" aria-current={openId === c.id ? "true" : undefined} onClick={() => setOpenId(c.id)}>
                                        <div className="dx-avatar">{(c.customer_name || "?").charAt(0).toUpperCase()}</div>
                                        <div className="dx-inbox-row-main">
                                            <div className="dx-spread">
                                                <span className="dx-inbox-name truncate">{c.customer_name || localPhone(c.customer_phone)}</span>
                                                <span className="dx-cell-sub num">{ago(c.last_message_at)}</span>
                                            </div>
                                            <div className="dx-spread" style={{ gap: 8 }}>
                                                <span className="dx-cell-sub truncate">{c.last_message ? (SENDER[c.last_message.sender] && c.last_message.sender !== "customer" ? SENDER[c.last_message.sender] + ": " : "") + (c.last_message.body || "") : c.handoff_reason || ""}</span>
                                                {c.status === "human" && <span className="dx-tag is-attn">You</span>}
                                            </div>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="dx-thread dx-panel" aria-label="Conversation">
                    {!openId ? (
                        <div className="dx-empty" style={{ margin: "auto" }}><Icon name="chat" size={28} /><h3>Pick a chat</h3><p>See what the assistant said, and step in if needed.</p></div>
                    ) : !chat ? (
                        <div className="dx-empty" style={{ margin: "auto" }}><p>Loading…</p></div>
                    ) : (
                        <>
                            <header className="dx-thread-head">
                                <button type="button" className="dx-icon-btn dx-show-phone" aria-label="Back to chats" onClick={() => setOpenId(null)}><Icon name="chevronLeft" /></button>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div className="dx-inbox-name truncate">{chat.customer_name || localPhone(chat.customer_phone)}</div>
                                    <div className="dx-cell-sub num">{localPhone(chat.customer_phone)}, {botIsBack ? "assistant is helping until you reply" : chat.status === "human" ? "you are answering" : "assistant is answering"}</div>
                                </div>
                                {botIsBack && <button type="button" className="dx-btn is-sm" disabled={busy} onClick={() => act("/takeover", { reason: chat.handoff_reason })}>Take over</button>}
                                {chat.status === "human"
                                    ? <button type="button" className="dx-btn is-sm" disabled={busy} onClick={() => act("/handback")}><Icon name="bot" size={16} /><span>Hand back<span className="dx-hide-phone"> to assistant</span></span></button>
                                    : <button type="button" className="dx-btn is-sm" disabled={busy} onClick={() => act("/takeover")}>Take over</button>}
                            </header>
                            {chat.status === "human" && chat.handoff_reason && (
                                <div className="dx-note-flag" style={{ margin: "12px 16px 0" }}><strong>Why it's with you:</strong> {chat.handoff_reason}{botIsBack && <><br />You had not replied after 1 hour, so the assistant is helping with normal orders and bookings. It goes quiet when you reply.</>}</div>
                            )}
                            <ol className="dx-thread-body">
                                {thread.messages.map(m => m.sender === "system" ? (
                                    <li key={m.id} className="dx-thread-sys">{m.body}, {ago(m.created_at)}</li>
                                ) : (
                                    <li key={m.id} className={"dx-bubble-row is-" + m.sender}>
                                        <div className="dx-msg-bubble">
                                            <span className="dx-msg-who">{SENDER[m.sender]}</span>
                                            <p>{m.body}</p>
                                            <time className="num">{new Date(m.created_at).toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" })}</time>
                                        </div>
                                    </li>
                                ))}
                                <li ref={endRef} aria-hidden="true" />
                            </ol>
                            <form className="dx-composer" onSubmit={send}>
                                <textarea className="dx-textarea" rows={2} value={draft} onChange={e => setDraft(e.target.value)}
                                    placeholder={chat.status === "human" && !botIsBack ? "Reply on WhatsApp as your shop" : "Replying takes the chat over from the assistant"}
                                    onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e); }} aria-label="Reply" />
                                <button type="submit" className="dx-btn is-primary" disabled={busy || !draft.trim()}>Send</button>
                            </form>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
