
const SUPABASE_URL = "https://zhffxmjirswydezlrxsq.supabase.co";

// Keep your existing Supabase publishable key here.
const SUPABASE_ANON_KEY = "sb_publishable_KWxwWAx69QFcGxBEOwTb8A_bqDUVYOy";

if (!window.supabase) {
    console.error("ERROR: Supabase library did not load.");
} else {
    window.db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );

    window.supabaseClient = window.db;

    console.log("SUCCESS: Supabase database initialized.");
}
