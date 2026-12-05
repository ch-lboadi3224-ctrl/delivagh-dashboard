// FAQs: answers the assistant gives word for word (returns, delivery areas, NHIS...).
import React, { useEffect, useState, useCallback } from "react";
import Icon from "../ui/Icon";
import { vendorApi } from "./vendorApi";

const EXAMPLES = [
    ["Do you deliver on Sundays?", "Yes, from 10am to 6pm."],
    ["Can I return an item?", "Unworn items with tags can be exchanged within 7 days."],
    ["Do you accept NHIS?", "Not at the moment. We accept MoMo and cash."],
];

export default function Faqs({ notify }) {
    const [faqs, setFaqs] = useState(null);
    const [editing, setEditing] = useState(null); // { id?, question, answer }
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try { setFaqs((await vendorApi("/faqs")).faqs); }
        catch (e) { notify?.("Could not load FAQs: " + e.message, "error"); setFaqs(f => f || []); }
    }, [notify]);
    useEffect(() => { load(); }, [load]);

    async function save(e) {
        e.preventDefault();
        if (!editing.question.trim() || !editing.answer.trim()) return;
        setSaving(true);
        try {
            if (editing.id) await vendorApi("/faqs/" + editing.id, { method: "PUT", body: editing });
            else await vendorApi("/faqs", { method: "POST", body: editing });
            notify?.("Saved. The assistant uses it from the next message.", "success");
            setEditing(null);
            await load();
        } catch (err) {
            notify?.(err.message, "error");
        } finally {
            setSaving(false);
        }
    }
    async function remove(f) {
        if (!window.confirm("Delete this answer?")) return;
        try { await vendorApi("/faqs/" + f.id, { method: "DELETE" }); await load(); }
        catch (err) { notify?.(err.message, "error"); }
    }

    return (
        <div>
            <div className="dx-page-head">
                <div>
                    <h1 className="dx-title">FAQs</h1>
                    <p className="dx-sub">Questions customers ask often. The assistant answers them exactly as you write them here.</p>
                </div>
                <button type="button" className="dx-btn is-primary" onClick={() => setEditing({ question: "", answer: "" })}><Icon name="plus" size={16} />Add answer</button>
            </div>

            <div className="dx-panel">
                {faqs === null ? (
                    <div className="dx-stack" style={{ padding: 16, gap: 8 }}>{[0, 1].map(i => <div key={i} className="dx-skel" style={{ height: 60 }} />)}</div>
                ) : faqs.length === 0 ? (
                    <div className="dx-empty">
                        <h3>No answers yet</h3>
                        <p>Add the questions you answer every day. Tap one to start from it:</p>
                        <div className="dx-stack" style={{ gap: 8, maxWidth: 440, margin: "16px auto 0", textAlign: "left" }}>
                            {EXAMPLES.map(([q, a]) => (
                                <button key={q} type="button" className="dx-btn is-block" style={{ justifyContent: "flex-start" }} onClick={() => setEditing({ question: q, answer: a })}>{q}</button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <ul className="dx-faqs">
                        {faqs.map(f => (
                            <li key={f.id} className="dx-faq">
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <p className="dx-faq-q">{f.question}</p>
                                    <p className="dx-faq-a">{f.answer}</p>
                                </div>
                                <div className="dx-row" style={{ flexWrap: "nowrap" }}>
                                    <button type="button" className="dx-icon-btn" aria-label={"Edit: " + f.question} onClick={() => setEditing({ ...f })}><Icon name="edit" size={16} /></button>
                                    <button type="button" className="dx-icon-btn" aria-label={"Delete: " + f.question} onClick={() => remove(f)}><Icon name="trash" size={16} /></button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {editing && (
                <div className="dx-overlay" onClick={e => { if (e.target === e.currentTarget) setEditing(null); }}>
                    <form className="dx-sheet" role="dialog" aria-modal="true" aria-label={editing.id ? "Edit answer" : "Add answer"} onSubmit={save}>
                        <div className="dx-sheet-head">
                            <h2 className="dx-title-sm" style={{ margin: 0 }}>{editing.id ? "Edit answer" : "Add answer"}</h2>
                            <button type="button" className="dx-icon-btn" aria-label="Close" onClick={() => setEditing(null)}><Icon name="close" /></button>
                        </div>
                        <div className="dx-sheet-body">
                            <label className="dx-field"><span className="dx-label">Question</span>
                                <input className="dx-input" value={editing.question} maxLength={300} autoFocus onChange={e => setEditing({ ...editing, question: e.target.value })} placeholder="Do you deliver to Kasoa?" /></label>
                            <label className="dx-field"><span className="dx-label">Answer</span>
                                <textarea className="dx-textarea" value={editing.answer} maxLength={2000} onChange={e => setEditing({ ...editing, answer: e.target.value })} placeholder="Yes, delivery to Kasoa is GHS 25 and takes about an hour." /></label>
                        </div>
                        <div className="dx-sheet-foot">
                            <button type="button" className="dx-btn" onClick={() => setEditing(null)}>Cancel</button>
                            <button type="submit" className="dx-btn is-primary" disabled={saving || !editing.question.trim() || !editing.answer.trim()}>{saving ? "Saving…" : "Save"}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
