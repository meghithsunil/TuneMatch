
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");

    message.textContent = "Signing in...";
    message.style.color = "#c084fc";

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        // Save JWT token
        localStorage.setItem("access_token", data.access_token);

        message.textContent = "Login successful!";
        message.style.color = "#4ade80";

        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = "index.html";
        }, 700);

    } catch (error) {

        message.textContent = error.message;
        message.style.color = "#f87171";

    }
});
