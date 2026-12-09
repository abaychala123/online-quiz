
const SUPABASE_URL = "https://zhffxmjirswydezlrxsq.supabase.co";

const SUPABASE_ANON_KEY = "YOUR_EXISTING_PUBLISHABLE_KEY";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

window.db = db;

console.log("Supabase connected:", !!window.db);
