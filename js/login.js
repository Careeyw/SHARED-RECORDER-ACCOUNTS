
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "Signing in...";

    const { data, error } = await db.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        message.textContent = error.message;
        message.style.color = "red";
        return;
    }

    window.location.href = "index.html";
});
