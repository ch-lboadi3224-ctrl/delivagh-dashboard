import React, { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

// Three short, silent product clips made from the real chat and dashboard UI
// (scripts and renderer kept with the design files; no stock footage).
const CLIPS = [
    {
        id: "orders", title: "A customer orders", text: "It answers, works out the total, sends the MoMo prompt and tells you when it's paid.", size: "1.6 MB",
        transcript: "A customer asks Mama's Kitchen if there is waakye. The assistant gives the price and asks pickup or delivery. The customer wants 2 packs delivered to Dansoman. The assistant adds GHS 10 delivery, a total of GHS 80, and sends the MoMo prompt. The order appears on the dashboard as waiting for payment, then as paid with MoMo.",
    },
    {
        id: "handoff", title: "It hands a chat to you", text: "When a question needs a person, it says so and passes the chat to you with the reason.", size: "1.6 MB",
        transcript: "A customer asks Grace Pharmacy whether a cough syrup is safe with blood pressure medicine. The assistant says this is a question for the pharmacist and passes the chat on. The owner sees a chat waiting, taps Take over, and replies to the customer herself.",
    },
    {
        id: "numbers", title: "You ask for your numbers", text: "Text it from your own phone to hear today's sales or record what you spent.", size: "1.6 MB",
        transcript: "The owner asks the assistant how much the shop sold today. It answers: 14 orders and GHS 1,240 in sales. The owner says they spent 150 on gas. The assistant records it, and the profit on the Money page drops from GHS 1,215 to GHS 1,065.",
    },
];

function quietMode() {
    if (typeof window === "undefined") return true;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = navigator.connection?.saveData;
    return !!(reduced || saveData);
}

export default function WatchVideos() {
    const [active, setActive] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [near, setNear] = useState(() => !("IntersectionObserver" in window));   // section is close to the screen: OK to load the video
    const [quiet] = useState(quietMode);       // reduced motion or data saver: wait for a tap
    const wrapRef = useRef(null);
    const videoRef = useRef(null);
    const visibleRef = useRef(false);

    const nearRef = useRef(!("IntersectionObserver" in window));
    const pausedByUser = useRef(false);
    const tryPlay = () => {
        const v = videoRef.current;
        if (v && nearRef.current && visibleRef.current && !quiet && !pausedByUser.current) v.play().catch(() => {});
    };

    // Load nothing until the section is near; play only while it is on screen.
    useEffect(() => {
        const el = wrapRef.current;
        if (!el || !("IntersectionObserver" in window)) return undefined; // no observer: loaded from the start
        const nearObs = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) { nearRef.current = true; setNear(true); nearObs.disconnect(); }
        }, { rootMargin: "400px 0px" });
        const seeObs = new IntersectionObserver(([e]) => {
            visibleRef.current = e.isIntersecting;
            if (!e.isIntersecting) videoRef.current?.pause();
            else tryPlay();
        }, { threshold: 0.5 });
        nearObs.observe(el);
        seeObs.observe(el.querySelector(".st-watch-stage") || el);
        return () => { nearObs.disconnect(); seeObs.disconnect(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // A new clip, or the first load: start it if we are allowed to play.
    useEffect(() => { if (near) tryPlay(); }, [active, near]); // eslint-disable-line react-hooks/exhaustive-deps

    const toggle = () => {
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) { pausedByUser.current = false; v.play().catch(() => {}); }
        else { pausedByUser.current = true; v.pause(); }
    };

    const onKey = e => {
        const next = e.key === "ArrowDown" || e.key === "ArrowRight" ? (active + 1) % CLIPS.length
            : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (active - 1 + CLIPS.length) % CLIPS.length : null;
        if (next === null) return;
        e.preventDefault();
        setActive(next);
        document.getElementById("st-watch-tab-" + CLIPS[next].id)?.focus();
    };

    const clip = CLIPS[active];
    return (
        <div className="st-watch st-reveal" ref={wrapRef}>
            <ol className="st-watch-tabs" role="tablist" aria-label="Clips" aria-orientation="vertical" onKeyDown={onKey}>
                {CLIPS.map((c, i) => (
                    <li key={c.id} role="presentation">
                        <button type="button" role="tab" id={"st-watch-tab-" + c.id} aria-selected={i === active} aria-controls="st-watch-panel"
                            tabIndex={i === active ? 0 : -1} onClick={() => { pausedByUser.current = false; if (i === active) tryPlay(); else setActive(i); }} className={i === active && playing ? "is-playing" : ""}>
                            <span className="st-watch-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                            <span className="st-watch-copy">
                                <strong>{c.title}</strong>
                                <span>{c.text}</span>
                            </span>
                            {i === active && <span className="st-watch-bar" aria-hidden="true" />}
                        </button>
                    </li>
                ))}
            </ol>

            <figure className="st-watch-stage" id="st-watch-panel" role="tabpanel" aria-labelledby={"st-watch-tab-" + clip.id}>
                <video
                    key={clip.id}
                    ref={videoRef}
                    className="st-watch-video"
                    width="960" height="960"
                    poster={`/videos/${clip.id}.webp`}
                    preload="none"
                    muted playsInline
                    src={near ? `/videos/${clip.id}.mp4` : undefined}
                    onPlaying={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEmptied={() => setPlaying(false)}
                    onEnded={() => { setPlaying(false); setActive(a => (a + 1) % CLIPS.length); }}
                    onTimeUpdate={e => wrapRef.current?.style.setProperty("--watch-p", String(e.currentTarget.currentTime / (e.currentTarget.duration || 15)))}
                    aria-describedby={"st-watch-tx-" + clip.id}
                />
                <button type="button" className={"st-watch-play" + (playing ? "" : " is-paused")} onClick={toggle}
                    aria-label={playing ? "Pause video" : `Play video: ${clip.title}`}>
                    <Icon name={playing ? "pause" : "play"} size={playing ? 16 : 18} />
                    {!playing && <span>Play{quiet ? ` · ${clip.size}` : ""}</span>}
                </button>
                <figcaption className="sr-only" id={"st-watch-tx-" + clip.id}>No sound. {clip.transcript}</figcaption>
            </figure>
        </div>
    );
}
