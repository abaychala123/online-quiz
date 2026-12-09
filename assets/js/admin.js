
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


// =====================================================
// LOOMII TECH - ADMIN DASHBOARD
// =====================================================


// =====================================================
// 1. CSV PARSER
// =====================================================

function parseCSV(text) {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"' && quoted && next === '"') {
            value += '"';
            i++;
        } else if (char === '"') {
            quoted = !quoted;
        } else if (char === "," && !quoted) {
            row.push(value.trim());
            value = "";
        } else if ((char === "\n" || char === "\r") && !quoted) {
            if (char === "\r" && next === "\n") i++;

            row.push(value.trim());

            if (row.some(item => item !== "")) {
                rows.push(row);
            }

            row = [];
            value = "";
        } else {
            value += char;
        }
    }

    row.push(value.trim());

    if (row.some(item => item !== "")) {
        rows.push(row);
    }

    return rows;
}


// =====================================================
// 2. UPLOAD QUESTIONS
// =====================================================

async function uploadQuestions() {
    const fileInput = $("#csvFile");
    const file = fileInput?.files?.[0];
    const status = $("#uploadStatus");
    const button = $("#uploadBtn");

    if (!file) {
        return notice(status, "Choose a CSV file first.", "error");
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
        return notice(status, "Please select a CSV file.", "error");
    }

    const subjectId = $("#subject").value;
    const grade = Number($("#grade").value);

    if (!subjectId) {
        return notice(status, "Please select a subject.", "error");
    }

    if (![9, 10, 11, 12].includes(grade)) {
        return notice(status, "Please select a valid grade.", "error");
    }

    button.disabled = true;

    try {
        // Check logged-in admin
        const { data: authData, error: authError } =
            await db.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
            throw new Error("Please log in as admin.");
        }

        const adminId = authData.user.id;

        // Read CSV
        const text = await file.text();
        const rows = parseCSV(text);

        if (rows.length < 2) {
            throw new Error(
                "CSV must contain a header and at least one question."
            );
        }

        // Read CSV headers
        const headers = rows.shift().map(header =>
            header.toLowerCase().trim().replace(/^\uFEFF/, "")
        );

        const index = key => headers.indexOf(key);

        // Match your Supabase questions table
        const requiredColumns = [
            "question",
            "option_a",
            "option_b",
            "option_c",
            "option_d",
            "correct_index",
            "explanation"
        ];

        const missing = requiredColumns.filter(
            column => index(column) === -1
        );

        if (missing.length) {
            throw new Error(
                "Missing columns: " + missing.join(", ")
            );
        }

        const validQuestions = [];
        const invalidRows = [];

        // Validate every CSV row
        rows.forEach((row, rowIndex) => {
            const get = key => {
                const i = index(key);
                return i === -1 ? "" : (row[i] || "").trim();
            };

            const answer = get("correct_index").toUpperCase();

            const correctIndexMap = {
                A: 0,
                B: 1,
                C: 2,
                D: 3,
                "0": 0,
                "1": 1,
                "2": 2,
                "3": 3
            };

            const correctIndex = correctIndexMap[answer];

            const marksText = get("marks");
            const marks = marksText === "" ? 1 : Number(marksText);

            const options = [
                get("option_a"),
                get("option_b"),
                get("option_c"),
                get("option_d")
            ];

            const question = {
                subject_id: subjectId,
                grade: grade,
                question: get("question"),
                options: options,
                correct_index: correctIndex,
                explanation: get("explanation"),
                topic: get("topic") || null,
                difficulty: get("difficulty") || "medium",
                marks: marks,
                created_by: adminId
            };

            if (
                !question.question ||
                options.some(option => !option) ||
                correctIndex === undefined ||
                !question.explanation ||
                !Number.isFinite(marks) ||
                marks <= 0
            ) {
                invalidRows.push(rowIndex + 2);
            } else {
                validQuestions.push(question);
            }
        });

        if (invalidRows.length > 0) {
            throw new Error(
                "Invalid CSV rows: " +
                invalidRows.slice(0, 30).join(", ") +
                ". Check the question, four options, correct_index, explanation and marks."
            );
        }

        if (validQuestions.length === 0) {
            throw new Error("No valid questions found in the CSV.");
        }

        // Insert questions in batches
        let uploaded = 0;

        for (let i = 0; i < validQuestions.length; i += 100) {
            const batch = validQuestions.slice(i, i + 100);

            const { error } = await db
                .from("questions")
                .insert(batch);

            if (error) throw error;

            uploaded += batch.length;

            notice(
                status,
                `Uploading... ${uploaded} of ${validQuestions.length} questions saved.`,
                "success"
            );
        }

        notice(
            status,
            `Success! ${uploaded} questions uploaded successfully.`,
            "success"
        );

        fileInput.value = "";

        // Refresh question statistics
        await loadQuestionStatistics();

    } catch (error) {
        console.error("Question upload error:", error);

        notice(
            status,
            "Upload failed: " + error.message,
            "error"
        );
    } finally {
        button.disabled = false;
    }
}


