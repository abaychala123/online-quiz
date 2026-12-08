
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
        const submitButton = form.querySelector(
            'button[type="submit"]'
        );

        try {
            // Get form values
            const f = new FormData(form);

            const full_name = String(
                f.get("full_name") || ""
            ).trim();

            const email = String(
                f.get("email") || ""
            ).trim().toLowerCase();

            const password = String(
                f.get("password") || ""
            );

            const grade = Number(
                f.get("grade")
            );

            const phone = String(
                f.get("phone") || ""
            ).trim();

            // Validate required fields
            if (!full_name || !email || !password || !grade) {
                notice(
                    msg,
                    "Please complete all required fields.",
                    "error"
                );
                return;
            }

            if (password.length < 6) {
                notice(
                    msg,
                    "Password must contain at least 6 characters.",
                    "error"
                );
                return;
            }

            if (![9, 10, 11, 12].includes(grade)) {
                notice(
                    msg,
                    "Please select a valid grade.",
                    "error"
                );
                return;
            }

            // Prevent multiple submissions
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Creating account...";
            }

            // Register student with Supabase
            const { data, error } = await db.auth.signUp({
                email: email,
                password: password,

                options: {
                    data: {
                        full_name: full_name,
                        grade: grade,
                        phone: phone,
                        role: "student"
                    }
                }
            });

            // Handle Supabase error
            if (error) {
                console.error("Registration error:", error);

                notice(
                    msg,
                    error.message,
                    "error"
                );

                return;
            }

            // Check registration result
            if (data && data.user) {
                notice(
                    msg,
                    "Account created successfully! " +
                    "If email confirmation is enabled, " +
                    "check your email. Then sign in and submit " +
                    "your 200 ETB CBE payment reference. " +
                    "Your account remains pending until admin approval.",
                    "success"
                );

                form.reset();
            } else {
                notice(
                    msg,
                    "Registration could not be completed. Please try again.",
                    "error"
                );
            }

        } catch (error) {
            console.error("Unexpected registration error:", error);

            notice(
                msg,
                "Something went wrong. Please try again.",
                "error"
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Create Account";
            }
        }
    });
}
