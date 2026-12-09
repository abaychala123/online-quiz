
/* =====================================================
   login.js
   Student and Admin Login
   ===================================================== */

const loginForm = document.querySelector("#loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const form = e.currentTarget;
        const msg = document.querySelector("#message");
        const button = form.querySelector('button[type="submit"]');

        try {

            // Check Supabase connection
            if (!window.db) {
                throw new Error("Database connection is not ready. Refresh the page.");
            }

            // Get form values
            const f = new FormData(form);

            const email = String(f.get("email") || "")
                .trim()
                .toLowerCase();

            const password = String(f.get("password") || "");

            if (!email || !password) {
                notice(msg, "Enter your email and password.", "error");
                return;
            }

            // Disable button
            if (button) {
                button.disabled = true;
                button.textContent = "Signing in...";
            }

            // Sign in
            const { data, error } = await db.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                console.error("Login error:", error);
                notice(msg, error.message, "error");
                return;
            }

            if (!data.user) {
                notice(msg, "Unable to find your account.", "error");
                return;
            }

            // Get user profile
            const { data: profile, error: profileError } = await db
                .from("profiles")
                .select("role, account_status")
                .eq("id", data.user.id)
                .single();

            if (profileError || !profile) {
                console.error("Profile error:", profileError);

                notice(
                    msg,
                    "Your account exists, but your profile could not be loaded. Contact the administrator.",
                    "error"
                );

                return;
            }

            // Redirect according to role and status
            if (profile.role === "admin") {

                location.href = "admin.html";

            } else if (profile.role === "student") {

                if (profile.account_status === "approved") {
                    location.href = "student.html";
                } else {
                    location.href = "payment.html";
                }

            } else {

                notice(msg, "Your account role is not recognized.", "error");

            }

        } catch (error) {

            console.error("Unexpected login error:", error);

            notice(
                msg,
                error.message || "Something went wrong. Please try again.",
                "error"
            );

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Sign in";
            }

        }

    });

}
