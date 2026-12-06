// The three homepage clips. Times are seconds. All shops and numbers are example data.
window.CLIPS = [
  {
    id: 'orders',
    duration: 15,
    poster: 12.5,
    label: '01 · ORDERS',
    headline: 'Customers order on WhatsApp. Your assistant takes it from there.',
    chat: { name: "Mama's Kitchen", initial: 'M' },
    events: [
      { t: 0.6, type: 'msg', side: 'out', text: 'Good evening, do you have waakye today?', time: '19:02' },
      { t: 1.3, type: 'typing', until: 2.5 },
      { t: 2.5, type: 'msg', side: 'in', text: 'Good evening! Yes 😊 Waakye with egg and wele is GHS 35. Pickup or delivery?', time: '19:02' },
      { t: 4.1, type: 'msg', side: 'out', text: 'Delivery to Dansoman, 2 packs please', time: '19:03' },
      { t: 4.8, type: 'typing', until: 6.1 },
      { t: 6.1, type: 'msg', side: 'in', text: "2 waakye is GHS 70, plus GHS 10 delivery. Total GHS 80. I've sent the MoMo prompt to this number.", time: '19:03' },
      { t: 9.2, type: 'msg', side: 'out', text: "Done, I've paid", time: '19:04' },
      { t: 9.8, type: 'typing', until: 10.9 },
      { t: 10.9, type: 'msg', side: 'in', text: "Payment received ✅ Your food is being prepared. We'll message you when the rider leaves.", time: '19:04' },
    ],
    cards: [
      {
        t: 7.0, kicker: 'YOUR DASHBOARD', title: 'New order', amount: 'GHS 80.00',
        rows: [['2× Waakye with egg', 'GHS 70'], ['Delivery, Dansoman', 'GHS 10']],
        states: [{ t: 7.0, tag: 'Waiting for payment', tone: 'attn' }, { t: 11.3, tag: 'Paid with MoMo', tone: 'accent' }],
      },
    ],
  },
  {
    id: 'handoff',
    duration: 15,
    poster: 13.5,
    label: '02 · HANDOFF',
    headline: "When it shouldn't answer, it hands the chat to you.",
    chat: { name: 'Grace Pharmacy', initial: 'G' },
    events: [
      { t: 0.6, type: 'msg', side: 'out', text: 'Hi, can I take this cough syrup with my BP medicine?', time: '10:15' },
      { t: 1.4, type: 'typing', until: 2.7 },
      { t: 2.7, type: 'msg', side: 'in', text: "That's a question for our pharmacist, so I've passed your chat to them. They'll reply here soon 🙏", time: '10:15' },
      { t: 8.6, type: 'msg', side: 'in', name: 'Grace, pharmacist', owner: true, text: 'Hello, this is Grace. Which BP medicine do you take?', time: '10:17' },
      { t: 10.0, type: 'msg', side: 'out', text: 'Amlodipine 5mg', time: '10:17' },
      { t: 11.4, type: 'msg', side: 'in', name: 'Grace, pharmacist', owner: true, text: 'Thank you. Please pass by the shop and I will check the right one with you.', time: '10:18' },
    ],
    cards: [
      {
        t: 4.0, kicker: 'ON YOUR PHONE', title: 'Chat waiting for you', icon: 'chat',
        rows: [['Customer', '024 455 0193'], ['Asked about', 'Mixing medicines']],
        states: [{ t: 4.0, tag: 'Waiting for you', tone: 'attn', button: 'Take over' }, { t: 6.6, tag: "You're handling it", tone: 'accent', button: 'Hand back to assistant', pressed: 6.2 }],
      },
    ],
  },
  {
    id: 'numbers',
    duration: 15,
    poster: 12.8,
    label: '03 · YOUR NUMBERS',
    headline: "Ask for today's sales. Tell it what you spent.",
    chat: { name: "Mama's Kitchen assistant", initial: 'A', status: 'only you can see this chat' },
    events: [
      { t: 0.6, type: 'msg', side: 'out', text: 'How much did we sell today?', time: '21:30' },
      { t: 1.2, type: 'typing', until: 2.4 },
      { t: 2.4, type: 'msg', side: 'in', text: 'Today so far: 14 orders and GHS 1,240 in sales. 12 paid by MoMo, 2 in cash.', time: '21:30' },
      { t: 6.0, type: 'msg', side: 'out', text: 'I spent 150 on gas', time: '21:31' },
      { t: 6.6, type: 'typing', until: 7.8 },
      { t: 7.8, type: 'msg', side: 'in', text: 'Recorded: GHS 150 for gas ⛽ Your profit today is GHS 1,065 after fees and expenses.', time: '21:31' },
    ],
    cards: [
      {
        t: 3.4, kicker: 'MONEY, TODAY', title: 'Profit', amountFrom: 'GHS 1,215', amount: 'GHS 1,065', amountAt: 8.4,
        rows: [['Sales', 'GHS 1,240'], ['Fees (2%)', 'GHS 25'], ['Expenses', 'GHS 0']],
        rowsLater: { t: 8.4, rows: [['Sales', 'GHS 1,240'], ['Fees (2%)', 'GHS 25'], ['Gas', 'GHS 150']] },
        states: [{ t: 3.4, tag: 'Updated just now', tone: 'accent' }],
      },
    ],
  },
];
