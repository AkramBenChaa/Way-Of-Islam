// Header Component

const root = document.documentElement;

// Load saved theme
const savedTheme = localStorage.getItem("woi-theme");

const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

root.dataset.theme = savedTheme || systemTheme;

// Initialize Theme Toggle
function initTheme() {
    const toggle = document.getElementById("theme-toggle");

    if (!toggle) {
        console.error("Theme toggle button not found.");
        return;
    }

    toggle.addEventListener("click", () => {
        const newTheme = root.dataset.theme === "dark" ? "light" : "dark";

        root.dataset.theme = newTheme;

        localStorage.setItem("woi-theme", newTheme);
    });
}

// Load Header Component
fetch("html/components/Header.html")
.then((response) => {
    if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
    }

    return response.text();
})
.then((data) => {
    document.querySelector("header").innerHTML = data;

    // Initialize after loading header
    initTheme();
})
.catch((error) => {
    console.error("Failed to load header:", error);
});
