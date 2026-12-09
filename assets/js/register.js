

/* =====================================================
   register.js
   Student registration using Supabase Authentication
   ===================================================== */

const registerForm = document.querySelector("#registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const form = e.currentTarget;
        const msg = document.querySelector("#message");
        const submitButton = form.querySelector('button[type="submit"]');

        if (!window.db && typeof db === "undefined") {
            console.error("Supabase database client is not initialized.");
            msg.textContent = "Database connection is not ready. Please refresh the page.";
            return;
        }

        try {
            const f = new FormData(form);

            const full_name = String(f.get("full_name") || "").trim();
            const email = String(f.get("email") || "").trim().toLowerCase();
            const password = String(f.get("password") || "");
            const grade = Number(f.get("grade"));
            const phone = String(f.get("phone") || "").trim();

            // Validation
            if (!full_name || !email || !password || !phone || !grade) {
                notice(msg, "Please complete all required fields.", "error");
                return;
            }

            if (password.length < 8) {
                notice(msg, "Password must contain at least 8 characters.", "error");
                return;
            }

            if (![9, 10, 11, 12].includes(grade)) {
                notice(msg, "Please select a valid grade.", "error");
                return;
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Creating account...";
            }

            // Create Supabase authentication account
            const { data, error } = await db.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name,
                        grade,
                        phone,
                        role: "student"
                    }
                }
            });

            if (error) {
                console.error("Supabase registration error:", error);
                notice(msg, error.message, "error");
                return;
            }

            if (!data || !data.user) {
                notice(msg, "Registration failed. Please try again.", "error");
                return;
            }

            console.log("Student registration result:", data);

            notice(
                msg,
                data.session
                    ? "Account created successfully! Your account is pending payment. Please sign in and submit your 200 ETB CBE payment."
                    : "Account created! Check your email to confirm your account. After confirmation, sign in and submit your 200 ETB CBE payment.",
                "success"
            );

            form.reset();

        } catch (error) {

            console.error("Unexpected registration error:", error);

            notice(
                msg,
                error.message || "Something went wrong. Please try again.",
                "error"
            );

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Create account";
            }
        }
    });
}
