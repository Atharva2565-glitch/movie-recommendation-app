const form = document.getElementById("loginForm");

if (form) {
form.addEventListener("submit", async (e) => {

    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const message = document.getElementById("message");
    const button = form.querySelector("button[type='submit']");

    try {
        button.disabled = true;
        button.textContent = "Signing in…";

        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok && data.success) {
            message.className = "form-message success";
            message.textContent = "Welcome back — opening MovieFlix…";
            window.setTimeout(() => { window.location.assign("/"); }, 450);
            return;
        }

        message.className = "form-message error";
        message.textContent = data.message || "We couldn't sign you in. Please try again.";
    } catch (error) {
        message.className = "form-message error";
        message.textContent = "The server is unavailable. Please try again shortly.";
    } finally {
        button.disabled = false;
        button.textContent = "Sign in";
    }

});
}
