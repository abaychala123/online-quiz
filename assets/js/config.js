// Supabase Project Settings > API. Use only the anon/public key here. NEVER expose service_role.
window.SUPABASE_URL = "https://zhffxmjirswydezlrxsq.supabase.co";
window.SUPABASE_ANON_KEY = "sb_publishable_KWxwWAx69QFcGxBEOwTb8A_bqDUVYOy";
// Replace with the school's verified CBE account details.
window.CBE_ACCOUNT_DISPLAY = "School CBE account: configure official account details in assets/js/config.js";
if (!window.supabase) throw new Error("Supabase JS library did not load.");
window.db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
