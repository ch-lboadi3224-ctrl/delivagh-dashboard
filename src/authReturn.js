// Google sends people back with an error in the address when they have no
// account and sign-ups are closed. Read it before the Supabase client tidies
// the address (main.jsx loads this file first).
const params = new URLSearchParams(window.location.search);
const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
const read = k => params.get(k) || hash.get(k) || "";

export const signupRefused = read("error_code") === "signup_disabled" || /signups? not allowed/i.test(read("error_description"));
