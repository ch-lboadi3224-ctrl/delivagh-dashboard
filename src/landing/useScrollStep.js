import { useEffect, useState } from "react";

// Progress (0 to 1) of a tall section with a sticky stage inside it. The exact
// value goes to the element as --p for CSS; React only hears about whole steps.
export default function useScrollStep(ref, steps) {
    const [step, setStep] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        let raf = 0;
        const read = () => {
            raf = 0;
            const r = el.getBoundingClientRect();
            const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)));
            el.style.setProperty("--p", p.toFixed(4));
            setStep(Math.min(steps - 1, Math.floor(p * steps * 0.999)));
        };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
        read();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
    }, [ref, steps]);
    return step;
}
