import React, { useEffect, useRef } from "react";
import { startCloth } from "./weave";

// The woven cloth. Decorative, so it is hidden from screen readers.
// Without WebGL it falls back to a flat woven stripe in CSS (.cloth.is-flat).
export default function Cloth({ kind = "chopbar", className = "", thread, fringe, calm, woven }) {
    const ref = useRef(null);
    const cloth = useRef(null);
    useEffect(() => {
        cloth.current = startCloth(ref.current, { kind, thread, fringe, calm, woven });
        if (!cloth.current) ref.current.classList.add("is-flat");
        return () => cloth.current?.stop();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { cloth.current?.weave(kind); }, [kind]);
    return <canvas ref={ref} aria-hidden="true" className={"cloth " + className} />;
}
