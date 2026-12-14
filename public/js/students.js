const studentForm = document.getElementById("studentForm");
const studentList = document.getElementById("studentList");
const recordCount = document.getElementById("recordCount");
const message = document.getElementById("message");
const drawerMessage = document.getElementById("drawerMessage");
const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileRole = document.getElementById("profileRole");
const logoutButton = document.getElementById("logoutButton");
const addStudentButton = document.getElementById("addStudentButton");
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
const yearFilter = document.getElementById("yearFilter");
const clearFilterButton = document.getElementById("clearFilterButton");
const paginationInfo = document.getElementById("paginationInfo");
const paginationControls = document.getElementById("paginationControls");
const viewBackdrop = document.getElementById("viewBackdrop");
const viewCloseButton = document.getElementById("viewCloseButton");
const viewOkButton = document.getElementById("viewOkButton");
const viewPhoto = document.getElementById("viewPhoto");
const viewMonogram = document.getElementById("viewMonogram");
const viewFullName = document.getElementById("viewFullName");
const viewEmailHeader = document.getElementById("viewEmailHeader");
const viewId = document.getElementById("viewId");
const viewProgram = document.getElementById("viewProgram");
const viewYear = document.getElementById("viewYear");
const viewCreated = document.getElementById("viewCreated");
const viewUpdated = document.getElementById("viewUpdated");
const deleteBackdrop = document.getElementById("deleteBackdrop");
const deleteCloseButton = document.getElementById("deleteCloseButton");
const deleteCancelButton = document.getElementById("deleteCancelButton");
const deleteConfirmButton = document.getElementById("deleteConfirmButton");
const deletePrompt = document.getElementById("deletePrompt");
const sidebar = document.getElementById("sidebar");
const sidebarScrim = document.getElementById("sidebarScrim");
const mobileMenuButton = document.getElementById("mobileMenuButton");

let editingId = null;
let pendingDeleteId = null;
let previewObjectUrl = null;
let messageTimer = null;
let currentPage = 1;
const PAGE_LIMIT = 5;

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

function formatYearLabel(year) {
    const map = { 1: "1st Year", 2: "2nd Year", 3: "3rd Year", 4: "4th Year", 5: "5th Year" };
    return map[Number(year)] || `Year ${year}`;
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
    profileAvatar.textContent = getInitials(user.name);
    profileName.textContent = user.name;
    profileRole.textContent = user.role;
    profileRole.className = `role-pill ${user.role}`;
    return user;
}

function createPersonCell(student) {
    const fullName = getFullName(student);
    const cell = document.createElement("td");
    const wrapper = document.createElement("div");
    wrapper.className = "person-cell";

    if (student.photo) {
        const img = document.createElement("img");
        img.src = student.photo;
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
    emailEl.textContent = student.email;

    info.append(nameEl, emailEl);
    wrapper.appendChild(info);
    cell.appendChild(wrapper);
    return cell;
}

function buildPageList(page, totalPages) {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = [1];
    if (page > 3) pages.push("...");

    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let p = start; p <= end; p++) pages.push(p);

    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
}

function renderPagination(pagination) {
    const { total, page, limit, totalPages, hasPrev, hasNext } = pagination;
    currentPage = page;

    if (total === 0) {
        paginationInfo.textContent = "Showing 0 of 0";
    } else {
        const start = (page - 1) * limit + 1;
        const end = Math.min(page * limit, total);
        paginationInfo.textContent = `Showing ${start}\u2013${end} of ${total}`;
    }

    paginationControls.replaceChildren();

    const prevButton = document.createElement("button");
    prevButton.type = "button";
    prevButton.className = "page-btn";
    prevButton.textContent = "Prev";
    prevButton.disabled = !hasPrev;
    prevButton.addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage -= 1;
            loadStudents();
        }
    });
    paginationControls.appendChild(prevButton);

    buildPageList(page, totalPages).forEach((item) => {
        if (item === "...") {
            const span = document.createElement("span");
            span.className = "page-ellipsis";
            span.textContent = "\u2026";
            paginationControls.appendChild(span);
            return;
        }

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = item === page ? "page-btn active" : "page-btn";
        btn.textContent = String(item);
        btn.disabled = item === page;
        btn.addEventListener("click", () => {
            currentPage = item;
            loadStudents();
        });
        paginationControls.appendChild(btn);
    });

    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className = "page-btn";
    nextButton.textContent = "Next";
    nextButton.disabled = !hasNext;
    nextButton.addEventListener("click", () => {
        if (currentPage < totalPages) {
            currentPage += 1;
            loadStudents();
        }
    });
    paginationControls.appendChild(nextButton);
}

