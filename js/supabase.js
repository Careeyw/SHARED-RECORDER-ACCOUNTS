
const SUPABASE_URL = "https://bmqajecpsugtbzhbqyru.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_NpTYMRGN9xEbZTuBYDpczg_PLc_s0dL";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

function getRecorderForUser(user) {
    const email = (user.email || "").trim().toLowerCase();

    if (email === "kthuita092@gmail.com") return "Kevin";
    if (email.includes("caroline")) return "Caroline";
    if (email.includes("kevin")) return "Kevin";

    return null;
}