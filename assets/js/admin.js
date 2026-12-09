
(async () => {
    // ==========================================
    // 1. ADMIN AUTHENTICATION
    // ==========================================

    const p = await requireRole(["admin"]);

    if (!p) return;

    await setupProfileWidget(p);

    // ==========================================
    // 2. LOAD DATABASE INFORMATION
    // ==========================================

    const [
        { data: payments, error: paymentError },
        { data: students, error: studentError },
        { data: subjects, error: subjectError },
        { count: qCount, error: questionError }
    ] = await Promise.all([

        db.from("payments")
            .select("*,profiles!payments_student_id_fkey(full_name,email,grade)")
            .order("created_at", { ascending: false }),

        db.from("profiles")
            .select("*")
            .eq("role", "student")
            .order("created_at", { ascending: false }),

        db.from("subjects")
            .select("*")
            .order("grade,name"),

        db.from("questions")
            .select("*", {
                count: "exact",
                head: true
            })
    ]);

    if (paymentError || studentError || subjectError || questionError) {
        alert(
            paymentError?.message ||
            studentError?.message ||
            subjectError?.message ||
            questionError?.message
        );
        return;
    }

    // ==========================================
    // 3. DASHBOARD STATISTICS
    // ==========================================

    const totalStudents = students?.length || 0;

    const pendingCount = (payments || [])
        .filter(x => x.status === "pending").length;

    const totalQuestions = qCount || 0;

    $("#stats").innerHTML = `
        <div class="card">
            <b>${totalStudents}</b>
            <span>Total Students</span>
        </div>

        <div class="card">
            <b>${pendingCount}</b>
            <span>Pending Payments</span>
        </div>

        <div class="card">
            <b>${totalQuestions}</b>
            <span>Total Questions</span>
        </div>
    `;

    // ==========================================
    // 4. PAYMENT MANAGEMENT
    // ==========================================

    $("#payments").innerHTML = (payments || []).map(x => {

        const studentName =
            x.profiles?.full_name || x.student_id;

        const studentEmail =
            x.profiles?.email || "";

        const studentGrade =
            x.profiles?.grade || "Not specified";

        return `
            <div class="payment-item">

                <h3>${esc(studentName)}</h3>

                <p>
                    <strong>Email:</strong>
                    ${esc(studentEmail)}
                </p>

                <p>
                    <strong>Grade:</strong>
                    ${esc(studentGrade)}
                </p>

                <p>
                    <strong>Amount:</strong>
                    ${esc(x.amount)} ${esc(x.currency || "ETB")}
                </p>

                <p>
                    <strong>Payment method:</strong>
                    ${esc(x.method || "Not specified")}
                </p>

                <p>
                    <strong>Transaction reference:</strong>
                    ${esc(x.transaction_ref || "Not provided")}
                </p>

                <p>
                    <strong>Payment date:</strong>
                    ${esc(x.paid_at || "Not provided")}
                </p>

                <p>
                    <strong>Status:</strong>
                    <span class="status ${esc(x.status)}">
                        ${esc(x.status)}
                    </span>
                </p>

                ${
                    x.receipt_url
                    ? `
                        <div class="receipt-container">

                            <p><strong>Payment receipt:</strong></p>

                            <a
                                href="${esc(x.receipt_url)}"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <img
                                    src="${esc(x.receipt_url)}"
                                    alt="Payment receipt"
                                    class="receipt-image"
                                    loading="lazy"
                                >
                            </a>

                        </div>
                    `
                    : `
                        <p class="notice error">
                            No receipt uploaded.
                        </p>
                    `
                }

                ${
                    x.admin_note
                    ? `
                        <p>
                            <strong>Admin note:</strong>
                            ${esc(x.admin_note)}
                        </p>
                    `
                    : ""
                }

                ${
                    x.status === "pending"
                    ? `
                        <div class="payment-actions">

                            <button
                                class="btn small"
                                data-approve="${x.id}"
                            >
                                Approve Payment
                            </button>

                            <button
                                class="btn danger small"
                                data-reject="${x.id}"
                            >
                                Reject Payment
                            </button>

                        </div>
                    `
                    : `
                        <p>
                            <strong>Review status:</strong>
                            ${esc(x.status)}
                        </p>
                    `
                }

            </div>
        `;
    }).join("") || "No payment submissions found.";

    // ==========================================
    // 5. APPROVE OR REJECT PAYMENTS
    // ==========================================

    $("#payments").addEventListener("click", async e => {

        const button = e.target.closest(
            "[data-approve], [data-reject]"
        );

        if (!button) return;

        const paymentId =
            button.dataset.approve ||
            button.dataset.reject;

        const approve = Boolean(button.dataset.approve);

        const confirmation = confirm(
            approve
                ? "Have you verified this student's CBE payment?"
                : "Are you sure you want to reject this payment?"
        );

        if (!confirmation) return;

        button.disabled = true;

        try {

            const { error } = await db.rpc(
                "admin_review_payment",
                {
                    p_payment_id: paymentId,
                    p_approve: approve,
                    p_note: approve
                        ? "CBE payment verified"
                        : "Payment not verified"
                }
            );

            if (error) throw error;

            alert(
                approve
                    ? "Payment approved successfully!"
                    : "Payment rejected successfully!"
            );

            location.reload();

        } catch (error) {

            alert(
                "Payment review failed: " + error.message
            );

            button.disabled = false;
        }

(async () => {
    // ==========================================
    // 1. ADMIN AUTHENTICATION
    // ==========================================

    const p = await requireRole(["admin"]);

    if (!p) return;

    await setupProfileWidget(p);

    // ==========================================
    // 2. LOAD DATABASE INFORMATION
    // ==========================================

    const [
        { data: payments, error: paymentError },
        { data: students, error: studentError },
        { data: subjects, error: subjectError },
        { count: qCount, error: questionError }
    ] = await Promise.all([

        db.from("payments")
            .select("*,profiles!payments_student_id_fkey(full_name,email,grade)")
            .order("created_at", { ascending: false }),

        db.from("profiles")
            .select("*")
            .eq("role", "student")
            .order("created_at", { ascending: false }),

        db.from("subjects")
            .select("*")
            .order("grade,name"),

        db.from("questions")
            .select("*", {
                count: "exact",
                head: true
            })
    ]);

    if (paymentError || studentError || subjectError || questionError) {
        alert(
            paymentError?.message ||
            studentError?.message ||
            subjectError?.message ||
            questionError?.message
        );
        return;
    }

    // ==========================================
    // 3. DASHBOARD STATISTICS
    // ==========================================

    const totalStudents = students?.length || 0;

    const pendingCount = (payments || [])
        .filter(x => x.status === "pending").length;

    const totalQuestions = qCount || 0;

    $("#stats").innerHTML = `
        <div class="card">
            <b>${totalStudents}</b>
            <span>Total Students</span>
        </div>

        <div class="card">
            <b>${pendingCount}</b>
            <span>Pending Payments</span>
        </div>

        <div class="card">
            <b>${totalQuestions}</b>
            <span>Total Questions</span>
        </div>
    `;

    // ==========================================
    // 4. PAYMENT MANAGEMENT
    // ==========================================

    $("#payments").innerHTML = (payments || []).map(x => {

        const studentName =
            x.profiles?.full_name || x.student_id;

        const studentEmail =
            x.profiles?.email || "";

        const studentGrade =
            x.profiles?.grade || "Not specified";

        return `
            <div class="payment-item">

                <h3>${esc(studentName)}</h3>

                <p><strong>Email:</strong> ${esc(studentEmail)}</p>

                <p><strong>Grade:</strong> ${esc(studentGrade)}</p>

                <p>
                    <strong>Amount:</strong>
                    ${esc(x.amount)} ${esc(x.currency || "ETB")}
                </p>

                <p>
                    <strong>Payment method:</strong>
                    ${esc(x.method || "Not specified")}
                </p>

                <p>
                    <strong>Transaction reference:</strong>
                    ${esc(x.transaction_ref || "Not provided")}
                </p>

                <p>
                    <strong>Payment date:</strong>
                    ${esc(x.paid_at || "Not provided")}
                </p>

                <p>
                    <strong>Status:</strong>
                    <span class="status ${esc(x.status)}">
                        ${esc(x.status)}
                    </span>
                </p>

                ${
                    x.receipt_url
                    ? `
                        <div class="receipt-container">
                            <p><strong>Payment receipt:</strong></p>
                            <a
                                href="${esc(x.receipt_url)}"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <img
                                    src="${esc(x.receipt_url)}"
                                    alt="Payment receipt"
                                    class="receipt-image"
                                    loading="lazy"
                                >
                            </a>
                        </div>
                    `
                    : `<p class="notice error">No receipt uploaded.</p>`
                }

                ${
                    x.admin_note
                    ? `<p><strong>Admin note:</strong> ${esc(x.admin_note)}</p>`
                    : ""
                }

                ${
                    x.status === "pending"
                    ? `
                        <div class="payment-actions">
                            <button class="btn small" data-approve="${x.id}">
                                Approve Payment
                            </button>

                            <button class="btn danger small" data-reject="${x.id}">
                                Reject Payment
                            </button>
                        </div>
                    `
                    : `<p><strong>Review status:</strong> ${esc(x.status)}</p>`
                }

            </div>
        `;
    }).join("") || "No payment submissions found.";

    // ==========================================
    // 5. APPROVE OR REJECT PAYMENTS
    // ==========================================

    $("#payments").addEventListener("click", async e => {

        const button = e.target.closest(
            "[data-approve], [data-reject]"
        );

        if (!button) return;

        const paymentId =
            button.dataset.approve ||
            button.dataset.reject;

        const approve = Boolean(button.dataset.approve);

        const confirmation = confirm(
            approve
                ? "Have you verified this student's CBE payment?"
                : "Are you sure you want to reject this payment?"
        );

        if (!confirmation) return;

        button.disabled = true;

        try {

            const { error } = await db.rpc(
                "admin_review_payment",
                {
                    p_payment_id: paymentId,
                    p_approve: approve,
                    p_note: approve
                        ? "CBE payment verified"
                        : "Payment not verified"
                }
            );

            if (error) throw error;

            alert(
                approve
                    ? "Payment approved successfully!"
                    : "Payment rejected successfully!"
            );

            location.reload();

        } catch (error) {

            alert("Payment review failed: " + error.message);

            button.disabled = false;
        }
    });

    // ==========================================
    // 6. STUDENT MANAGEMENT
    // ==========================================

    $("#students").innerHTML = (students || []).map(s => `
        <div class="student-item">

            <div>
                <strong>${esc(s.full_name || s.email)}</strong>
            </div>

            <p><strong>Email:</strong> ${esc(s.email)}</p>

            <p><strong>Grade:</strong> ${esc(s.grade || "Not specified")}</p>

            <p>
                <strong>Account status:</strong>
                ${esc(s.account_status || "Not specified")}
            </p>

        </div>
    `).join("") || "No students found.";

    // ==========================================
    // 7. GRADE AND SUBJECT FILTERING
    // ==========================================

    const gradeSel = $("#grade");
    const subjectSel = $("#subject");

    function filterSubjects() {

        const selectedGrade = Number(gradeSel.value);

        const filteredSubjects = (subjects || [])
            .filter(s => Number(s.grade) === selectedGrade);

        subjectSel.innerHTML = filteredSubjects.map(s => `
            <option value="${s.id}">
                ${esc(s.name)}
            </option>
        `).join("");

        if (filteredSubjects.length === 0) {
            subjectSel.innerHTML = `
                <option value="">No subjects available</option>
            `;
        }
    }

    gradeSel.addEventListener("change", filterSubjects);

    filterSubjects();

    // ==========================================
    // 8. QUESTION BANK STATISTICS
    // ==========================================

    try {

        const countRows = await Promise.all(
            (subjects || []).map(async s => {

                const { count, error } = await db
                    .from("questions")
                    .select("id", {
                        count: "exact",
                        head: true
                    })
                    .eq("subject_id", s.id);

                if (error) throw error;

                return `
                    <p>
                        Grade ${s.grade} · ${esc(s.name)}:
                        <strong>${count ?? 0}</strong>
                    </p>
                `;
            })
        );

        $("#questionCounts").innerHTML =
            countRows.join("") || "No subjects found.";

    } catch (error) {

        $("#questionCounts").textContent =
            "Could not load question statistics: " + error.message;
    }

    // ==========================================
    // 9. CSV QUESTION UPLOAD
    // ==========================================

    const uploadButton = $("#uploadBtn");

    if (uploadButton) {
        uploadButton.onclick = uploadQuestions;
    }

})();


// ==========================================
// 10. CSV PARSER
// ==========================================

function parseCSV(t) {

    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;

    for (let i = 0; i < t.length; i++) {

        const c = t[i];
        const next = t[i + 1];

        if (c === '"' && quoted && next === '"') {

            value += '"';
            i++;

        } else if (c === '"') {

            quoted = !quoted;

        } else if (c === ',' && !quoted) {

            row.push(value.trim());
            value = "";

        } else if ((c === '\n' || c === '\r') && !quoted) {

            if (c === '\r' && next === '\n') i++;

            row.push(value.trim());

            if (row.some(x => x !== "")) {
                rows.push(row);
            }

            row = [];
            value = "";

        } else {

            value += c;
        }
    }

    row.push(value.trim());

    if (row.some(x => x !== "")) {
        rows.push(row);
    }

    return rows;
}


// ==========================================
// 11. UPLOAD QUESTIONS
// ==========================================

async function uploadQuestions() {

    const fileInput = $("#csvFile");
    const file = fileInput?.files?.[0];
    const status = $("#uploadStatus");
    const btn = $("#uploadBtn");

    if (!file) {
        return notice(status, "Choose a CSV file first.", "error");
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
        return notice(status, "Please select a CSV file.", "error");
    }

    try {

        const { data: authData, error: authError } =
            await db.auth.getUser();

        if (authError || !authData.user) {
            throw new Error("Admin login required.");
        }

        const adminId = authData.user.id;

        const rows = parseCSV(await file.text());

        if (rows.length < 2) {
            return notice(
                status,
                "CSV must contain a header and question rows.",
                "error"
            );
        }

        const headers = rows.shift().map(
            x => x.toLowerCase().trim().replace(/^\uFEFF/, "")
        );

        const ix = key => headers.indexOf(key);

        // IMPORTANT: correct_index matches your Supabase table.

        const required = [
            "question",
            "option_a",
            "option_b",
            "option_c",
            "option_d",
            "correct_index",
            "explanation"
        ];

        const missing = required.filter(key => ix(key) < 0);

        if (missing.length) {
            return notice(
                status,
                "Missing columns: " + missing.join(", "),
                "error"
            );
        }

        const subjectId = $("#subject").value;
        const grade = Number($("#grade").value);

        if (!subjectId) {
            return notice(status, "Please select a subject.", "error");
        }

        if (![9, 10, 11, 12].includes(grade)) {
            return notice(status, "Select a valid grade.", "error");
        }

        const valid = [];
        const bad = [];

        rows.forEach((r, i) => {

            const get = key => {
                const index = ix(key);
                return index < 0 ? "" : (r[index] || "");
            };

            const correct = get("correct_index")
                .trim()
                .toUpperCase();

            const correctIndex = {
                A: 0,
                B: 1,
                C: 2,
                D: 3,
                "0": 0,
                "1": 1,
                "2": 2,
                "3": 3
            }[correct];

            const marksValue = get("marks").trim();
            const marks = marksValue === "" ? 1 : Number(marksValue);

            const question = {
                subject_id: subjectId,
                grade: grade,
                question: get("question"),
                options: [
                    get("option_a"),
                    get("option_b"),
                    get("option_c"),
                    get("option_d")
                ],
                correct_index: correctIndex,
                explanation: get("explanation"),
                topic: get("topic") || null,
                difficulty: get("difficulty") || "medium",
                marks: marks,
                created_by: adminId
            };

            if (
                !question.question ||
                question.options.some(x => !x) ||
                correctIndex === undefined ||
                !question.explanation ||
                !Number.isFinite(marks) ||
                marks <= 0
            ) {
                bad.push(i + 2);
            } else {
                valid.push(question);
            }
        });

        if (bad.length) {
            return notice(
                status,
                `Invalid CSV rows: ${bad.slice(0, 30).join(", ")}. Check the question, four options, correct_index, explanation and marks.`,
                "error"
            );
        }

        if (valid.length === 0) {
            return notice(status, "No valid questions found.", "error");
        }

        btn.disabled = true;

        let inserted = 0;

        try {

            for (let i = 0; i < valid.length; i += 500) {

                const batch = valid.slice(i, i + 500);

                const { error } = await db
                    .from("questions")
                    .insert(batch);

                if (error) throw error;

                inserted += batch.length;

                notice(
                    status,
                    `Uploaded ${inserted} of ${valid.length} questions...`,
                    "success"
                );
            }

            notice(
                status,
                `Success! ${inserted} questions uploaded successfully.`,
                "success"
            );

            fileInput.value = "";

            location.reload();

        } catch (error) {

            notice(
                status,
                `Upload stopped after ${inserted} questions: ${error.message}. Previously saved batches remain in the database.`,
                "error"
            );

        } finally {

            btn.disabled = false;
        }

    } catch (error) {

        notice(status, error.message, "error");
    }
}
