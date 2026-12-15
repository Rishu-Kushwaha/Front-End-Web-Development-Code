let currentMode = "encrypt";
let passwordVisible = false;

const EMOJIS = [
    "😀", "😁", "😂", "🤣", "😃", "😄", "😅", "😆", "😉", "😊", "😋", "😎", "😍", "😘", "🥰", "😗",
    "😙", "😚", "🙂", "🤗", "🤩", "🤔", "🤨", "😐", "😑", "😶", "🙄", "😏", "😣", "😥", "😮", "🤐",
    "😯", "😪", "😫", "🥱", "😴", "😌", "😛", "😜", "😝", "🤤", "😒", "😓", "😔", "😕", "🙃", "🤑",
    "😲", "🙁", "😖", "😞", "😟", "😤", "😢", "😭", "😦", "😧", "😨", "😩", "🤯", "😬", "😰", "😱",
    "🥵", "🥶", "😳", "🤪", "😵", "🥴", "😠", "😡", "🤬", "😷", "🤒", "🤕", "🤢", "🤮", "🤧", "😇",
    "🥳", "🥺", "🤠", "🤡", "🤥", "🤫", "🤭", "🧐", "🤓", "😈", "👿", "👹", "👺", "💀", "👻", "👽",
    "👾", "🤖", "💩", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾", "🐶", "🐱", "🐭", "🐹",
    "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐔", "🐧",
    "🐦", "🐤", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐜",
    "🦟", "🦗", "🕷", "🦂", "🐢", "🐍", "🦎", "🦖", "🦕", "🐙", "🦑", "🦐", "🦞", "🦀", "🐡", "🐠",
    "🐟", "🐬", "🐳", "🐋", "🦈", "🐊", "🐅", "🐆", "🦓", "🦍", "🦧", "🐘", "🦛", "🦏", "🐪", "🐫",
    "🦒", "🦘", "🐃", "🐂", "🐄", "🐎", "🐖", "🐏", "🐑", "🦙", "🐐", "🦌", "🐕", "🐩", "🦮", "🐈",
    "🐓", "🦃", "🦚", "🦜", "🦢", "🦩", "🕊", "🐇", "🦝", "🦨", "🦡", "🦦", "🦥", "🐁", "🐀", "🐿",
    "🦔", "🌵", "🎄", "🌲", "🌳", "🌴", "🌱", "🌿", "☘️", "🍀", "🎍", "🎋", "🍃", "🍂", "🍁", "🍄",
    "🐚", "🌾", "💐", "🌷", "🌹", "🥀", "🌺", "🌸", "🌼", "🌻", "🌞", "🌝", "🌛", "🌜", "🌚", "🌕",
    "🌖", "🌗", "🌘", "🌑", "🌒", "🌓", "🌔", "🌙", "🌎", "🌍", "🌏", "💫", "⭐️", "🌟", "✨", "⚡️"
];

const EMOJI_TO_BYTE = new Map(EMOJIS.map((emoji, index) => [emoji, index]));

function switchMode(mode) {
    currentMode = mode;
    passwordVisible = false;
    document.getElementById("error-box").textContent = "";
    document.getElementById("status-box").textContent = "";
    document.getElementById("output-box").classList.remove("visible");
    document.getElementById("message-input").value = "";
    document.getElementById("password-input").value = "";
    document.getElementById("toggle-password").textContent = "👁️";

    const passInput = document.getElementById("password-input");

    if (mode === "encrypt") {
        document.getElementById("tab-encrypt").classList.add("active");
        document.getElementById("tab-decrypt").classList.remove("active");
        document.getElementById("main-title").textContent = "Text → Emojis";
        document.getElementById("step1-label").textContent = "1. Type a message";
        document.getElementById("message-input").placeholder = "Enter your message here...";
        document.getElementById("step2-label").textContent = "2. Set a Password";
        document.getElementById("step3-label").textContent = "3. Encrypt Message";
        document.getElementById("submit-btn").innerHTML = "🔒 Encrypt Message";
        passInput.type = "password";
        passInput.placeholder = "Set a password...";
    } else {
        document.getElementById("tab-decrypt").classList.add("active");
        document.getElementById("tab-encrypt").classList.remove("active");
        document.getElementById("main-title").textContent = "Emojis → Text";
        document.getElementById("step1-label").textContent = "1. Paste emojis";
        document.getElementById("message-input").placeholder = "Paste encrypted emojis here...";
        document.getElementById("step2-label").textContent = "2. Enter Password";
        document.getElementById("step3-label").textContent = "3. Decrypt Emojis";
        document.getElementById("submit-btn").innerHTML = "🔓 Decrypt Emojis";
        passInput.type = "password";
        passInput.placeholder = "Enter decryption password...";
    }
}

