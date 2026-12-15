const textInput = document.getElementById("textInput");
const voiceSelect = document.getElementById("voiceSelect");
const voiceHint = document.getElementById("voiceHint");
const rateRange = document.getElementById("rateRange");
const pitchRange = document.getElementById("pitchRange");
const volumeRange = document.getElementById("volumeRange");
const rateValue = document.getElementById("rateValue");
const pitchValue = document.getElementById("pitchValue");
const volumeValue = document.getElementById("volumeValue");
const speakBtn = document.getElementById("speakBtn");
const pauseBtn = document.getElementById("pauseBtn");
const stopBtn = document.getElementById("stopBtn");
const clearBtn = document.getElementById("clearBtn");
const statusEl = document.getElementById("status");
const charCount = document.getElementById("charCount");
const wordCount = document.getElementById("wordCount");
const readTime = document.getElementById("readTime");
const speakingPreview = document.getElementById("speakingPreview");

let voices = [];
let runId = 0;
let isPaused = false;
let finishTimer = null;

if (!("speechSynthesis" in window)) {
    statusEl.textContent = "Sorry, your browser does not support Text to Speech. Please try Chrome or Edge.";
    speakBtn.disabled = true;
    voiceSelect.innerHTML = '<option value="">No voices available</option>';
}

function setStatus(message, speaking = false) {
    statusEl.textContent = message;
    statusEl.classList.toggle("speaking", speaking);
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function updateCounts() {
    const text = textInput.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    charCount.textContent = text.length;
    wordCount.textContent = words;

    const rate = parseFloat(rateRange.value) || 1;
    const seconds = Math.round((words / (150 * rate)) * 60);
    readTime.textContent =
        words === 0
            ? "~0 sec to read"
            : seconds < 60
                ? `~${seconds} sec to read`
                : `~${Math.floor(seconds / 60)} min ${seconds % 60} sec to read`;
}

function updateSliderLabels() {
    rateValue.textContent = `${parseFloat(rateRange.value).toFixed(1)}x`;
    pitchValue.textContent = parseFloat(pitchRange.value).toFixed(1);
    volumeValue.textContent = `${Math.round(volumeRange.value * 100)}%`;
    updateCounts();
}

function populateVoices() {
    const allVoices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    if (!allVoices.length) return;

    const savedVoice = localStorage.getItem("ttsVoiceURI");
    voices = [...allVoices].sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));

    voiceSelect.innerHTML = voices
        .map((voice) => {
            const label = `${voice.name} (${voice.lang})${voice.default ? " — Default" : ""}`;
            return `<option value="${escapeHtml(voice.voiceURI)}">${escapeHtml(label)}</option>`;
        })
        .join("");

    const preferred =
        voices.find((v) => v.voiceURI === savedVoice) ||
        voices.find((v) => v.default) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en"));

    if (preferred) voiceSelect.value = preferred.voiceURI;
    voiceHint.textContent = `${voices.length} voice(s) available on this device.`;
}

