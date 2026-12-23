// Moving pieces of the dashboard. See transition.js for page and theme changes.
import React from "react";
import { still } from "./transition";

/**
 * Children marked with data-flip="id" glide from where they were to where they
 * are now whenever `sig` changes. Works across parents, so an accepted order
 * travels from its ticket to the "In progress" list.
 */
export class Flip extends React.Component {
    ref = React.createRef();
    getSnapshotBeforeUpdate(prev) {
        if (prev.sig === this.props.sig || still()) return null;
        const map = new Map();
        this.ref.current?.querySelectorAll("[data-flip]").forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.width) map.set(el.dataset.flip, r);
        });
        return map;
    }
    componentDidUpdate(_p, _s, before) {
        if (!before) return;
        this.ref.current?.querySelectorAll("[data-flip]").forEach(el => {
            const now = el.getBoundingClientRect();
            if (!now.width) return;
            const was = before.get(el.dataset.flip);
            if (!was) return;
            const dx = was.left - now.left, dy = was.top - now.top;
            if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
            el.style.zIndex = 3;
            const a = el.animate(
                [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
                { duration: 380, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
            );
            const done = () => { el.style.zIndex = ""; };
            a.onfinish = done; a.oncancel = done;
        });
    }
    render() {
        const { sig: _sig, children, ...rest } = this.props;
        return <div ref={this.ref} {...rest}>{children}</div>;
    }
}

/** A block that slides to whichever child is current. `axis` is "y" (sidebar) or "x" (phone tabs). */
export function Marker({ watch, axis = "y", className }) {
    const ref = React.useRef(null);
    React.useLayoutEffect(() => {
        const el = ref.current;
        const place = () => {
            const cur = el.parentElement.querySelector('[aria-current="page"]');
            el.style.opacity = cur ? 1 : 0;
            if (!cur) return;
            el.style.transform = axis === "y" ? `translateY(${cur.offsetTop}px)` : `translateX(${cur.offsetLeft + cur.offsetWidth / 2}px)`;
            if (axis === "y") el.style.height = cur.offsetHeight + "px";
        };
        place();
        const ro = new ResizeObserver(place);
        ro.observe(el.parentElement);
        return () => ro.disconnect();
    }, [watch, axis]);
    return <span ref={ref} className={className} aria-hidden="true" />;
}

/** Short messages at the bottom of the screen: what an action did, or why it failed. */
export function Toasts({ items }) {
    const [gone, setGone] = React.useState(() => new Set());
    // The same message twice (a retry that failed again) shows once.
    const show = items.filter((n, i) => n.type !== "new" && !gone.has(n.id) && items.findIndex(m => m.message === n.message && !gone.has(m.id)) === i).slice(0, 3);
    const newest = show[0]?.id;
    React.useEffect(() => {
        if (!newest) return undefined;
        const failed = items.find(n => n.id === newest)?.type === "error";
        const t = setTimeout(() => setGone(g => new Set([...g, ...items.filter(n => n.id <= newest).map(n => n.id)])), failed ? 8000 : 3500);
        return () => clearTimeout(t);
    }, [newest]); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <div className="dx-toasts" role="status">
            {show.map((n, i) => (
                <button key={n.id} type="button" className={"dx-note-toast" + (n.type === "error" ? " is-error" : "")} style={{ "--i": i }}
                    aria-label={n.message + ". Dismiss"} onClick={() => setGone(g => new Set([...g, n.id]))}>
                    <i aria-hidden="true" />{n.message}
                </button>
            ))}
        </div>
    );
}