function togglePassword() {
    const passInput = document.getElementById("password-input");
    const toggleBtn = document.getElementById("toggle-password");
    passwordVisible = !passwordVisible;

    if (passwordVisible) {
        passInput.type = "text";
        toggleBtn.textContent = "🙈";
    } else {
        passInput.type = "password";
        toggleBtn.textContent = "👁️";
    }
}

function clearForm() {
    document.getElementById("message-input").value = "";
    document.getElementById("password-input").value = "";
    document.getElementById("error-box").textContent = "";
    document.getElementById("status-box").textContent = "";
    document.getElementById("output-box").classList.remove("visible");
    document.getElementById("message-input").focus();
}

async function deriveKey(password, salt) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        enc.encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: 100000,
            hash: "SHA-256",
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    );
}

async function encryptToEmojis(text, password) {
    const enc = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);

    const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        enc.encode(text)
    );

    const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encrypted), salt.length + iv.length);

    return Array.from(combined).map(byte => EMOJIS[byte]).join("");
}

async function decryptFromEmojis(emojiStr, password) {
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    const graphemes = Array.from(segmenter.segment(emojiStr.trim()), s => s.segment);

    const bytes = new Uint8Array(graphemes.length);
    for (let i = 0; i < graphemes.length; i++) {
        if (!EMOJI_TO_BYTE.has(graphemes[i])) {
            throw new Error("Invalid emoji sequence detected.");
        }
        bytes[i] = EMOJI_TO_BYTE.get(graphemes[i]);
    }

    const salt = bytes.slice(0, 16);
    const iv = bytes.slice(16, 28);
    const data = bytes.slice(28);

    const key = await deriveKey(password, salt);
    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv },
        key,
        data
    );

    return new TextDecoder().decode(decrypted);
}

async function processAction() {
    const message = document.getElementById("message-input").value;
    const password = document.getElementById("password-input").value;
    const errorBox = document.getElementById("error-box");
    const statusBox = document.getElementById("status-box");
    const outputBox = document.getElementById("output-box");
    const outputText = document.getElementById("output-text");

    errorBox.textContent = "";
    statusBox.textContent = "";
    outputBox.classList.remove("visible");

    if (!message) {
        errorBox.textContent = currentMode === "encrypt"
            ? "Please enter a message to encrypt."
            : "Please paste emojis to decrypt.";
        return;
    }

    if (!password) {
        errorBox.textContent = "Please enter a password.";
        return;
    }

    try {
        let result = "";
        if (currentMode === "encrypt") {
            result = await encryptToEmojis(message, password);
        } else {
            result = await decryptFromEmojis(message, password);
        }
        outputText.textContent = result;
        outputBox.classList.add("visible");
        statusBox.textContent = currentMode === "encrypt" ? "Message encrypted." : "Message decrypted.";
    } catch (err) {
        errorBox.textContent = currentMode === "decrypt"
            ? "Decryption failed. Wrong password or invalid emoji input."
            : "Encryption failed. Please try again.";
    }
}

function copyResult() {
    const text = document.getElementById("output-text").textContent;
    if (!text) return;
    navigator.clipboard.writeText(text);
    const btn = document.querySelector(".copy-btn");
    const original = btn.textContent;
    btn.textContent = "✅ Copied!";
    setTimeout(() => (btn.textContent = original), 2000);
}

document.getElementById("toggle-password").addEventListener("click", togglePassword);
