const teacherForm = document.getElementById("teacherForm");
const teacherList = document.getElementById("teacherList");
const recordCount = document.getElementById("recordCount");
const message = document.getElementById("message");
const drawerMessage = document.getElementById("drawerMessage");
const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileRole = document.getElementById("profileRole");
const roleNote = document.getElementById("roleNote");
const actionsHeader = document.getElementById("actionsHeader");
const logoutButton = document.getElementById("logoutButton");
const addTeacherButton = document.getElementById("addTeacherButton");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const drawerTitle = document.getElementById("drawerTitle");
const drawerCloseButton = document.getElementById("drawerCloseButton");
const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");
const passwordInput = document.getElementById("password");
const photoInput = document.getElementById("photo");
const photoPreview = document.getElementById("photoPreview");
const photoPlaceholder = document.getElementById("photoPlaceholder");
const removePhotoLabel = document.getElementById("removePhotoLabel");
const removePhotoCheckbox = document.getElementById("removePhoto");
const searchInput = document.getElementById("searchInput");
const clearFilterButton = document.getElementById("clearFilterButton");
const sidebar = document.getElementById("sidebar");
const sidebarScrim = document.getElementById("sidebarScrim");
const mobileMenuButton = document.getElementById("mobileMenuButton");

let currentUser = null;
let editingId = null;
let previewObjectUrl = null;
let messageTimer = null;

function getFullName(record) {
    return [record.firstName, record.middleName, record.lastName].filter(Boolean).join(" ") || record.name || "";
}

function splitLegacyName(record) {
    if (record.firstName || record.lastName) {
        return {
            firstName: record.firstName || "",
            middleName: record.middleName || "",
            lastName: record.lastName || ""
        };
    }

    const parts = (record.name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return { firstName: parts[0] || "", middleName: "", lastName: "" };
    if (parts.length === 2) return { firstName: parts[0], middleName: "", lastName: parts[1] };
    return {
        firstName: parts[0],
        middleName: parts.slice(1, -1).join(" "),
        lastName: parts[parts.length - 1]
    };
}

function getInitials(name = "") {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function setMessage(text, type = "") {
    clearTimeout(messageTimer);
    message.textContent = text;
    message.className = type ? `alert ${type}` : "alert";
    if (type === "success") {
        messageTimer = setTimeout(() => {
            message.textContent = "";
            message.className = "alert";
        }, 3500);
    }
}

function setDrawerMessage(text, type = "") {
    drawerMessage.textContent = text;
    drawerMessage.className = type ? `alert ${type}` : "alert";
}

function setPreview(src) {
    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }

    if (src) {
        photoPreview.src = src;
        photoPreview.hidden = false;
        photoPlaceholder.hidden = true;
    } else {
        photoPreview.removeAttribute("src");
        photoPreview.hidden = true;
        photoPlaceholder.hidden = false;
    }
}

function openDrawer() {
    drawerBackdrop.hidden = false;
    document.getElementById("firstName").focus();
}

function closeDrawer() {
    drawerBackdrop.hidden = true;
    resetForm();
    setDrawerMessage("");
}

function closeMobileSidebar() {
    sidebar.classList.remove("open");
    sidebarScrim.hidden = true;
}

mobileMenuButton.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    sidebarScrim.hidden = !isOpen;
});

sidebarScrim.addEventListener("click", closeMobileSidebar);

async function ensureAuthenticated() {
    const response = await fetch("/api/auth/me");
    if (!response.ok) {
        window.location.href = "/login.html";
        return null;
    }

    const { user } = await response.json();
    if (user.role === "student") {
        window.location.href = "/student-dashboard.html";
        return null;
    }
    currentUser = user;
    profileAvatar.textContent = getInitials(user.name);
    profileName.textContent = user.name;
    profileRole.textContent = user.role;
    profileRole.className = `role-pill ${user.role}`;

    if (user.role === "admin") {
        addTeacherButton.hidden = false;
        actionsHeader.hidden = false;
    } else {
        roleNote.hidden = false;
    }

    return user;
}

function createPersonCell(teacher) {
    const fullName = getFullName(teacher);
    const cell = document.createElement("td");
    const wrapper = document.createElement("div");
    wrapper.className = "person-cell";

    if (teacher.photo) {
        const img = document.createElement("img");
        img.src = teacher.photo;
        img.alt = fullName;
        img.className = "avatar";
        wrapper.appendChild(img);
    } else {
        const monogram = document.createElement("div");
        monogram.className = "avatar-monogram";
        monogram.textContent = getInitials(fullName);
        wrapper.appendChild(monogram);
    }

    const info = document.createElement("div");
    info.className = "person-info";

    const nameEl = document.createElement("span");
    nameEl.className = "person-name";
    nameEl.textContent = fullName;

    const emailEl = document.createElement("span");
    emailEl.className = "person-email";
    emailEl.textContent = teacher.email;

    info.append(nameEl, emailEl);
    wrapper.appendChild(info);
    cell.appendChild(wrapper);
    return cell;
}

