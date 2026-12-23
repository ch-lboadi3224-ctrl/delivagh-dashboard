// Motion helpers for the dashboard. All optional polish: without browser support,
// or with reduced motion, the change simply happens at once.
import { flushSync } from "react-dom";

export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Run a state change inside a view transition. `kind` becomes a class on <html> while it runs. */
export function transition(kind, change) {
    if (!document.startViewTransition || still() || document.hidden) { change(); return null; }
    const root = document.documentElement;
    const cls = "vt-" + kind;
    root.classList.add(cls);
    const vt = document.startViewTransition(() => flushSync(change));
    vt.ready.catch(() => {});
    vt.finished.catch(() => {}).finally(() => root.classList.remove(cls));
    return vt;
}

/** Switch light and dark with a circle that opens from the button that was pressed. */
export function themeSweep(event, change) {
    const r = event.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const vt = transition("theme", change);
    if (!vt) return;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    vt.ready.then(() => document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 480, easing: "cubic-bezier(0.77, 0, 0.175, 1)", pseudoElement: "::view-transition-new(root)" },
    )).catch(() => {});
}
