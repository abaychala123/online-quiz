
/* =====================================================
   LOOMII TECH - Student Registration
   Supabase Authentication
   Default account status: pending_payment
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const registerForm = document.querySelector("#registerForm");
    const messageBox = document.querySelector("#message");

    if (!registerForm) return;

    const submitButton = registerForm.querySelector(
        'button[type="submit"]'
    );

    const originalButtonText = submitButton
        ? submitButton.textContent
        : "Create account";

    function showMessage(message, type = "error") {
        if (!messageBox) {
            alert(message);
            return;
        }

        if (typeof notice === "function") {
            notice(messageBox, message, type);
        } else {
            messageBox.textContent = message;
            messageBox.className = `notice ${type}`;
        }
    }

    function setLoading(loading) {
        if (!submitButton) return;

        submitButton.disabled = loading;
        submitButton.textContent = loading
            ? "Creating account..."
            : originalButtonText;
    }

    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (submitButton && submitButton.disabled) return;

        try {
            // Check Supabase connection
            const supabaseClient =
                typeof db !== "undefined" ? db : window.db;

            if (!supabaseClient || !supabaseClient.auth) {
                showMessage(
                    "Database connection is not ready. Please refresh the page.",
                    "error"
                );
                return;
            }

            const formData = new FormData(registerForm);

            const full_name = String(
                formData.get("full_name") || ""
            ).trim();

            const email = String(
                formData.get("email") || ""
            ).trim().toLowerCase();

            const phone = String(
                formData.get("phone") || ""
            ).trim();

            const password = String(
                formData.get("password") || ""
            );

            const grade = Number(formData.get("grade"));

            // Validate required fields
            if (!full_name || !email || !phone || !password || !grade) {
                showMessage(
                    "Please complete all required fields.",
                    "error"
                );
                return;
            }

            if (full_name.length < 2 || full_name.length > 120) {
                showMessage(
                    "Full name must contain between 2 and 120 characters.",
                    "error"
                );
                return;
            }

            if (password.length < 8) {
                showMessage(
                    "Password must contain at least 8 characters.",
                    "error"
                );
                return;
            }

            if (![9, 10, 11, 12].includes(grade)) {
                showMessage(
                    "Please select a valid grade.",
                    "error"
                );
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showMessage(
                    "Please enter a valid email address.",
                    "error"
                );
                return;
            }

            setLoading(true);

            // Create student account.
            // The database trigger should create the profiles row.
            // The trigger must assign role = student and
            // account_status = pending_payment.
            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name,
                        phone,
                        grade
                    }
                }
            });

            if (error) {
                console.error("Registration error:", error);

                showMessage(
                    error.message || "Unable to create your account.",
                    "error"
                );
                return;
            }

            if (!data || !data.user) {
                showMessage(
                    "Registration could not be completed. Please try again.",
                    "error"
                );
                return;
            }

            console.log("Registration successful:", {
                userId: data.user.id,
                email: data.user.email,
                emailConfirmationRequired: !data.session
            });

            registerForm.reset();

            if (data.session) {
                showMessage(
                    "Your account was created successfully! Your account is pending payment. Sign in and follow the instructions to submit your 200 ETB CBE payment.",
                    "success"
                );
            } else {
                showMessage(
                    "Your account was created! Please check your email and confirm your email address. Then sign in to continue with your 200 ETB payment.",
                    "success"
                );
            }

        } catch (error) {
            console.error("Unexpected registration error:", error);

            showMessage(
                error.message || "Something went wrong. Please try again.",
                "error"
            );

        } finally {
            setLoading(false);
        }
    });
});
