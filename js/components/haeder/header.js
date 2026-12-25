// Load Header Component
fetch("../../../html/components/Header.html")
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

        if (!adhanSelect) return;

        const adhanSources = {
            makkah: "../../../assets/audio/349248.mp3",
            madinah: "../../../assets/audio/54944191e2e2.mp3",
            aqsa: "../../../assets/audio/456572.mp3",
        };

        const audioSrc = adhanSources[adhanSelect.value];

        if (!audioSrc) return;

        const previewAudio = new Audio(audioSrc);

        try {
            await previewAudio.play();
        } catch (error) {
            console.error("Preview playback failed:", error);
        }
    }
});
