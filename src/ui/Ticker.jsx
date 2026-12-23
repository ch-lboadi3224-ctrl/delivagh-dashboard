import React, { useEffect, useRef, useState } from "react";

const fmt = (n, d) => n.toLocaleString("en-GH", { minimumFractionDigits: d, maximumFractionDigits: d });

/** A number that counts to its new value when it changes. Screen readers get the final value. */
export default function Ticker({ value, decimals = 2, ms = 700 }) {
    const target = Number(value) || 0;
    const [now, setNow] = useState(target);
    const from = useRef(0);
    const first = useRef(true);
    useEffect(() => {
        const start = first.current ? 0 : from.current;
        first.current = false;
        const span = start === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
        let raf; const t0 = performance.now();
        const tick = t => {
            const p = span ? Math.min(1, Math.max(0, (t - t0) / span)) : 1;
            const v = p === 1 ? target : start + (target - start) * (1 - Math.pow(1 - p, 4));
            from.current = v; setNow(v);
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, ms]);
    return <><span aria-hidden="true">{fmt(now, decimals)}</span><span className="sr-only">{fmt(target, decimals)}</span></>;
}
