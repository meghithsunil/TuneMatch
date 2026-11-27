
const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("registerMessage");

    message.textContent = "Creating your account...";
    message.style.color = "#c084fc";

    try {
        const data = await apiRequest("/auth/register", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        message.textContent = "Account created successfully!";
        message.style.color = "#4ade80";

        registerForm.reset();

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1200);

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "#f87171";
    }
});
