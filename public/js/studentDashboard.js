const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileRole = document.getElementById("profileRole");
const welcomeHeading = document.getElementById("welcomeHeading");
const studentPhoto = document.getElementById("studentPhoto");
const studentMonogram = document.getElementById("studentMonogram");
const studentEmail = document.getElementById("studentEmail");
const studentProgram = document.getElementById("studentProgram");
const studentYear = document.getElementById("studentYear");
const logoutButton = document.getElementById("logoutButton");
const sidebar = document.getElementById("sidebar");
const sidebarScrim = document.getElementById("sidebarScrim");
const mobileMenuButton = document.getElementById("mobileMenuButton");

function getInitials(name = "") {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatYearLabel(year) {
    const map = { 1: "1st Year", 2: "2nd Year", 3: "3rd Year", 4: "4th Year", 5: "5th Year" };
    return map[Number(year)] || `Year ${year}`;
}

mobileMenuButton.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    sidebarScrim.hidden = !isOpen;
});

sidebarScrim.addEventListener("click", () => {
    sidebar.classList.remove("open");
    sidebarScrim.hidden = true;
});

logoutButton.addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login.html";
});

(async function init() {
    try {
        const response = await fetch("/api/auth/me");
        if (!response.ok) {
            window.location.href = "/login.html";
            return;
        }

        const { user, profile } = await response.json();
        if (user.role !== "student") {
            window.location.href = "/index.html";
            return;
        }

        const initials = getInitials(user.name);
        profileAvatar.textContent = initials;
        profileName.textContent = user.name;
        profileRole.textContent = user.role;

        welcomeHeading.textContent = `Welcome, ${user.name}`;
        studentEmail.textContent = user.email;

        if (profile) {
            studentProgram.textContent = profile.program || profile.course || "-";
            studentYear.textContent = profile.yearLevel ? formatYearLabel(profile.yearLevel) : "-";

            if (profile.photo) {
                studentPhoto.src = profile.photo;
                studentPhoto.alt = user.name;
                studentPhoto.hidden = false;
                studentMonogram.hidden = true;
            } else {
                studentMonogram.textContent = initials;
            }
        } else {
            studentMonogram.textContent = initials;
        }
    } catch (error) {
        window.location.href = "/login.html";
    }
})();
