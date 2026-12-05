const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const passwordInput = document.getElementById("password");
const togglePasswordButton = document.getElementById("togglePassword");
const message = document.getElementById("message");

function setMessage(text, type = "") {
    message.textContent = text;
    message.className = type ? `alert ${type}` : "alert";
}

function getDestinationForRole(role) {
    return role === "student" ? "/student-dashboard.html" : "/index.html";
}

togglePasswordButton.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    togglePasswordButton.textContent = isHidden ? "Hide" : "Show";
    togglePasswordButton.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

async function checkExistingSession() {
    try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
            const { user } = await response.json();
            window.location.href = getDestinationForRole(user.role);
        }
    } catch (error) {
        // Ignore network errors on initial check
    }
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("");
    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    const payload = {
        email: document.getElementById("email").value.trim(),
        password: passwordInput.value
    };

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Invalid email or password.");
        }

        window.location.href = getDestinationForRole(data.user.role);
    } catch (error) {
        setMessage(error.message, "error");
        loginButton.disabled = false;
        loginButton.textContent = "Log In";
    }
});

checkExistingSession();
