

/* =====================================================
   LOOMII TECH - PAYMENT SUBMISSION
   Student CBE Payment Verification
   HTML + JavaScript + Supabase
   ===================================================== */

// Supabase connection from config.js
const client = window.db;

// Payment form elements
const form = document.getElementById("paymentForm");
const submitBtn = document.getElementById("submitBtn");
const message = document.getElementById("message");

const receiptInput = document.getElementById("receipt");
const referenceInput = document.getElementById("reference");
const dateInput = document.getElementById("paymentDate");
const preview = document.getElementById("preview");

// Supabase Storage bucket
const BUCKET = "payment-receipts";

// Fixed registration payment
const PAYMENT_AMOUNT = 200;


// =====================================================
// SHOW MESSAGE
// =====================================================

function showMessage(text, type = "info") {
    if (!message) return;

    message.textContent = text;
    message.className = "notice " + type;
}


// =====================================================
// SET TODAY'S DATE
// =====================================================

function getLocalDate() {
    const now = new Date();

    return new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
}

if (dateInput) {
    dateInput.value = getLocalDate();
    dateInput.max = getLocalDate();
}


// =====================================================
// PREVIEW RECEIPT IMAGE
// =====================================================

if (receiptInput && preview) {

    receiptInput.addEventListener("change", () => {

        const file = receiptInput.files[0];

        if (!file) {
            preview.style.display = "none";
            preview.removeAttribute("src");
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            receiptInput.value = "";

            preview.style.display = "none";

            showMessage(
                "Please select a JPG, PNG, or WEBP image.",
                "error"
            );

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            receiptInput.value = "";

            preview.style.display = "none";

            showMessage(
                "Receipt image must be 5 MB or smaller.",
                "error"
            );

            return;
        }

        // Display image preview
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";

        showMessage("Receipt image selected successfully.", "success");

    });

}


// =====================================================
// SUBMIT PAYMENT
// =====================================================

if (form) {

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        let uploadedPath = null;
        let paymentSaved = false;

        try {

            // 1. Check Supabase connection
            if (!client) {
                throw new Error(
                    "Database connection not found. Refresh the page."
                );
            }

            if (!submitBtn || !receiptInput ||
                !referenceInput || !dateInput) {

                throw new Error(
                    "Payment form elements are missing. Check payment.html."
                );
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Please wait...";

            // 2. Check student authentication
            const {
                data: authData,
                error: authError
            } = await client.auth.getUser();

            if (authError) throw authError;

            if (!authData.user) {
                throw new Error(
                    "Please sign in before submitting payment."
                );
            }

            const user = authData.user;

            // 3. Check student profile
            const {
                data: profile,
                error: profileError
            } = await client
                .from("profiles")
                .select("id, role, account_status")
                .eq("id", user.id)
                .single();

            if (profileError) throw profileError;

            if (!profile || profile.role !== "student") {
                throw new Error(
                    "Only student accounts can submit registration payments."
                );
            }

            if (profile.account_status === "approved") {
                throw new Error(
                    "Your account is already approved."
                );
            }

            // 4. Validate receipt
            const file = receiptInput.files[0];

            if (!file) {
                throw new Error(
                    "Please upload your CBE payment receipt."
                );
            }

            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(file.type)) {
                throw new Error(
                    "Receipt must be JPG, PNG, or WEBP."
                );
            }

            if (file.size > 5 * 1024 * 1024) {
                throw new Error(
                    "Receipt must be 5 MB or smaller."
                );
            }

            // 5. Validate transaction reference
            const reference = referenceInput.value.trim();

            if (!reference) {
                throw new Error(
                    "Enter your CBE transaction reference number."
                );
            }

            // 6. Validate payment date
            const paymentDate = dateInput.value;

            if (!paymentDate) {
                throw new Error(
                    "Please select your payment date."
                );
            }

            if (paymentDate > getLocalDate()) {
                throw new Error(
                    "Payment date cannot be in the future."
                );
            }

            // 7. Create unique receipt filename
            const extension = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp"
            }[file.type];

            const uniqueName =
                Date.now() + "-" +
                Math.random().toString(36).slice(2) +
                "." + extension;

            uploadedPath = `${user.id}/${uniqueName}`;

            // 8. Upload receipt to Supabase Storage
            submitBtn.textContent = "Uploading receipt...";

            const {
                error: uploadError
            } = await client.storage
                .from(BUCKET)
                .upload(uploadedPath, file, {
                    contentType: file.type,
                    upsert: false
                });

            if (uploadError) throw uploadError;

            // 9. Save payment in existing payments table
            submitBtn.textContent = "Saving payment...";

            const {
                error: databaseError
            } = await client
                .from("payments")
                .insert({
                    student_id: user.id,
                    amount: PAYMENT_AMOUNT,
                    currency: "ETB",
                    method: "CBE",
                    transaction_ref: reference,
                    paid_at: paymentDate,
                    receipt_url: uploadedPath,
                    status: "pending"
                });

            if (databaseError) throw databaseError;

            paymentSaved = true;

            // 10. Update message
            showMessage(
                "Payment submitted successfully! Your 200 ETB payment is waiting for admin verification.",
                "success"
            );

            // 11. Reset form
            form.reset();

            dateInput.value = getLocalDate();

            preview.removeAttribute("src");
            preview.style.display = "none";

        } catch (error) {

            console.error(
                "Payment submission error:",
                error
            );

            // Delete uploaded receipt if saving failed
            if (uploadedPath && !paymentSaved && client) {

                const {
                    error: cleanupError
                } = await client.storage
                    .from(BUCKET)
                    .remove([uploadedPath]);

                if (cleanupError) {
                    console.error(
                        "Receipt cleanup error:",
                        cleanupError
                    );
                }
            }

            showMessage(
                error.message || "Payment submission failed.",
                "error"
            );

        } finally {

            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = "Submit for verification";
            }

        }

    });

}
