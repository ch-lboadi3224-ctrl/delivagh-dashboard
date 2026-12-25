import React from "react";

// A labelled form field with its error or hint.
export default function Field({ id, label, error, hint, children }) {
    return (
        <div className="dx-field">
            <label className="dx-label" htmlFor={id} style={error ? { color: "var(--danger)" } : undefined}>{label}</label>
            {children}
            {error ? <span id={id + "-err"} className="dx-hint danger-text" role="alert">{error}</span> : hint ? <span id={id + "-hint"} className="dx-hint">{hint}</span> : null}
        </div>
    );
}
