
const uploadForm = document.getElementById("uploadForm");
const fileInput = document.getElementById("fileInput");
const fileInfo = document.getElementById("fileInfo");
const uploadButton = document.getElementById("uploadButton");
const statusMessage = document.getElementById("statusMessage");

const resultSection = document.getElementById("resultSection");
const downloadLink = document.getElementById("downloadLink");
const copyButton = document.getElementById("copyButton");
const expiryInfo = document.getElementById("expiryInfo");

// Display selected file information
fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];

    resultSection.classList.add("hidden");
    statusMessage.textContent = "";
    statusMessage.className = "status-message";

    if (!file) {
        fileInfo.textContent = "No file selected";
        return;
    }

    const fileSize = (file.size / (1024 * 1024)).toFixed(2);

    if (file.size > 10 * 1024 * 1024) {
        fileInfo.textContent = "File exceeds the 10 MB limit.";
        statusMessage.textContent = "Please select a smaller file.";
        return;
    }

    fileInfo.textContent = `Selected: ${file.name} (${fileSize} MB)`;
});

// Upload file and generate secure download link
uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const file = fileInput.files[0];

    if (!file) {
        statusMessage.textContent = "Please select a file first.";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        statusMessage.textContent = "File must be smaller than 10 MB.";
        return;
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append(
        "expiresIn",
        document.getElementById("expiresIn").value
    );
    formData.append(
        "maxDownloads",
        document.getElementById("maxDownloads").value
    );

    uploadButton.disabled = true;
    uploadButton.textContent = "Uploading...";
    statusMessage.textContent = "";
    resultSection.classList.add("hidden");

    try {
        const response = await fetch("/api/files/upload", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Upload failed.");
        }

        downloadLink.value = data.downloadLink;

        expiryInfo.textContent =
            `File: ${file.name} | ` +
            `Expires: ${new Date(data.expiresAt).toLocaleString()} | ` +
            `Maximum downloads: ${data.maxDownloads} | ` +
            `Downloads used: 0`;

        resultSection.classList.remove("hidden");

        statusMessage.textContent = data.message;
        statusMessage.className = "status-message success";

        uploadForm.reset();
        fileInfo.textContent = "No file selected";

        resultSection.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = "status-message";

    } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = "Generate Secure Link";
    }
});

// Copy generated download link
copyButton.addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(downloadLink.value);

        copyButton.textContent = "Copied!";

        setTimeout(() => {
            copyButton.textContent = "Copy";
        }, 2000);

    } catch (error) {
        downloadLink.select();

        const copied = document.execCommand("copy");

        copyButton.textContent = copied ? "Copied!" : "Select & Copy";

        setTimeout(() => {
            copyButton.textContent = "Copy";
        }, 2000);
    }
});
