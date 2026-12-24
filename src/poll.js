// Repeats a refresh every `ms`, but only while the page is on screen. A tab left
// open in the background stops asking the database for data; when the owner comes
// back it refreshes at once if a turn was missed. The caller does the first load.
// Returns a function that stops it.
export function pollWhileVisible(fn, ms) {
    let timer = null;
    let last = Date.now();
    const run = () => { last = Date.now(); fn(); };
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { if (timer === null) timer = setInterval(run, ms); };
    const onChange = () => {
        if (document.hidden) { stop(); return; }
        if (timer !== null) return;
        if (Date.now() - last >= ms) run();
        start();
    };
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onChange);
    return () => { stop(); document.removeEventListener("visibilitychange", onChange); };
}
