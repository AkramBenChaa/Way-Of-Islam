// This File For Header Component s

fetch("html/components/footer.html")
.then((response) => {
    if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
    }

    return response.text();
})
.then((data) => {
    document.querySelector("footer").innerHTML = data;
})
.catch((error) => {
    console.error("Failed to load header:", error);
});
