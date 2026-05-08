const promptInput = document.getElementById('promptInput');
const generateBtn = document.getElementById('generateBtn');
const imageContainer = document.getElementById('imageContainer');
const resultImage = document.getElementById('resultImage');
const loader = document.getElementById('loader');
const placeholder = document.getElementById('placeholder');
const statusMessage = document.getElementById('statusMessage');
const downloadBtn = document.getElementById('downloadBtn'); 

// Set initial icon
generateBtn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M15 2L12.9 6.2 8.5 7.4l3.9 4.7-.4 5.9 5-3.3 5 3.3-.4-5.9 3.9-4.7-4.4-1.2L15 2z"></path></svg>`;

generateBtn.addEventListener('click', handleGeneration);
downloadBtn.addEventListener('click', downloadImage);

promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleGeneration();
        promptInput.blur();
    }
});

promptInput.addEventListener('input', () => {
    const iconPath = promptInput.value.length > 0 
       ? "M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"
       : "M7.5 5.6L10 7 8.6 4.5 10 2 7.5 3.4 5 2 6.4 4.5 5 7zM19.5 15.4L22 14l-2.5-1.4L22 10l-2.5 1.4L17 10l1.4 2.6L16 14l2.5 1.4L16 18l2.5-1.4L21 18l-1.5-2.6zM15 2L12.9 6.2 8.5 7.4l3.9 4.7-.4 5.9 5-3.3 5 3.3-.4-5.9 3.9-4.7-4.4-1.2L15 2z";
    
    generateBtn.innerHTML = `<svg viewBox="0 0 24 24"><path d="${iconPath}"></path></svg>`;
});

window.addTag = function(text) {
    const currentVal = promptInput.value;
    promptInput.value = currentVal + (currentVal.length > 0 ? " " : "") + text;
    showStatus(`Tag ditambahkan: ${text}`, "neutral");
}

async function handleGeneration() {
    const prompt = promptInput.value.trim();

    if (!prompt) {
        showStatus("Masukkan prompt terlebih dahulu", "error");
        return;
    }

    setLoadingState(true);
    showStatus("Sedang bermimpi...", "neutral");
    
    resultImage.classList.remove('loaded');
    downloadBtn.classList.remove('visible');

    try {
        // Panggil backend lokal kita
        const response = await fetch(`/api/generate-image?prompt=${encodeURIComponent(prompt)}`);

        if (!response.ok) {
            throw new Error(`Server status: ${response.status}`);
        }

        const blob = await response.blob();
        const imageUrl = URL.createObjectURL(blob);
        displayImage(imageUrl);

        showStatus("Selesai", "neutral");

    } catch (error) {
        console.error("Exec Error:", error);
        showStatus("Kesalahan Koneksi", "error");
        setLoadingState(false);
    }
}

function displayImage(src) {
    resultImage.src = "";
    
    const img = new Image();
    img.onload = () => {
        resultImage.src = src;
        resultImage.classList.add('loaded');
        setLoadingState(false);
        downloadBtn.classList.add('visible');
    };
    img.onerror = () => {
        showStatus("Gagal memuat gambar", "error");
        setLoadingState(false);
    };
    img.src = src;
}

async function downloadImage() {
    const imgSrc = resultImage.src;
    if (!imgSrc) return;

    showStatus("Menyimpan...", "neutral");

    try {
        const response = await fetch(imgSrc);
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `GeminiGen_${Date.now()}.png`;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        window.URL.revokeObjectURL(blobUrl);
        showStatus("Tersimpan di Galeri", "neutral");
        
    } catch (e) {
        console.error("Download fail:", e);
        showStatus("Gagal mengunduh", "error");
    }
}

function setLoadingState(isLoading) {
    if (isLoading) {
        generateBtn.disabled = true;
        generateBtn.style.opacity = "0.7";
        loader.style.display = "block";
        placeholder.style.display = "none";
        resultImage.style.display = "none";
    } else {
        generateBtn.disabled = false;
        generateBtn.style.opacity = "1";
        loader.style.display = "none";
        if(!resultImage.src || resultImage.src === "") {
            placeholder.style.display = "flex"; 
        }
        resultImage.style.display = "block";
    }
}

function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.classList.add('visible');
    
    setTimeout(() => {
        statusMessage.classList.remove('visible');
    }, 3000);

    if (type === "error") {
        statusMessage.style.color = "#FF4B4B";
        statusMessage.style.borderColor = "rgba(255, 75, 75, 0.3)";
    } else {
        statusMessage.style.color = "#fff";
        statusMessage.style.borderColor = "rgba(255, 255, 255, 0.1)";
    }
}
