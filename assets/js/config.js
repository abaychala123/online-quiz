
const SUPABASE_URL = "https://zhffxmjirswydezlrxsq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KWxwWAx69QFcGxBEOwTb8A_bqDUVYOy";

if (!window.supabase) {
    console.error("Supabase library did not load.");
} else {
    const db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );

    window.db = db;
    console.log("Supabase database connected successfully.");
}
