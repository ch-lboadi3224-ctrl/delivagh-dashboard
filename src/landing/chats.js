// One short example chat per kind of shop. Used by the hero, the sign-in side
// panel can reuse it too. `done` is what the shop owner sees when the chat ends.
export const CHATS = {
    chopbar: {
        label: "Chop bar", shop: "Auntie Ama's Kitchen",
        msgs: [
            ["out", "Hi, 2 jollof with chicken and 1 sobolo. Delivery to East Legon"],
            ["in", "Got it 👍 2× Jollof with Chicken and 1× Sobolo. With delivery to East Legon your total is GHS 105.00. Pay with MoMo?"],
            ["out", "Yes, MTN 024 123 4567"],
            ["in", "I've sent a payment prompt to 024 123 4567. Approve it and Auntie Ama starts cooking 🍳"],
        ],
        done: { icon: "orders", title: "New order, paid", text: "GHS 105.00 by MoMo" },
    },
    pharmacy: {
        label: "Pharmacy", shop: "GoodHealth Pharmacy",
        msgs: [
            ["out", "Do you have Amoxicillin 500mg?"],
            ["in", "Yes, GHS 35 a pack. It needs a prescription, so please send a photo of yours and the pharmacist will check it."],
            ["out", "📷 Photo"],
            ["in", "Thanks, I've passed it to the pharmacist. You'll get a message here once it's approved."],
        ],
        done: { icon: "approvals", title: "Prescription to check", text: "Waiting for your approval" },
    },
    boutique: {
        label: "Boutique", shop: "Abena's Boutique",
        msgs: [
            ["out", "Is the green linen dress available in M?"],
            ["in", "Yes, 2 left in M at GHS 450. Should I deliver it, or would you like to book a fitting?"],
            ["out", "Fitting on Saturday at 10 please"],
            ["in", "Booked for Saturday at 10:00 ✅ I'll send you a reminder 2 hours before."],
        ],
        done: { icon: "calendar", title: "New fitting booked", text: "Saturday at 10:00" },
    },
    salon: {
        label: "Salon", shop: "Glow Beauty Salon",
        msgs: [
            ["out", "How much for medium knotless braids?"],
            ["in", "Medium knotless is GHS 300 and takes about 4 hours. The earliest free slot is tomorrow at 9:00. Shall I book it?"],
            ["out", "Yes please"],
            ["in", "Booked for tomorrow at 9:00 ✅ I'll send you a reminder 2 hours before."],
        ],
        done: { icon: "calendar", title: "New booking", text: "Knotless braids, tomorrow at 9:00" },
    },
    provisions: {
        label: "Provisions", shop: "Blessed Hands Provisions",
        msgs: [
            ["out", "Do you still have the 5kg perfumed rice?"],
            ["in", "Yes, GHS 120 a bag and 6 left. Will you pick it up, or should we deliver?"],
            ["out", "Keep one, I'm coming to pick it"],
            ["in", "One 5kg bag is set aside for you. It's GHS 120.00, by MoMo now or cash when you come."],
        ],
        done: { icon: "bag", title: "New pickup order", text: "GHS 120.00, cash on pickup" },
    },
};

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
