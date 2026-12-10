
// =====================================================
// LOOMII TECH - ADMIN DASHBOARD
// Student Management + Soft Hide + Payments + CSV
// =====================================================

(async function initializeAdminDashboard() {

    const $ = selector => document.querySelector(selector);

    let students = [];
    let payments = [];
    let subjects = [];

    let currentSearch = "";
    let currentGrade = "";

    // -------------------------------------------------
    // 1. HELPERS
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

    function statusClass(status) {
        status = String(status || "").toLowerCase();

        if (status.includes("approved")) return "approved";
        if (status.includes("rejected")) return "rejected";

        return "pending";
    }

    function emptyMessage(message) {
        return `<div class="empty-message">${escapeHTML(message)}</div>`;
    }

    try {

        // -------------------------------------------------
        // 2. CHECK SUPABASE
        // -------------------------------------------------

        if (typeof db === "undefined" || !db) {
            throw new Error("Supabase database not found. Check config.js.");
        }

        if (typeof requireRole !== "function") {
            throw new Error("requireRole() not found. Check auth.js.");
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
        // 4. LOAD DATABASE
        // -------------------------------------------------

        async function loadDashboardData() {

            const results = await Promise.all([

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

            const [
                paymentResult,
                studentResult,
                subjectResult,
                questionResult
            ] = results;

            if (paymentResult.error) {
                throw new Error("Payments: " + paymentResult.error.message);
            }

            if (studentResult.error) {
                throw new Error("Students: " + studentResult.error.message);
            }

            if (subjectResult.error) {
                throw new Error("Subjects: " + subjectResult.error.message);
            }

            if (questionResult.error) {
                throw new Error("Questions: " + questionResult.error.message);
            }

            payments = paymentResult.data || [];
            students = studentResult.data || [];
            subjects = subjectResult.data || [];

            updateStatistics(questionResult.count ?? 0);

            renderStudents();
            renderPayments();
            loadQuestionStatistics();
        }

        // -------------------------------------------------
        // 5. DASHBOARD STATISTICS
        // -------------------------------------------------

        function updateStatistics(totalQuestions) {

            const activeStudents = students.filter(
                student => student.is_hidden !== true
            );

            const hiddenStudents = students.filter(
                student => student.is_hidden === true
            );

            const pendingPayments = payments.filter(
                payment => payment.status === "pending"
            ).length;

            if ($("#totalStudents")) {
                $("#totalStudents").textContent = activeStudents.length;
            }

            if ($("#pendingPayments")) {
                $("#pendingPayments").textContent = pendingPayments;
            }

            if ($("#totalQuestions")) {
                $("#totalQuestions").textContent = totalQuestions;
            }

            if ($("#hiddenStudentCount")) {
                $("#hiddenStudentCount").textContent = hiddenStudents.length;
            }

            if ($("#hiddenStudentLabel")) {
                $("#hiddenStudentLabel").textContent =
                    `${hiddenStudents.length} hidden`;
            }
        }

        // -------------------------------------------------
        // 6. STUDENT MANAGEMENT
        // -------------------------------------------------

        const studentsContainer = $("#students");
        const hiddenContainer = $("#hiddenStudents");

        function renderStudents() {

            if (!studentsContainer || !hiddenContainer) return;

            const activeStudents = students.filter(
                student => student.is_hidden !== true
            );

            const hiddenStudents = students.filter(
                student => student.is_hidden === true
            );

            // SEARCH AND FILTER

            const filteredStudents = activeStudents.filter(student => {

                const searchText = [
                    student.full_name,
                    student.email
                ].join(" ").toLowerCase();

                const matchesSearch =
                    searchText.includes(currentSearch);

                const matchesGrade =
                    !currentGrade ||
                    String(student.grade) === currentGrade;

                return matchesSearch && matchesGrade;
            });

            // ACTIVE STUDENTS

            if (filteredStudents.length === 0) {

                studentsContainer.innerHTML =
                    emptyMessage("No matching active students found.");

            } else {

                studentsContainer.innerHTML = filteredStudents.map(student => {

                    const id = escapeHTML(student.id);

                    return `
                        <article class="student-item">

                            <h3>
                                👨‍🎓
                                ${escapeHTML(
                                    student.full_name || "Unnamed Student"
                                )}
                            </h3>

                            <p>
                                <strong>Email:</strong>
                                ${escapeHTML(student.email || "Not available")}
                            </p>

                            <p>
                                <strong>Phone:</strong>
                                ${escapeHTML(student.phone || "Not provided")}
                            </p>

                            <p>
                                <strong>Grade:</strong>
                                ${escapeHTML(student.grade ?? "Not specified")}
                            </p>

                            <p>
                                <strong>Account status:</strong>
                                <span class="status ${statusClass(student.account_status)}">
                                    ${escapeHTML(
                                        student.account_status || "Unknown"
                                    )}
                                </span>
                            </p>

                            <p>
                                <strong>Registered:</strong>
                                ${escapeHTML(
                                    student.created_at
                                        ? new Date(student.created_at).toLocaleDateString()
                                        : "Unknown"
                                )}
                            </p>

                            <button
                                type="button"
                                class="admin-btn secondary-btn"
                                data-hide-student="${id}">
                                Hide from Dashboard
                            </button>

                        </article>
                    `;
                }).join("");
            }

            // HIDDEN STUDENTS

            if (hiddenStudents.length === 0) {

                hiddenContainer.innerHTML =
                    emptyMessage("There are no hidden students.");

            } else {

                hiddenContainer.innerHTML = hiddenStudents.map(student => {

                    const id = escapeHTML(student.id);

                    return `
                        <article class="student-item">

                            <h3>
                                🗃️
                                ${escapeHTML(
                                    student.full_name || "Unnamed Student"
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
                                <strong>Account status:</strong>
                                ${escapeHTML(
                                    student.account_status || "Unknown"
                                )}
                            </p>

                            <button
                                type="button"
                                class="admin-btn restore-btn"
                                data-restore-student="${id}">
                                ↩ Restore Student
                            </button>

                        </article>
                    `;
                }).join("");
            }

            updateStatistics(
                Number($("#totalQuestions")?.textContent || 0)
            );
        }

        // SEARCH

        $("#studentSearch")?.addEventListener("input", event => {

            currentSearch = event.target.value.trim().toLowerCase();

            renderStudents();
        });

        // GRADE FILTER

        $("#studentGradeFilter")?.addEventListener("change", event => {

            currentGrade = event.target.value;

            renderStudents();
        });

        // HIDE AND RESTORE STUDENTS

        if (studentsContainer) {

            studentsContainer.addEventListener("click", async event => {

                const button = event.target.closest("[data-hide-student]");

                if (!button) return;

                const studentId = button.dataset.hideStudent;

                const student = students.find(
                    item => item.id === studentId
                );

                if (!student) return;

                const confirmed = confirm(
                    `Hide ${student.full_name || student.email} from the active student list?\n\n` +
                    "This will NOT delete their Supabase record or payment history."
                );

                if (!confirmed) return;

                button.disabled = true;

                try {

                    const { data, error } = await db
                        .from("profiles")
                        .update({ is_hidden: true })
                        .eq("id", studentId)
                        .eq("role", "student")
                        .eq("is_hidden", false)
                        .select("id");

                    if (error) throw error;

                    if (!data || data.length === 0) {
                        throw new Error(
                            "No student was updated. Check admin permissions."
                        );
                    }

                    student.is_hidden = true;

                    renderStudents();

                    alert(
                        "Student hidden successfully. Their Supabase record is preserved."
                    );

                } catch (error) {

                    console.error("Hide student error:", error);

                    alert(
                        "Could not hide student: " + error.message
                    );

                    button.disabled = false;
                }
            });
        }

        if (hiddenContainer) {

            hiddenContainer.addEventListener("click", async event => {

                const button = event.target.closest(
                    "[data-restore-student]"
                );

                if (!button) return;

                const studentId = button.dataset.restoreStudent;

                const student = students.find(
                    item => item.id === studentId
                );

                if (!student) return;

                if (!confirm(
                    `Restore ${student.full_name || student.email} to the active student list?`
                )) return;

                button.disabled = true;

                try {

                    const { data, error } = await db
                        .from("profiles")
                        .update({ is_hidden: false })
                        .eq("id", studentId)
                        .eq("role", "student")
                        .eq("is_hidden", true)
                        .select("id");

                    if (error) throw error;

                    if (!data || data.length === 0) {
                        throw new Error(
                            "No student was restored. Check admin permissions."
                        );
                    }

                    student.is_hidden = false;

                    renderStudents();

                    alert("Student restored successfully!");

                } catch (error) {

                    console.error("Restore student error:", error);

                    alert(
                        "Could not restore student: " + error.message
                    );

                    button.disabled = false;
                }
            });
        }

        // -------------------------------------------------
        // 7. PAYMENT MANAGEMENT
        // -------------------------------------------------

        function renderPayments() {

            const container = $("#payments");

            if (!container) return;

            if (!payments.length) {
                container.innerHTML =
                    emptyMessage("No payment submissions found.");
                return;
            }

            container.innerHTML = payments.map(payment => {

                const student = payment.profiles || {};

                const receipt = payment.receipt_url
                    ? `
                        <p><strong>Payment Receipt:</strong></p>

                        <a href="${escapeHTML(payment.receipt_url)}"
                           target="_blank"
                           rel="noopener noreferrer">

                            <img
                                src="${escapeHTML(payment.receipt_url)}"
                                class="receipt-image"
                                alt="Payment receipt">

                        </a>
                    `
                    : `<p>No receipt uploaded.</p>`;

                const actions = payment.status === "pending"
                    ? `
                        <div class="payment-actions">

                            <button
                                type="button"
                                class="admin-btn approve-btn"
                                data-approve="${escapeHTML(payment.id)}">
                                Approve Payment
                            </button>

                            <button
                                type="button"
                                class="admin-btn reject-btn"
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
                    <article class="payment-item">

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
                            ${escapeHTML(
                                payment.transaction_ref || "Not provided"
                            )}
                        </p>

                        <p>
                            <strong>Payment date:</strong>
                            ${escapeHTML(payment.paid_at || "Not provided")}
                        </p>

                        <p>
                            <strong>Status:</strong>
                            <span class="status ${statusClass(payment.status)}">
                                ${escapeHTML(payment.status || "Unknown")}
                            </span>
                        </p>

                        ${receipt}

                        ${payment.admin_note
                            ? `<p><strong>Admin note:</strong> ${escapeHTML(payment.admin_note)}</p>`
                            : ""
                        }

                        ${actions}

                    </article>
                `;

            }).join("");

            container.addEventListener("click", handlePaymentAction);
        }

        async function handlePaymentAction(event) {

            const button = event.target.closest(
                "[data-approve], [data-reject]"
            );

            if (!button) return;

            const paymentId =
                button.dataset.approve ||
                button.dataset.reject;

            const approve = Boolean(button.dataset.approve);

            if (!confirm(
                approve
                    ? "Have you verified this student's CBE payment?"
                    : "Are you sure you want to reject this payment?"
            )) return;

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
        }

        // -------------------------------------------------
        // 8. SUBJECTS BY GRADE
        // -------------------------------------------------

        const gradeSelect = $("#grade");
        const subjectSelect = $("#subject");

        function filterSubjects() {

            if (!gradeSelect || !subjectSelect) return;

            const selectedGrade = Number(gradeSelect.value);

            const filteredSubjects = subjects.filter(
                subject => Number(subject.grade) === selectedGrade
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

                option.value = subject.id;
                option.textContent = subject.name;

                subjectSelect.appendChild(option);
            });
        }

        if (gradeSelect && subjectSelect) {

            gradeSelect.addEventListener("change", filterSubjects);

            filterSubjects();
        }

        // -------------------------------------------------
        // 9. QUESTION STATISTICS
        // -------------------------------------------------

        async function loadQuestionStatistics() {

            const container = $("#questionCounts");

            if (!container) return;

            try {

                const counts = await Promise.all(

                    subjects.map(async subject => {

                        const { count, error } = await db
                            .from("questions")
                            .select("id", {
                                count: "exact",
                                head: true
                            })
                            .eq("subject_id", subject.id);

                        if (error) throw error;

                        return `
                            <p>
                                Grade ${escapeHTML(subject.grade)}
                                · ${escapeHTML(subject.name)}:

                                <strong>${count ?? 0}</strong>
                            </p>
                        `;
                    })
                );

                container.innerHTML =
                    counts.join("") || emptyMessage("No subjects found.");

            } catch (error) {

                container.textContent =
                    "Could not load statistics: " + error.message;
            }
        }

        // -------------------------------------------------
        // 10. CSV UPLOAD
        // -------------------------------------------------

        const uploadButton = $("#uploadBtn");

        if (uploadButton) {
            uploadButton.addEventListener("click", uploadQuestions);
        }

        async function uploadQuestions(event) {

            event.preventDefault();

            const fileInput = $("#csvFile");
            const statusElement = $("#uploadStatus");
            const file = fileInput?.files?.[0];

            if (!file) {
                showMessage(statusElement, "Choose a CSV file first.");
                return;
            }

            if (!file.name.toLowerCase().endsWith(".csv")) {
                showMessage(statusElement, "Please select a CSV file.");
                return;
            }

            const grade = Number(gradeSelect?.value);
            const subjectId = subjectSelect?.value;

            if (![9, 10, 11, 12].includes(grade)) {
                showMessage(statusElement, "Select a valid grade.");
                return;
            }

            if (!subjectId) {
                showMessage(statusElement, "Please select a subject.");
                return;
            }

            uploadButton.disabled = true;

            try {

                const {
                    data: authData,
                    error: authError
                } = await db.auth.getUser();

                if (authError) throw authError;

                if (!authData.user) {
                    throw new Error("Please log in as admin.");
                }

                const csvText = (await file.text()).replace(/^\uFEFF/, "");

                const rows = parseCSV(csvText);

                if (rows.length < 2) {
                    throw new Error(
                        "CSV must contain a header and at least one question."
                    );
                }

                const headers = rows.shift().map(header =>
                    header.toLowerCase().trim().replace(/^\uFEFF/, "")
                );

                const index = name => headers.indexOf(name);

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
                        "Missing columns: " + missingColumns.join(", ")
                    );
                }

                const answerMap = {
                    A: 0, B: 1, C: 2, D: 3,
                    "0": 0, "1": 1, "2": 2, "3": 3
                };

                const validQuestions = [];
                const invalidRows = [];

                rows.forEach((row, rowIndex) => {

                    const get = name => {
                        const column = index(name);
                        return column === -1
                            ? ""
                            : String(row[column] ?? "").trim();
                    };

                    const answer = get("correct_index").toUpperCase();

                    const correctIndex = answerMap[answer];

                    const options = [
                        get("option_a"),
                        get("option_b"),
                        get("option_c"),
                        get("option_d")
                    ];

                    const marksText = get("marks");
                    const marks = marksText === "" ? 1 : Number(marksText);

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

                if (invalidRows.length) {
                    throw new Error(
                        "Invalid CSV rows: " +
                        invalidRows.slice(0, 25).join(", ")
                    );
                }

                if (!validQuestions.length) {
                    throw new Error("No valid questions found.");
                }

                let uploaded = 0;

                for (let i = 0; i < validQuestions.length; i += 100) {

                    const batch = validQuestions.slice(i, i + 100);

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

                fileInput.value = "";

                showMessage(
                    statusElement,
                    `Success! ${uploaded} questions uploaded successfully.`,
                    "success"
                );

                const refreshed = await db
                    .from("questions")
                    .select("id", {
                        count: "exact",
                        head: true
                    });

                if (!refreshed.error) {
                    $("#totalQuestions").textContent = refreshed.count ?? 0;
                }

                await loadQuestionStatistics();

            } catch (error) {

                console.error("CSV upload error:", error);

                showMessage(
                    statusElement,
                    "Upload failed: " + error.message,
                    "error"
                );

            } finally {

                uploadButton.disabled = false;
            }
        }

        // -------------------------------------------------
        // 11. START DASHBOARD
        // -------------------------------------------------

        await loadDashboardData();

    } catch (error) {

        console.error("Admin dashboard error:", error);

        alert("Admin dashboard error: " + error.message);
    }

})();


// =====================================================
// CSV PARSER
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

        } else if (
            (char === "\n" || char === "\r") &&
            !quoted
        ) {

            if (char === "\r" && next === "\n") i++;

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
        throw new Error("CSV has an unclosed quotation mark.");
    }

    return rows;
}
