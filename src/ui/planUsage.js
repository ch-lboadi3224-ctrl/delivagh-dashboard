// Works out how much of a plan's monthly limits a shop has used.
const KINDS = [
    { kind: "orders", limit: "order_limit", label: "Orders", shortLabel: "Orders" },
    { kind: "replies", limit: "reply_limit", label: "Assistant replies", shortLabel: "Replies" },
];

/** "5 January" for the day a shop's count starts again, or "" when the server did not send it. */
export function resetDay(usage) {
    if (!usage?.resets_on) return "";
    return new Date(usage.resets_on + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/** [{ kind, label, used, limit, state }] where state is "", "is-close" (80%) or "is-over" (100%). */
export function planUsage(plan, usage) {
    if (!plan || !usage) return [];
    return KINDS.filter(k => plan[k.limit] > 0).map(k => {
        const used = usage[k.kind] || 0, limit = plan[k.limit];
        return { kind: k.kind, label: k.label, shortLabel: k.shortLabel, used, limit, state: used >= limit ? "is-over" : used * 100 >= limit * 80 ? "is-close" : "" };
    });
}