// =====================================================
// 3. LOAD QUESTION STATISTICS
// =====================================================

async function loadQuestionStatistics() {
    const { count, error } = await db
        .from("questions")
        .select("id", {
            count: "exact",
            head: true
        });

    if (error) {
        console.error(error);
        return;
    }

    const totalElement = $("#totalQuestions");

    if (totalElement) {
        totalElement.textContent = count ?? 0;
    }

    const { data: subjects, error: subjectError } = await db
        .from("subjects")
        .select("id,name,grade")
        .order("grade")
        .order("name");

    if (subjectError) {
        $("#questionCounts").textContent = subjectError.message;
        return;
    }

    const counts = await Promise.all(
        (subjects || []).map(async subject => {
            const result = await db
                .from("questions")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("subject_id", subject.id);

            if (result.error) throw result.error;

            return `
                <p>
                    Grade ${subject.grade} · ${esc(subject.name)}:
                    <strong>${result.count ?? 0}</strong>
                </p>
            `;
        })
    );

    $("#questionCounts").innerHTML =
        counts.join("") || "No subjects found.";
}


// =====================================================
// 4. LOAD SUBJECTS BY GRADE
// =====================================================

let adminSubjects = [];

function filterSubjects() {
    const gradeSelect = $("#grade");
    const subjectSelect = $("#subject");

    const selectedGrade = Number(gradeSelect.value);

    const filtered = adminSubjects.filter(
        subject => Number(subject.grade) === selectedGrade
    );

    subjectSelect.innerHTML = "";

    if (filtered.length === 0) {
        subjectSelect.innerHTML =
            '<option value="">No subjects available</option>';
        return;
    }

    subjectSelect.innerHTML =
        '<option value="">Select Subject</option>';

    filtered.forEach(subject => {
        const option = document.createElement("option");

        // IMPORTANT: use the Supabase UUID
        option.value = subject.id;
        option.textContent = subject.name;

        subjectSelect.appendChild(option);
    });
}


// =====================================================
// 5. ADMIN DASHBOARD
// =====================================================