async function loadTeachers() {
    try {
        const params = new URLSearchParams();
        if (searchInput.value.trim()) params.set("search", searchInput.value.trim());

        const query = params.toString() ? `?${params.toString()}` : "";
        const response = await fetch(`/api/teachers${query}`);

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Failed to load teachers.");

        const teachers = payload.data || [];
        recordCount.textContent = `Total Teachers: ${payload.count ?? teachers.length}`;
        teacherList.replaceChildren();

        const isAdmin = currentUser && currentUser.role === "admin";
        if (teachers.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = isAdmin ? 3 : 2;
            cell.className = "empty-state";
            cell.textContent = "No teacher records found.";
            row.appendChild(cell);
            teacherList.appendChild(row);
            return;
        }

        teachers.forEach((teacher) => {
            const row = document.createElement("tr");
            row.appendChild(createPersonCell(teacher));

            const deptCell = document.createElement("td");
            const deptPill = document.createElement("span");
            deptPill.className = "pill pill-dept";
            deptPill.textContent = teacher.department;
            deptCell.appendChild(deptPill);
            row.appendChild(deptCell);

            if (isAdmin) {
                const actionsCell = document.createElement("td");
                actionsCell.className = "actions-cell";
                const actionsGroup = document.createElement("div");
                actionsGroup.className = "actions";

                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.className = "btn btn-secondary btn-sm";
                editButton.textContent = "Edit";
                editButton.addEventListener("click", () => startEdit(teacher));

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "btn btn-danger-outline btn-sm";
                deleteButton.textContent = "Delete";
                deleteButton.addEventListener("click", () => deleteTeacher(teacher._id, getFullName(teacher)));

                actionsGroup.append(editButton, deleteButton);
                actionsCell.appendChild(actionsGroup);
                row.appendChild(actionsCell);
            }

            teacherList.appendChild(row);
        });
    } catch (error) {
        setMessage(error.message, "error");
    }
}

function startCreate() {
    resetForm();
    drawerTitle.textContent = "Add Teacher";
    submitButton.textContent = "Add Teacher";
    setDrawerMessage("");
    openDrawer();
}

function startEdit(teacher) {
    const parsed = splitLegacyName(teacher);
    editingId = teacher._id;
    drawerTitle.textContent = "Edit Teacher";
    document.getElementById("firstName").value = parsed.firstName;
    document.getElementById("middleName").value = parsed.middleName;
    document.getElementById("lastName").value = parsed.lastName;
    document.getElementById("email").value = teacher.email;
    document.getElementById("department").value = teacher.department;
    passwordInput.value = "";
    passwordInput.required = true;
    passwordInput.placeholder = "";
    photoInput.value = "";
    removePhotoCheckbox.checked = false;
    removePhotoLabel.hidden = !teacher.photo;
    setPreview(teacher.photo || "");
    submitButton.textContent = "Save Changes";
    setDrawerMessage("");
    openDrawer();
}

function resetForm() {
    editingId = null;
    teacherForm.reset();
    passwordInput.required = true;
    passwordInput.placeholder = "";
    removePhotoCheckbox.checked = false;
    removePhotoLabel.hidden = true;
    setPreview("");
    submitButton.disabled = false;
    submitButton.textContent = "Add Teacher";
}

photoInput.addEventListener("change", () => {
    const file = photoInput.files[0];
    if (file) {
        removePhotoCheckbox.checked = false;
        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);
        previewObjectUrl = objectUrl;
    } else if (!editingId) {
        setPreview("");
    }
});

removePhotoCheckbox.addEventListener("change", () => {
    if (removePhotoCheckbox.checked) {
        photoInput.value = "";
        setPreview("");
    }
});

teacherForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setDrawerMessage("");
    submitButton.disabled = true;

    const formData = new FormData();
    formData.append("firstName", document.getElementById("firstName").value.trim());
    formData.append("middleName", document.getElementById("middleName").value.trim());
    formData.append("lastName", document.getElementById("lastName").value.trim());
    formData.append("email", document.getElementById("email").value.trim());
    formData.append("department", document.getElementById("department").value.trim());

    const passwordValue = passwordInput.value.trim();
    if (passwordValue) {
        formData.append("password", passwordValue);
    }

    if (photoInput.files[0]) {
        formData.append("photo", photoInput.files[0]);
    } else if (editingId && removePhotoCheckbox.checked) {
        formData.append("removePhoto", "true");
    }

    const url = editingId ? `/api/teachers/${editingId}` : "/api/teachers";
    const method = editingId ? "PUT" : "POST";

    try {
        const response = await fetch(url, { method, body: formData });
        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Request failed.");

        const successText = payload.message || (editingId ? "Teacher updated." : "Teacher added.");
        closeDrawer();
        setMessage(successText, "success");
        await loadTeachers();
    } catch (error) {
        setDrawerMessage(error.message, "error");
        submitButton.disabled = false;
    }
});

async function deleteTeacher(id, name) {
    if (!confirm(`Delete teacher "${name}"?`)) return;

    try {
        const response = await fetch(`/api/teachers/${id}`, { method: "DELETE" });
        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Failed to delete teacher.");

        setMessage(payload.message || "Teacher deleted.", "success");
        await loadTeachers();
    } catch (error) {
        setMessage(error.message, "error");
    }
}

addTeacherButton.addEventListener("click", startCreate);
drawerCloseButton.addEventListener("click", closeDrawer);
cancelButton.addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", (event) => {
    if (event.target === drawerBackdrop) closeDrawer();
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawerBackdrop.hidden) closeDrawer();
});

searchInput.addEventListener("input", loadTeachers);
clearFilterButton.addEventListener("click", () => {
    searchInput.value = "";
    loadTeachers();
});

logoutButton.addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login.html";
});

(async function init() {
    const user = await ensureAuthenticated();
    if (user) {
        await loadTeachers();
    }
})();