async function loadStudents() {
    try {
        const params = new URLSearchParams();
        params.set("page", String(currentPage));
        params.set("limit", String(PAGE_LIMIT));
        if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
        if (yearFilter.value) params.set("yearLevel", yearFilter.value);

        const response = await fetch(`/api/students?${params.toString()}`);

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Failed to load students.");

        const students = payload.data || [];
        const pagination = payload.pagination || {
            total: students.length,
            page: 1,
            limit: PAGE_LIMIT,
            totalPages: 1,
            hasPrev: false,
            hasNext: false
        };

        recordCount.textContent = `Total Students: ${pagination.total}`;
        renderPagination(pagination);
        studentList.replaceChildren();

        if (students.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 4;
            cell.className = "empty-state";
            cell.textContent = "No student records found.";
            row.appendChild(cell);
            studentList.appendChild(row);
            return;
        }

        students.forEach((student) => {
            const row = document.createElement("tr");
            row.appendChild(createPersonCell(student));

            const programCell = document.createElement("td");
            programCell.textContent = student.program || student.course || "-";
            row.appendChild(programCell);

            const yearCell = document.createElement("td");
            const yearPill = document.createElement("span");
            yearPill.className = "pill";
            yearPill.textContent = formatYearLabel(student.yearLevel);
            yearCell.appendChild(yearPill);
            row.appendChild(yearCell);

            const actionsCell = document.createElement("td");
            actionsCell.className = "actions-cell";
            const actionsGroup = document.createElement("div");
            actionsGroup.className = "actions";

            const viewButton = document.createElement("button");
            viewButton.type = "button";
            viewButton.className = "btn btn-secondary btn-sm";
            viewButton.textContent = "View";
            viewButton.addEventListener("click", () => viewStudentById(student._id));

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "btn btn-secondary btn-sm";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => startEdit(student));

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "btn btn-danger-outline btn-sm";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => openDeleteConfirm(student._id, getFullName(student)));

            actionsGroup.append(viewButton, editButton, deleteButton);
            actionsCell.appendChild(actionsGroup);
            row.appendChild(actionsCell);

            studentList.appendChild(row);
        });
    } catch (error) {
        setMessage(error.message, "error");
    }
}

function startCreate() {
    resetForm();
    drawerTitle.textContent = "Add Student";
    submitButton.textContent = "Add Student";
    setDrawerMessage("");
    openDrawer();
}

function startEdit(student) {
    const parsed = splitLegacyName(student);
    editingId = student._id;
    drawerTitle.textContent = "Edit Student";
    document.getElementById("firstName").value = parsed.firstName;
    document.getElementById("middleName").value = parsed.middleName;
    document.getElementById("lastName").value = parsed.lastName;
    document.getElementById("email").value = student.email;
    document.getElementById("program").value = student.program || student.course || "";
    document.getElementById("yearLevel").value = String(student.yearLevel);
    passwordInput.value = "";
    passwordInput.required = false;
    passwordInput.placeholder = "Leave blank to keep";
    photoInput.value = "";
    removePhotoCheckbox.checked = false;
    removePhotoLabel.hidden = !student.photo;
    setPreview(student.photo || "");
    submitButton.textContent = "Save Changes";
    setDrawerMessage("");
    openDrawer();
}