(async function initializeAdminDashboard() {
    try {
        // Check admin role
        const profile = await requireRole(["admin"]);

        if (!profile) return;

        await setupProfileWidget(profile);

        // Load database information
        const [
            paymentResult,
            studentResult,
            subjectResult,
            questionResult
        ] = await Promise.all([

            db.from("payments")
                .select(
                    "*,profiles!payments_student_id_fkey(full_name,email,grade)"
                )
                .order("created_at", { ascending: false }),

            db.from("profiles")
                .select("*")
                .eq("role", "student")
                .order("created_at", { ascending: false }),

            db.from("subjects")
                .select("id,name,grade")
                .order("grade")
                .order("name"),

            db.from("questions")
                .select("id", {
                    count: "exact",
                    head: true
                })
        ]);

        if (paymentResult.error) throw paymentResult.error;
        if (studentResult.error) throw studentResult.error;
        if (subjectResult.error) throw subjectResult.error;
        if (questionResult.error) throw questionResult.error;

        const payments = paymentResult.data || [];
        const students = studentResult.data || [];

        adminSubjects = subjectResult.data || [];

        // Dashboard statistics
        const pendingCount = payments.filter(
            payment => payment.status === "pending"
        ).length;

        $("#stats").innerHTML = `
            <div class="stat-card">
                <p>Total Students</p>
                <h3>${students.length}</h3>
            </div>

            <div class="stat-card">
                <p>Pending Payments</p>
                <h3>${pendingCount}</h3>
            </div>

            <div class="stat-card">
                <p>Total Questions</p>
                <h3>${questionResult.count ?? 0}</h3>
            </div>
        `;

        // Load payments
        $("#payments").innerHTML = payments.map(payment => {
            const student = payment.profiles || {};

            return `
                <div class="payment-item">

                    <h3>${esc(student.full_name || payment.student_id)}</h3>

                    <p><strong>Email:</strong> ${esc(student.email || "")}</p>

                    <p><strong>Grade:</strong> ${esc(student.grade || "Not specified")}</p>

                    <p>
                        <strong>Amount:</strong>
                        ${esc(payment.amount)} ${esc(payment.currency || "ETB")}
                    </p>

                    <p><strong>Method:</strong> ${esc(payment.method || "")}</p>

                    <p>
                        <strong>Transaction reference:</strong>
                        ${esc(payment.transaction_ref || "Not provided")}
                    </p>

                    <p>
                        <strong>Payment date:</strong>
                        ${esc(payment.paid_at || "Not provided")}
                    </p>

                    <p>
                        <strong>Status:</strong>
                        <span class="status ${esc(payment.status)}">
                            ${esc(payment.status)}
                        </span>
                    </p>

                    ${
                        payment.receipt_url
                        ? `
                            <p>
                                <strong>Receipt path:</strong>
                                ${esc(payment.receipt_url)}
                            </p>
                        `
                        : `<p>No receipt uploaded.</p>`
                    }

                    ${
                        payment.admin_note
                        ? `<p><strong>Admin note:</strong> ${esc(payment.admin_note)}</p>`
                        : ""
                    }

                    ${
                        payment.status === "pending"
                        ? `
                            <div class="payment-actions">

                                <button
                                    type="button"
                                    class="admin-btn approve-btn"
                                    data-approve="${payment.id}">
                                    Approve Payment
                                </button>

                                <button
                                    type="button"
                                    class="admin-btn reject-btn"
                                    data-reject="${payment.id}">
                                    Reject Payment
                                </button>

                            </div>
                        `
                        : ""
                    }

                </div>
            `;
        }).join("") || "No payment submissions found.";

        // Payment approval and rejection
        $("#payments").addEventListener("click", async event => {
            const button = event.target.closest(
                "[data-approve], [data-reject]"
            );

            if (!button) return;

            const paymentId =
                button.dataset.approve || button.dataset.reject;

            const approve = Boolean(button.dataset.approve);

            const confirmed = confirm(
                approve
                    ? "Have you verified this student's CBE payment?"
                    : "Are you sure you want to reject this payment?"
            );

            if (!confirmed) return;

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
                        ? "Payment approved successfully."
                        : "Payment rejected successfully."
                );

                location.reload();

            } catch (error) {
                alert("Payment review failed: " + error.message);
                button.disabled = false;
            }
        });

        // Student management
        $("#students").innerHTML = students.map(student => `
            <div class="student-item">

                <strong>${esc(student.full_name || student.email)}</strong>

                <p><strong>Email:</strong> ${esc(student.email)}</p>

                <p><strong>Grade:</strong> ${esc(student.grade || "Not specified")}</p>

                <p>
                    <strong>Account status:</strong>
                    ${esc(student.account_status || "Not specified")}
                </p>

            </div>
        `).join("") || "No students found.";

        // Grade and subject dropdowns
        $("#grade").addEventListener("change", filterSubjects);
        filterSubjects();

        // Question statistics
        await loadQuestionStatistics();

        // Upload button
        $("#uploadBtn").addEventListener("click", uploadQuestions);

    } catch (error) {
        console.error("Admin dashboard error:", error);
        alert("Admin dashboard error: " + error.message);
    }
})();
