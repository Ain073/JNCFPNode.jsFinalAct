const assert = require("assert");
const fs = require("fs");
const path = require("path");

require("dotenv").config();

const mongoose = require("mongoose");
const connectDatabase = require("../config/database");
const app = require("../app");

const PROJECT_DIR = path.join(__dirname, "..");

// Minimal valid 1x1 PNG buffer for upload tests
const TINY_PNG = Buffer.from(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489" +
    "0000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
    "hex"
);

function extractCookie(response) {
    const setCookie = response.headers.get("set-cookie");
    assert(setCookie, "Expected Set-Cookie header");
    return setCookie.split(";")[0];
}

async function runTests() {
    await connectDatabase();
    const server = await new Promise((resolve) => {
        const instance = app.listen(0, () => resolve(instance));
    });

    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const suffix = Date.now();
    const teacherEmail = `test.teacher.${suffix}@school.com`;
    const studentEmail = `test.student.${suffix}@school.com`;

    try {
        // TC-01: Health check
        let res = await fetch(`${baseUrl}/api/health`);
        assert.strictEqual(res.status, 200, "TC-01 failed: /api/health should return 200");
        let body = await res.json();
        assert(body.message.includes("running"));

        // TC-02: Unauthenticated requests blocked with 401
        res = await fetch(`${baseUrl}/api/students`);
        assert.strictEqual(res.status, 401, "TC-02 failed: /api/students must require auth");
        res = await fetch(`${baseUrl}/api/teachers`);
        assert.strictEqual(res.status, 401, "TC-02 failed: /api/teachers must require auth");

        // TC-03: Admin login
        res = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: process.env.ADMIN_EMAIL || "admin@school.com",
                password: process.env.ADMIN_PASSWORD || "admin123"
            })
        });
        assert.strictEqual(res.status, 200, "TC-03 failed: admin login should return 200");
        const adminCookie = extractCookie(res);
        body = await res.json();
        assert.strictEqual(body.user.role, "admin");

        // TC-04: Admin creates Teacher with photo
        const teacherForm = new FormData();
        teacherForm.append("firstName", "Elena");
        teacherForm.append("middleName", "M.");
        teacherForm.append("lastName", "Rostova");
        teacherForm.append("email", teacherEmail);
        teacherForm.append("department", "CCS");
        teacherForm.append("password", "secret123");
        teacherForm.append("photo", new Blob([TINY_PNG], { type: "image/png" }), "teacher.png");

        res = await fetch(`${baseUrl}/api/teachers`, {
            method: "POST",
            headers: { Cookie: adminCookie },
            body: teacherForm
        });
        assert.strictEqual(res.status, 201, "TC-04 failed: admin should create teacher");
        body = await res.json();
        const createdTeacher = body.data;
        assert(createdTeacher && createdTeacher._id, "Expected created teacher in body.data");
        assert.strictEqual(createdTeacher.firstName, "Elena");
        assert.strictEqual(createdTeacher.middleName, "M.");
        assert.strictEqual(createdTeacher.lastName, "Rostova");
        assert.strictEqual(createdTeacher.name, "Elena M. Rostova");
        assert.strictEqual(createdTeacher.password, undefined, "Password must never be exposed");
        const teacherPhotoPath = path.join(PROJECT_DIR, "public", createdTeacher.photo.replace(/^\//, ""));
        assert(fs.existsSync(teacherPhotoPath), "Uploaded teacher photo should exist on disk");

        // TC-05: Teacher login
        res = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: teacherEmail, password: "secret123" })
        });
        assert.strictEqual(res.status, 200, "TC-05 failed: teacher login should succeed");
        const teacherCookie = extractCookie(res);
        body = await res.json();
        assert.strictEqual(body.user.role, "teacher");

        // TC-06: Role enforcement — Teacher can view teachers (200) but cannot create (403)
        res = await fetch(`${baseUrl}/api/teachers`, { headers: { Cookie: teacherCookie } });
        assert.strictEqual(res.status, 200, "TC-06 failed: teacher should view teachers");
        body = await res.json();
        assert(typeof body.count === "number" && Array.isArray(body.data));

        res = await fetch(`${baseUrl}/api/teachers`, {
            method: "POST",
            headers: { Cookie: teacherCookie, "Content-Type": "application/json" },
            body: JSON.stringify({
                firstName: "Blocked",
                lastName: "Teacher",
                email: "blocked@school.com",
                department: "CCS",
                password: "password123"
            })
        });
        assert.strictEqual(res.status, 403, "TC-06 failed: teacher must get 403 on teacher create");

        // TC-07: Create Student with password & photo (yearLevel 5 supported)
        const studentForm = new FormData();
        studentForm.append("firstName", "Juan");
        studentForm.append("middleName", "Santos");
        studentForm.append("lastName", "Dela Cruz");
        studentForm.append("email", studentEmail);
        studentForm.append("program", "BSIT");
        studentForm.append("yearLevel", "5");
        studentForm.append("password", "student123");
        studentForm.append("photo", new Blob([TINY_PNG], { type: "image/png" }), "student.png");

        res = await fetch(`${baseUrl}/api/students`, {
            method: "POST",
            headers: { Cookie: teacherCookie },
            body: studentForm
        });
        assert.strictEqual(res.status, 201, "TC-07 failed: teacher should create student");
        body = await res.json();
        const createdStudent = body.data;
        assert.strictEqual(createdStudent.firstName, "Juan");
        assert.strictEqual(createdStudent.middleName, "Santos");
        assert.strictEqual(createdStudent.lastName, "Dela Cruz");
        assert.strictEqual(createdStudent.yearLevel, 5);
        assert.strictEqual(createdStudent.password, undefined, "Student password must never be exposed");
        const studentPhotoPath = path.join(PROJECT_DIR, "public", createdStudent.photo.replace(/^\//, ""));
        assert(fs.existsSync(studentPhotoPath), "Uploaded student photo should exist on disk");

        // TC-07b: Student login, /api/auth/me profile, and 403 enforcement
        res = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: studentEmail, password: "student123" })
        });
        assert.strictEqual(res.status, 200, "Student login should succeed");
        const studentCookie = extractCookie(res);
        body = await res.json();
        assert.strictEqual(body.user.role, "student");

        res = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: studentCookie } });
        assert.strictEqual(res.status, 200);
        body = await res.json();
        assert.strictEqual(body.user.role, "student");
        assert.strictEqual(body.profile.program, "BSIT");

        res = await fetch(`${baseUrl}/api/students`, { headers: { Cookie: studentCookie } });
        assert.strictEqual(res.status, 403, "Student must get 403 on /api/students");
        res = await fetch(`${baseUrl}/api/teachers`, { headers: { Cookie: studentCookie } });
        assert.strictEqual(res.status, 403, "Student must get 403 on /api/teachers");

        // TC-08: Search, Pagination & Read single Student
        res = await fetch(`${baseUrl}/api/students?search=Dela%20Cruz&yearLevel=5&page=1&limit=1`, {
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 200);
        body = await res.json();
        assert(body.count === 1 && body.data.some((s) => s._id === createdStudent._id));
        assert(body.pagination && body.pagination.page === 1 && body.pagination.limit === 1);
        assert.strictEqual(body.pagination.hasPrev, false);

        // Create a second student briefly to verify multi-page pagination
        const secondStudentEmail = `test.student2.${suffix}@school.com`;
        res = await fetch(`${baseUrl}/api/students`, {
            method: "POST",
            headers: { Cookie: teacherCookie, "Content-Type": "application/json" },
            body: JSON.stringify({
                firstName: "Maria",
                lastName: "Dela Cruz",
                email: secondStudentEmail,
                program: "BSIT",
                yearLevel: 5,
                password: "student123"
            })
        });
        assert.strictEqual(res.status, 201);
        const secondStudent = (await res.json()).data;

        res = await fetch(`${baseUrl}/api/students?search=Dela%20Cruz&yearLevel=5&page=1&limit=1`, {
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 200);
        body = await res.json();
        assert.strictEqual(body.pagination.total >= 2, true);
        assert.strictEqual(body.pagination.hasNext, true);
        assert.strictEqual(body.data.length, 1);

        res = await fetch(`${baseUrl}/api/students?search=Dela%20Cruz&yearLevel=5&page=2&limit=1`, {
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 200);
        body = await res.json();
        assert.strictEqual(body.pagination.page, 2);
        assert.strictEqual(body.pagination.hasPrev, true);
        assert.strictEqual(body.data.length, 1);

        // Clean up second test student
        res = await fetch(`${baseUrl}/api/students/${secondStudent._id}`, {
            method: "DELETE",
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 200);

        res = await fetch(`${baseUrl}/api/students/${createdStudent._id}`, {
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 200);
        body = await res.json();
        assert.strictEqual(body.data.email, studentEmail);

        // TC-09: Invalid ID & Validation Error handling
        res = await fetch(`${baseUrl}/api/students/invalid-id`, {
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 400, "TC-09 failed: invalid ID should return 400");

        res = await fetch(`${baseUrl}/api/students`, {
            method: "POST",
            headers: { Cookie: teacherCookie, "Content-Type": "application/json" },
            body: JSON.stringify({ name: "Missing Fields" })
        });
        assert.strictEqual(res.status, 400, "TC-09 failed: missing required fields should return 400");

        res = await fetch(`${baseUrl}/api/unknown-route`);
        assert.strictEqual(res.status, 404, "TC-09 failed: unknown API route should return 404");

        // TC-10: Update & Delete Student
        res = await fetch(`${baseUrl}/api/students/${createdStudent._id}`, {
            method: "PUT",
            headers: { Cookie: teacherCookie, "Content-Type": "application/json" },
            body: JSON.stringify({
                firstName: "Juan",
                middleName: "",
                lastName: "Dela Cruz",
                email: studentEmail,
                program: "BSCS",
                yearLevel: 3,
                password: "newstudent123"
            })
        });
        assert.strictEqual(res.status, 200, "TC-10 failed: update student should succeed");
        body = await res.json();
        assert.strictEqual(body.data.program, "BSCS");
        assert.strictEqual(body.data.name, "Juan Dela Cruz");

        res = await fetch(`${baseUrl}/api/students/${createdStudent._id}`, {
            method: "DELETE",
            headers: { Cookie: teacherCookie }
        });
        assert.strictEqual(res.status, 200, "TC-10 failed: delete student should succeed");

        // TC-11: Admin updates & deletes Teacher
        res = await fetch(`${baseUrl}/api/teachers/${createdTeacher._id}`, {
            method: "PUT",
            headers: { Cookie: adminCookie, "Content-Type": "application/json" },
            body: JSON.stringify({
                firstName: "Elena",
                middleName: "Maria",
                lastName: "Rostova",
                email: teacherEmail,
                department: "Engineering",
                password: "newsecret123"
            })
        });
        assert.strictEqual(res.status, 200, "TC-11 failed: admin should update teacher");
        body = await res.json();
        assert.strictEqual(body.data.department, "Engineering");

        res = await fetch(`${baseUrl}/api/teachers/${createdTeacher._id}`, {
            method: "DELETE",
            headers: { Cookie: adminCookie }
        });
        assert.strictEqual(res.status, 200, "TC-11 failed: admin should delete teacher");

        // TC-12: Logout & static pages
        res = await fetch(`${baseUrl}/api/auth/logout`, { method: "POST" });
        assert.strictEqual(res.status, 200);

        for (const page of ["/login.html", "/index.html", "/teachers.html", "/student-dashboard.html"]) {
            res = await fetch(`${baseUrl}${page}`);
            assert.strictEqual(res.status, 200, `Expected 200 for ${page}`);
        }

        // Wait briefly for async fs.unlink photo cleanup
        await new Promise((r) => setTimeout(r, 150));
        assert(!fs.existsSync(studentPhotoPath), "Deleted student photo must be removed");
        assert(!fs.existsSync(teacherPhotoPath), "Deleted teacher photo must be removed");

        console.log("ALL 14 TEST CASES PASSED!");
    } finally {
        server.close();
        await mongoose.disconnect();
    }
}

runTests().catch((error) => {
    console.error("TEST SUITE FAILED:", error);
    process.exit(1);
});
