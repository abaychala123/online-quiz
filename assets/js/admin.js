
// =====================================================
// LOOMII TECH - ADMIN DASHBOARD
// Complete admin management and CSV question uploader
// =====================================================

(async function initializeAdminDashboard() {

    const $ = selector => document.querySelector(selector);

    // -------------------------------------------------
    // 1. HELPER FUNCTIONS
    // -------------------------------------------------

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function showMessage(element, message, type = "error") {
        if (!element) {
            alert(message);
            return;
        }

        element.textContent = message;
        element.className = `notice ${type}`;
    }

    try {

        // -------------------------------------------------
        // 2. CHECK SUPABASE CONNECTION
        // -------------------------------------------------

        if (typeof db === "undefined" || !db) {
            throw new Error(
                "Supabase database not found. Check config.js."
            );
        }

        if (typeof requireRole !== "function") {
            throw new Error(
                "requireRole() not found. Check auth.js."
            );
        }

        // -------------------------------------------------
        // 3. ADMIN AUTHENTICATION
        // -------------------------------------------------

        const profile = await requireRole(["admin"]);

        if (!profile) return;

        if (typeof setupProfileWidget === "function") {
            await setupProfileWidget(profile);
        }

        // -------------------------------------------------
        // 4. LOAD DATABASE INFORMATION
        // -------------------------------------------------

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

        if (paymentResult.error)
            throw new Error("Payments: " + paymentResult.error.message);

        if (studentResult.error)
            throw new Error("Students: " + studentResult.error.message);

        if (subjectResult.error)
            throw new Error("Subjects: " + subjectResult.error.message);

        if (questionResult.error)
            throw new Error("Questions: " + questionResult.error.message);

        const payments = paymentResult.data || [];
        const students = studentResult.data || [];
        const subjects = subjectResult.data || [];

        // -------------------------------------------------
        // 5. DASHBOARD STATISTICS
        // -------------------------------------------------

        const stats = $("#stats");

        if (stats) {

            const pendingPayments = payments.filter(
                p => p.status === "pending"
            ).length;

            stats.innerHTML = `
                <div class="stat-card">
                    <p>Total Students</p>
                    <h3>${students.length}</h3>
                </div>

                <div class="stat-card">
                    <p>Pending Payments</p>
                    <h3>${pendingPayments}</h3>
                </div>

                <div class="stat-card">
                    <p>Total Questions</p>
                    <h3>${questionResult.count ?? 0}</h3>
                </div>
            `;
        }

        // -------------------------------------------------
        // 6. PAYMENT MANAGEMENT
        // -------------------------------------------------

        const paymentsContainer = $("#payments");

        if (paymentsContainer) {

            paymentsContainer.innerHTML = payments.map(payment => {

                const student = payment.profiles || {};

                const receipt = payment.receipt_url
                    ? `
                        <div class="receipt-container">

                            <p><strong>Payment Receipt:</strong></p>

                            <a href="${escapeHTML(payment.receipt_url)}"
                               target="_blank"
                               rel="noopener noreferrer">

                                <img
                                    src="${escapeHTML(payment.receipt_url)}"
                                    class="receipt-image"
                                    alt="Payment receipt"
                                >

                            </a>
                        </div>
                    `
                    : `
                        <p class="notice error">
                            No receipt uploaded.
                        </p>
                    `;

                const actions = payment.status === "pending"
                    ? `
                        <div class="payment-actions">

                            <button
                                type="button"
                                class="btn small"
                                data-approve="${escapeHTML(payment.id)}">

                                Approve Payment

                            </button>

                            <button
                                type="button"
                                class="btn danger small"
                                data-reject="${escapeHTML(payment.id)}">

                                Reject Payment

                            </button>

                        </div>
                    `
                    : `
                        <p>
                            <strong>Review status:</strong>
                            ${escapeHTML(payment.status)}
                        </p>
                    `;

                return `
                    <div class="payment-item">

                        <h3>
                            ${escapeHTML(
                                student.full_name || payment.student_id
                            )}
                        </h3>

                        <p>
                            <strong>Email:</strong>
                            ${escapeHTML(student.email || "")}
                        </p>

                        <p>
                            <strong>Grade:</strong>
                            ${escapeHTML(student.grade ?? "Not specified")}
                        </p>

                        <p>
                            <strong>Amount:</strong>
                            ${escapeHTML(payment.amount)}
                            ${escapeHTML(payment.currency || "ETB")}
                        </p>

                        <p>
                            <strong>Method:</strong>
                            ${escapeHTML(payment.method || "Not specified")}
                        </p>

                        <p>
                            <strong>Transaction reference:</strong>
                            ${escapeHTML(payment.transaction_ref || "Not provided")}
                        </p>

                        <p>
                            <strong>Payment date:</strong>
                            ${escapeHTML(payment.paid_at || "Not provided")}
                        </p>

                        <p>
                            <strong>Status:</strong>
                            ${escapeHTML(payment.status || "Unknown")}
                        </p>

                        ${receipt}

                        ${payment.admin_note
                            ? `<p><strong>Admin note:</strong> ${escapeHTML(payment.admin_note)}</p>`
                            : ""
                        }

                        ${actions}

                    </div>
                `;

            }).join("") || "No payment submissions found.";

            // APPROVE / REJECT PAYMENT

            paymentsContainer.addEventListener("click", async event => {

                const button = event.target.closest(
                    "[data-approve], [data-reject]"
                );

                if (!button) return;

                const paymentId =
                    button.dataset.approve ||
                    button.dataset.reject;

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

            });
        }

        // -------------------------------------------------
        // 7. STUDENT MANAGEMENT
        // -------------------------------------------------

        const studentsContainer = $("#students");

        if (studentsContainer) {

            studentsContainer.innerHTML = students.map(student => `

                <div class="student-item">

                    <strong>
                        ${escapeHTML(
                            student.full_name || student.email
                        )}
                    </strong>

                    <p>
                        <strong>Email:</strong>
                        ${escapeHTML(student.email)}
                    </p>

                    <p>
                        <strong>Grade:</strong>
                        ${escapeHTML(student.grade ?? "Not specified")}
                    </p>

                    <p>
                        <strong>Account status:</strong>
                        ${escapeHTML(student.account_status || "Not specified")}
                    </p>

                </div>

            `).join("") || "No students found.";
        }

        // -------------------------------------------------
        // 8. LOAD SUBJECTS BY GRADE
        // -------------------------------------------------

        const gradeSelect = $("#grade");
        const subjectSelect = $("#subject");

        function filterSubjects() {

            if (!gradeSelect || !subjectSelect) return;

            const selectedGrade = Number(gradeSelect.value);

            const filteredSubjects = subjects.filter(
                subject =>
                    Number(subject.grade) === selectedGrade
            );

            subjectSelect.innerHTML = "";

            const placeholder = document.createElement("option");

            placeholder.value = "";

            placeholder.textContent = filteredSubjects.length
                ? "Select Subject"
                : `No subjects found for Grade ${selectedGrade}`;

            subjectSelect.appendChild(placeholder);

            filteredSubjects.forEach(subject => {

                const option = document.createElement("option");

                // Supabase subject UUID
                option.value = subject.id;

                option.textContent = subject.name;

                subjectSelect.appendChild(option);

            });
        }

        if (gradeSelect && subjectSelect) {

            gradeSelect.addEventListener(
                "change",
                filterSubjects
            );

            filterSubjects();

            if (subjects.length === 0) {

                subjectSelect.innerHTML = `
                    <option value="">
                        No subjects found in database
                    </option>
                `;
            }

        } else {

            console.error(
                "Grade or subject dropdown not found."
            );
        }

        // -------------------------------------------------
        // 9. QUESTION STATISTICS
        // -------------------------------------------------

        const questionCounts = $("#questionCounts");

        if (questionCounts) {

            try {

                const counts = await Promise.all(

                    subjects.map(async subject => {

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
                                Grade ${escapeHTML(subject.grade)}
                                · ${escapeHTML(subject.name)}:

                                <strong>
                                    ${result.count ?? 0}
                                </strong>
                            </p>
                        `;
                    })
                );

                questionCounts.innerHTML =
                    counts.join("") || "No subjects found.";

            } catch (error) {

                questionCounts.textContent =
                    "Could not load question statistics: " +
                    error.message;
            }
        }

        // -------------------------------------------------
        // 10. CSV UPLOAD BUTTON
        // -------------------------------------------------

        const uploadButton = $("#uploadBtn");

        if (uploadButton) {

            uploadButton.addEventListener(
                "click",
                uploadQuestions
            );

        }

        // -------------------------------------------------
        // 11. UPLOAD QUESTIONS
        // -------------------------------------------------

        async function uploadQuestions(event) {

            if (event) event.preventDefault();

            const fileInput = $("#csvFile");

            const statusElement = $("#uploadStatus");

            const file = fileInput?.files?.[0];

            if (!file) {

                showMessage(
                    statusElement,
                    "Choose a CSV file first.",
                    "error"
                );

                return;
            }

            if (!file.name.toLowerCase().endsWith(".csv")) {

                showMessage(
                    statusElement,
                    "Please select a CSV file.",
                    "error"
                );

                return;
            }

            if (!gradeSelect || !subjectSelect) {

                showMessage(
                    statusElement,
                    "Grade or subject dropdown was not found.",
                    "error"
                );

                return;
            }

            const grade = Number(gradeSelect.value);

            const subjectId = subjectSelect.value;

            if (![9, 10, 11, 12].includes(grade)) {

                showMessage(
                    statusElement,
                    "Please select Grade 9, 10, 11 or 12.",
                    "error"
                );

                return;
            }

            if (!subjectId) {

                showMessage(
                    statusElement,
                    "Please select a subject.",
                    "error"
                );

                return;
            }

            uploadButton.disabled = true;

            try {

                // CHECK ADMIN LOGIN

                const {
                    data: authData,
                    error: authError
                } = await db.auth.getUser();

                if (authError) throw authError;

                if (!authData.user) {

                    throw new Error(
                        "Please log in as admin."
                    );
                }

                // READ CSV FILE

                const csvText = (
                    await file.text()
                ).replace(/^\uFEFF/, "");

                const rows = parseCSV(csvText);

                if (rows.length < 2) {

                    throw new Error(
                        "CSV must contain a header and at least one question."
                    );
                }

                // READ HEADERS

                const headers = rows.shift().map(header =>
                    header.toLowerCase().trim().replace(/^\uFEFF/, "")
                );

                const index = name => headers.indexOf(name);

                // REQUIRED CSV COLUMNS

                const requiredColumns = [

                    "question",
                    "option_a",
                    "option_b",
                    "option_c",
                    "option_d",
                    "correct_index",
                    "explanation"

                ];

                const missingColumns = requiredColumns.filter(
                    column => index(column) === -1
                );

                if (missingColumns.length) {

                    throw new Error(
                        "Missing columns: " +
                        missingColumns.join(", ")
                    );
                }

                // ANSWER MAPPING

                const answerMap = {

                    A: 0,
                    B: 1,
                    C: 2,
                    D: 3,

                    "0": 0,
                    "1": 1,
                    "2": 2,
                    "3": 3

                };

                const validQuestions = [];

                const invalidRows = [];

                // VALIDATE QUESTIONS

                rows.forEach((row, rowIndex) => {

                    const get = name => {

                        const column = index(name);

                        return column === -1
                            ? ""
                            : String(row[column] ?? "").trim();
                    };

                    const answer = get(
                        "correct_index"
                    ).toUpperCase();

                    const correctIndex = answerMap[answer];

                    const options = [

                        get("option_a"),
                        get("option_b"),
                        get("option_c"),
                        get("option_d")

                    ];

                    const marksText = get("marks");

                    const marks = marksText === ""
                        ? 1
                        : Number(marksText);

                    const questionText = get("question");

                    const explanation = get("explanation");

                    if (

                        !questionText ||

                        options.some(option => !option) ||

                        correctIndex === undefined ||

                        !explanation ||

                        !Number.isFinite(marks) ||

                        marks <= 0

                    ) {

                        invalidRows.push(rowIndex + 2);

                        return;
                    }

                    // QUESTION OBJECT

                    validQuestions.push({

                        subject_id: subjectId,

                        grade: grade,

                        question: questionText,

                        options: options,

                        correct_index: correctIndex,

                        explanation: explanation,

                        topic: get("topic") || null,

                        difficulty: get("difficulty") || "medium",

                        marks: marks,

                        created_by: authData.user.id

                    });

                });

                if (invalidRows.length > 0) {

                    throw new Error(

                        "Invalid CSV rows: " +

                        invalidRows.slice(0, 25).join(", ") +

                        ". Check question, options, correct_index, explanation and marks."

                    );
                }

                if (validQuestions.length === 0) {

                    throw new Error(
                        "No valid questions found."
                    );
                }

                // INSERT QUESTIONS IN BATCHES OF 100

                let uploaded = 0;

                for (
                    let i = 0;
                    i < validQuestions.length;
                    i += 100
                ) {

                    const batch = validQuestions.slice(
                        i,
                        i + 100
                    );

                    const { error } = await db
                        .from("questions")
                        .insert(batch);

                    if (error) throw error;

                    uploaded += batch.length;

                    showMessage(

                        statusElement,

                        `Uploading... ${uploaded} of ${validQuestions.length} questions saved.`,

                        "success"

                    );
                }

                // SUCCESS

                showMessage(

                    statusElement,

                    `Success! ${uploaded} questions uploaded successfully.`,

                    "success"

                );

                fileInput.value = "";

                // REFRESH TOTAL QUESTION COUNT

                const totalElement = $("#totalQuestions");

                if (totalElement) {

                    const refreshed = await db
                        .from("questions")
                        .select("id", {
                            count: "exact",
                            head: true
                        });

                    if (!refreshed.error) {

                        totalElement.textContent =
                            refreshed.count ?? 0;
                    }
                }

                // REFRESH SUBJECT STATISTICS

                if (questionCounts) {

                    const updatedCounts = await Promise.all(

                        subjects.map(async subject => {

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
                                    Grade ${escapeHTML(subject.grade)}
                                    · ${escapeHTML(subject.name)}:

                                    <strong>
                                        ${result.count ?? 0}
                                    </strong>
                                </p>
                            `;
                        })
                    );

                    questionCounts.innerHTML =
                        updatedCounts.join("");
                }

            } catch (error) {

                console.error(
                    "CSV upload error:",
                    error
                );

                showMessage(

                    statusElement,

                    "Upload failed: " + error.message,

                    "error"

                );

            } finally {

                uploadButton.disabled = false;

            }
        }

    } catch (error) {

        console.error(
            "Admin dashboard error:",
            error
        );

        alert(
            "Admin dashboard error: " + error.message
        );
    }

})();


// =====================================================
// 12. CSV PARSER
// Supports commas, quoted text and escaped quotes
// =====================================================

function parseCSV(text) {

    const rows = [];

    let row = [];

    let value = "";

    let quoted = false;

    for (let i = 0; i < text.length; i++) {

        const char = text[i];

        const next = text[i + 1];

        if (
            char === '"' &&
            quoted &&
            next === '"'
        ) {

            value += '"';

            i++;

        } else if (char === '"') {

            quoted = !quoted;

        } else if (
            char === "," &&
            !quoted
        ) {

            row.push(value.trim());

            value = "";

        } else if (

            (char === "\n" || char === "\r") &&
            !quoted

        ) {

            if (
                char === "\r" &&
                next === "\n"
            ) {

                i++;
            }

            row.push(value.trim());

            if (row.some(cell => cell !== "")) {

                rows.push(row);
            }

            row = [];

            value = "";

        } else {

            value += char;
        }
    }

    row.push(value.trim());

    if (row.some(cell => cell !== "")) {

        rows.push(row);
    }

    if (quoted) {

        throw new Error(
            "CSV has an unclosed quotation mark."
        );
    }

    return rows;
}
