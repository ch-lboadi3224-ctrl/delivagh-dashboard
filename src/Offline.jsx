// Shown instead of the site while Delivagh has switched it off in the admin page.
import React from "react";
import { SitePage } from "./ui/Site";

export default function Offline({ message }) {
  return (
    <SitePage>
      <main className="st-wrap st-doc" style={{ minHeight: "70vh", display: "flex", flexDirection: "column", justifyContent: "center", maxWidth: 560 }}>
        <p className="st-eyebrow">Delivagh</p>
        <h1 className="st-h1">We'll be back soon</h1>
        <p style={{ fontSize: 17, lineHeight: 1.6 }}>
          {message || "The Delivagh website is down for a short while. Please check back later."}
        </p>
        <p style={{ marginTop: 24 }}><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
      </main>
    </SitePage>
  );
}