function splitIntoChunks(text) {
    const sentences = text.match(/[^.!?\n]+[.!?]+["')\]]*\s*|\S[^.!?\n]*$/g) || [text];
    const chunks = [];

    sentences.forEach((sentence) => {
        let remaining = sentence.trim();
        if (!remaining) return;

        while (remaining.length > 180) {
            let cut = remaining.lastIndexOf(", ", 180);
            if (cut < 80) cut = remaining.lastIndexOf(" ", 180);
            if (cut < 80) cut = 180;
            chunks.push(remaining.slice(0, cut).trim());
            remaining = remaining.slice(cut).trim();
        }
        if (remaining) chunks.push(remaining);
    });

    return chunks;
}

function setIdle(message) {
    isPaused = false;
    clearTimeout(finishTimer);
    pauseBtn.disabled = true;
    pauseBtn.textContent = "⏸ Pause";
    stopBtn.disabled = true;
    speakBtn.disabled = !("speechSynthesis" in window);
    speakBtn.textContent = "▶ Listen";
    speakingPreview.hidden = true;
    speakingPreview.innerHTML = "";
    setStatus(message);
}

function updatePreview(fullText, spokenEnd) {
    speakingPreview.hidden = false;
    const before = escapeHtml(fullText.slice(0, spokenEnd));
    const current = escapeHtml(fullText.slice(spokenEnd, spokenEnd + 1));
    const after = escapeHtml(fullText.slice(spokenEnd + 1));
    speakingPreview.innerHTML = `${before}<span class="spoken">${current}</span>${after}`;
}

function speak() {
    if (!("speechSynthesis" in window)) return;

    const text = textInput.value.trim();
    if (!text) {
        setStatus("Please type some text first.");
        textInput.focus();
        return;
    }

    speechSynthesis.cancel();
    const currentRun = ++runId;
    const chunks = splitIntoChunks(text);
    const selectedVoice = voices.find((v) => v.voiceURI === voiceSelect.value);
    let searchFrom = 0;

    chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        if (selectedVoice) {
            utterance.voice = selectedVoice;
            utterance.lang = selectedVoice.lang;
        }
        utterance.rate = parseFloat(rateRange.value);
        utterance.pitch = parseFloat(pitchRange.value);
        utterance.volume = parseFloat(volumeRange.value);

        const chunkStart = text.indexOf(chunk, searchFrom);
        const startOffset = chunkStart === -1 ? 0 : chunkStart;
        searchFrom = startOffset + chunk.length;

        utterance.onstart = () => {
            if (currentRun !== runId) return;
            setStatus(`Speaking... (${index + 1} / ${chunks.length} part${chunks.length > 1 ? "s" : ""})`, true);
        };

        utterance.onboundary = (event) => {
            if (currentRun !== runId || event.charIndex === undefined) return;
            updatePreview(text, startOffset + event.charIndex);
        };

        utterance.onend = () => {
            if (currentRun === runId && index === chunks.length - 1) {
                // Small delay: Chrome fires the last "end" slightly before it is fully idle.
                finishTimer = setTimeout(() => {
                    if (currentRun === runId) setIdle("Finished. Press Listen to play it again.");
                }, 250);
            }
        };

        utterance.onerror = (event) => {
            if (currentRun !== runId) return;
            if (event.error === "interrupted" || event.error === "canceled") return;
            setIdle(`Sorry, an error occurred: ${event.error}`);
        };

        speechSynthesis.speak(utterance);
    });

    isPaused = false;
    pauseBtn.disabled = false;
    pauseBtn.textContent = "⏸ Pause";
    stopBtn.disabled = false;
    speakBtn.textContent = "🔊 Speaking...";
    setStatus("Starting...", true);
}

function togglePause() {
    if (!("speechSynthesis" in window) || !speechSynthesis.speaking) return;

    if (isPaused) {
        speechSynthesis.resume();
        isPaused = false;
        pauseBtn.textContent = "⏸ Pause";
        setStatus("Speaking...", true);
    } else {
        speechSynthesis.pause();
        isPaused = true;
        pauseBtn.textContent = "▶ Resume";
        setStatus("Paused.");
    }
}

function stopSpeaking() {
    runId++;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    setIdle("Stopped. Ready.");
}

speakBtn.addEventListener("click", speak);
pauseBtn.addEventListener("click", togglePause);
stopBtn.addEventListener("click", stopSpeaking);

clearBtn.addEventListener("click", () => {
    textInput.value = "";
    updateCounts();
    textInput.focus();
    if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending)) stopSpeaking();
});

[rateRange, pitchRange, volumeRange].forEach((range) =>
    range.addEventListener("input", updateSliderLabels)
);

voiceSelect.addEventListener("change", () => {
    localStorage.setItem("ttsVoiceURI", voiceSelect.value);
    const voice = voices.find((v) => v.voiceURI === voiceSelect.value);
    if (voice) setStatus(`Voice changed to ${voice.name} (${voice.lang}).`);
});

document.querySelectorAll(".sample-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        textInput.value = btn.dataset.sample;
        updateCounts();
        textInput.focus();
    });
});

document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        rateRange.value = btn.dataset.rate;
        pitchRange.value = btn.dataset.pitch;
        volumeRange.value = btn.dataset.volume;
        updateSliderLabels();
        setStatus(`Preset applied: ${btn.textContent.trim()}. Press Listen to hear it.`);
    });
});

document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        speak();
    }
    if (event.key === "Escape" && "speechSynthesis" in window && speechSynthesis.speaking) stopSpeaking();
});

window.addEventListener("beforeunload", () => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
});

if ("speechSynthesis" in window) {
    populateVoices();
    speechSynthesis.onvoiceschanged = populateVoices;
    // Some browsers need a short delay before voices are ready.
    setTimeout(populateVoices, 300);
}

updateSliderLabels();
updateCounts();