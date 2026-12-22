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
})
.catch((error) => {
    console.error("Failed to load header:", error);
});

// Settings Menu
document.addEventListener("click", async (event) => {
    const settingsButton = event.target.closest("#settings-button");
    const settingsWrapper = event.target.closest(".settings-wrapper");
    const settingsMenu = document.getElementById("settings-menu");

    if (!settingsMenu) return;

    // Toggle Settings Menu
    if (settingsButton) {
        const isOpen = !settingsMenu.hidden;

        settingsMenu.hidden = isOpen;
        settingsButton.setAttribute("aria-expanded", String(!isOpen));

        return;
    }

    // Close Menu
    if (!settingsWrapper) {
        settingsMenu.hidden = true;

        document.getElementById("settings-button")?.setAttribute("aria-expanded", "false");
    }

    // Preview Adhan
    const previewButton = event.target.closest("#preview-adhan");

    if (previewButton) {
        const adhanSelect = document.getElementById("adhan-select");

        const adhanSources = {
            makkah: "/assets/audio/adhan-makkah.mp3",
            madinah: "/assets/audio/adhan-madinah.mp3",
            aqsa: "/assets/audio/adhan-aqsa.mp3",
        };

        const selectedAdhan = adhanSelect.value;
        const audioSrc = adhanSources[selectedAdhan];

        if (!audioSrc) return;

        const previewAudio = new Audio(audioSrc);

        try {
            await previewAudio.play();
        } catch (error) {
            console.error("Preview playback failed:", error);
        }
    }
});