function resetForm() {
    editingId = null;
    studentForm.reset();
    passwordInput.required = true;
    passwordInput.placeholder = "";
    removePhotoCheckbox.checked = false;
    removePhotoLabel.hidden = true;
    setPreview("");
    submitButton.disabled = false;
    submitButton.textContent = "Add Student";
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

studentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setDrawerMessage("");
    submitButton.disabled = true;

    const formData = new FormData();
    formData.append("firstName", document.getElementById("firstName").value.trim());
    formData.append("middleName", document.getElementById("middleName").value.trim());
    formData.append("lastName", document.getElementById("lastName").value.trim());
    formData.append("email", document.getElementById("email").value.trim());
    formData.append("program", document.getElementById("program").value.trim());
    formData.append("yearLevel", document.getElementById("yearLevel").value);

    const passwordValue = passwordInput.value.trim();
    if (passwordValue) {
        formData.append("password", passwordValue);
    }

    if (photoInput.files[0]) {
        formData.append("photo", photoInput.files[0]);
    } else if (editingId && removePhotoCheckbox.checked) {
        formData.append("removePhoto", "true");
    }

    const url = editingId ? `/api/students/${editingId}` : "/api/students";
    const method = editingId ? "PUT" : "POST";

    try {
        const response = await fetch(url, { method, body: formData });
        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Request failed.");

        const successText = payload.message || (editingId ? "Student updated." : "Student added.");
        closeDrawer();
        setMessage(successText, "success");
        await loadStudents();
    } catch (error) {
        setDrawerMessage(error.message, "error");
        submitButton.disabled = false;
    }
});

function formatDateTime(value) {
    if (!value) return "-";
    return new Date(value).toLocaleString();
}

async function viewStudentById(id) {
    try {
        const response = await fetch(`/api/students/${id}`);
        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Failed to load student details.");

        const student = payload.data;
        const fullName = getFullName(student);
        viewFullName.textContent = fullName;
        viewEmailHeader.textContent = student.email;
        viewId.textContent = student._id;
        viewProgram.textContent = student.program || student.course || "-";
        viewYear.textContent = formatYearLabel(student.yearLevel);
        viewCreated.textContent = formatDateTime(student.createdAt);
        viewUpdated.textContent = formatDateTime(student.updatedAt);

        if (student.photo) {
            viewPhoto.src = student.photo;
            viewPhoto.alt = fullName;
            viewPhoto.hidden = false;
            viewMonogram.hidden = true;
        } else {
            viewPhoto.hidden = true;
            viewMonogram.textContent = getInitials(fullName);
            viewMonogram.hidden = false;
        }

        viewBackdrop.hidden = false;
    } catch (error) {
        setMessage(error.message, "error");
    }
}

function closeViewModal() {
    viewBackdrop.hidden = true;
}

function openDeleteConfirm(id, name) {
    pendingDeleteId = id;
    deletePrompt.textContent = `Delete ${name}?`;
    deleteConfirmButton.disabled = false;
    deleteBackdrop.hidden = false;
}

function closeDeleteConfirm() {
    pendingDeleteId = null;
    deleteBackdrop.hidden = true;
}

async function confirmDeleteStudent() {
    if (!pendingDeleteId) return;
    deleteConfirmButton.disabled = true;

    try {
        const response = await fetch(`/api/students/${pendingDeleteId}`, { method: "DELETE" });
        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Failed to delete student.");

        closeDeleteConfirm();
        setMessage(payload.message || "Student deleted.", "success");
        await loadStudents();
    } catch (error) {
        closeDeleteConfirm();
        setMessage(error.message, "error");
    }
}

addStudentButton.addEventListener("click", startCreate);
drawerCloseButton.addEventListener("click", closeDrawer);
cancelButton.addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", (event) => {
    if (event.target === drawerBackdrop) closeDrawer();
});
viewCloseButton.addEventListener("click", closeViewModal);
viewOkButton.addEventListener("click", closeViewModal);
viewBackdrop.addEventListener("click", (event) => {
    if (event.target === viewBackdrop) closeViewModal();
});
deleteCloseButton.addEventListener("click", closeDeleteConfirm);
deleteCancelButton.addEventListener("click", closeDeleteConfirm);
deleteConfirmButton.addEventListener("click", confirmDeleteStudent);
deleteBackdrop.addEventListener("click", (event) => {
    if (event.target === deleteBackdrop) closeDeleteConfirm();
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        if (!drawerBackdrop.hidden) closeDrawer();
        if (!viewBackdrop.hidden) closeViewModal();
        if (!deleteBackdrop.hidden) closeDeleteConfirm();
    }
});

searchInput.addEventListener("input", () => {
    currentPage = 1;
    loadStudents();
});
yearFilter.addEventListener("change", () => {
    currentPage = 1;
    loadStudents();
});
clearFilterButton.addEventListener("click", () => {
    searchInput.value = "";
    yearFilter.value = "";
    currentPage = 1;
    loadStudents();
});

logoutButton.addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login.html";
});

(async function init() {
    const user = await ensureAuthenticated();
    if (user) {
        await loadStudents();
    }
})();
