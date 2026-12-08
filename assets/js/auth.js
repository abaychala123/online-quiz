
async function requireRole(allowedRoles = []) {
    const { data: authData, error: authError } =
        await db.auth.getUser();

    if (authError || !authData.user) {
        window.location.href = "login.html";
        return null;
    }

    const { data: profile, error } = await db
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();

    if (error || !profile) {
        alert("Profile not found.");
        await db.auth.signOut();
        window.location.href = "login.html";
        return null;
    }

    if (!allowedRoles.includes(profile.role)) {
        alert("You do not have admin permission.");
        window.location.href = "index.html";
        return null;
    }

    if (profile.role === "student" &&
        profile.account_status !== "approved") {
        window.location.href = "registration-payment.html";
        return null;
    }

    if (profile.role === "admin" &&
        profile.account_status !== "approved") {
        alert("Admin account is not approved.");
        await db.auth.signOut();
        window.location.href = "login.html";
        return null;
    }

    return profile;
}

async function logout() {
    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    window.location.href = "login.html";
}

async function setupProfileWidget(profile) {
    const widget = document.getElementById("profileWidget");

    if (!widget) return;

    widget.textContent = profile.full_name || profile.email;
}
