
const arena = document.getElementById("arena");
const wordsLayer = document.getElementById("wordsLayer");
const typingInput = document.getElementById("typingInput");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const comboEl = document.getElementById("combo");
const timeEl = document.getElementById("time");
const livesEl = document.getElementById("lives");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const pauseScreen = document.getElementById("pauseScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const clearBtn = document.getElementById("clearBtn");
const soundBtn = document.getElementById("soundBtn");

const arenaStatus = document.getElementById("arenaStatus");

const wordPacks = {
    common: [
        "CODE", "HTML", "CSS", "JAVA", "SCRIPT", "PYTHON", "REACT", "DESIGN", "GAMING",
        "COMPUTER", "KEYBOARD", "MOUSE", "PIXEL", "BROWSER", "WEBSITE", "DEVELOPER",
        "FUNCTION", "VARIABLE", "PROGRAM", "DIGITAL", "NETWORK", "DATABASE",
        "FRONTEND", "BACKEND", "SERVER", "CYBER", "SYSTEM", "LOGIC", "CREATE"
    ],
    code: [
        "CONST", "ARRAY", "OBJECT", "RETURN", "EXPORT", "IMPORT", "PROMISE", "AWAIT", "ASYNC",
        "FETCH", "WINDOW", "DOCUMENT", "RENDER", "COMPONENT", "EFFECT", "CONTEXT",
        "PROPS", "STATE", "DEBUG", "DEPLOY", "COMMIT", "BRANCH", "MERGE", "REBASE",
        "DOCKER", "KUBE", "CLOUD", "BINARY", "STRING", "BOOLEAN", "NUMBER"
    ],
    hinglish: [
        "NAMASTE", "DUNIYA", "BHAIYA", "BASKAR", "CHALTE", "MAUKA", "PYAAR", "SAPNA", "KABHI",
        "DILSE", "ZINDAGI", "KHUSHI", "MUSHIKIL", "BAAT", "KAAM", "SUBAH", "SHAAM",
        "RAAT", "KHEL", "JEET", "HAAR", "MAZA", "SHAKTI", "GURU", "SABSE", "PAGAL"
    ]
};

const powerUps = [
    { type: "freeze", label: "❄️ FREEZE", chance: 0.05 },
    { type: "nuke", label: "☢️ NUKE", chance: 0.03 },
    { type: "shield", label: "🛡️ SHIELD", chance: 0.04 }
];

let activeWords = [];
let gameMode = "arcade";
let currentPack = "common";
let autoDestroy = true;
let isFrozen = false;

let score = 0;
let lives = 3;
let combo = 0;
let level = 1;
let timeLeft = 60;

let isRunning = false;
let isPaused = false;
let soundEnabled = true;

let spawnTimer = null;
let clockTimer = null;
let animationFrame = null;
let lastFrameTime = 0;

let bestScore = Number(localStorage.getItem("neonBestScore")) || 0;

// UI Pill Handling
document.querySelectorAll("#modePills .pill").forEach(pill => {
    pill.addEventListener("click", () => {
        document.querySelectorAll("#modePills .pill").forEach(p => p.classList.remove("active"));
        pill.classList.add("active");
        gameMode = pill.dataset.mode;
    });
});

document.querySelectorAll("#packPills .pill").forEach(pill => {
    pill.addEventListener("click", () => {
        document.querySelectorAll("#packPills .pill").forEach(p => p.classList.remove("active"));
        pill.classList.add("active");
        currentPack = pill.dataset.pack;
    });
});

const autoDestroyToggle = document.getElementById("autoDestroyToggle");
if (autoDestroyToggle) {
    autoDestroyToggle.addEventListener("change", () => {
        autoDestroy = autoDestroyToggle.checked;
    });
}

function randomWord() {
    const pack = wordPacks[currentPack];

    // Chance for power-up
    const rand = Math.random();
    let cumulative = 0;
    for (const pu of powerUps) {
        cumulative += pu.chance;
        if (rand < cumulative) {
            return { text: pu.label, type: pu.type };
        }
    }

    return { text: pack[Math.floor(Math.random() * pack.length)], type: "normal" };
}

function updateDashboard() {
    scoreEl.textContent = String(score).padStart(6, "0");
    levelEl.textContent = String(level).padStart(2, "0");
    comboEl.textContent = "x" + combo;
    timeEl.textContent = timeLeft;

    if (gameMode === "sudden") {
        livesEl.textContent = lives > 0 ? "♥" : "♡";
    } else {
        livesEl.textContent =
            "♥ ".repeat(lives) + "♡ ".repeat(3 - lives);
    }
}

function playTone(frequency, duration = 100) {
    if (!soundEnabled) return;

    try {
        const audioContext = new (
            window.AudioContext || window.webkitAudioContext
        )();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.08, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration / 1000
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration / 1000);

        oscillator.onended = () => audioContext.close();
    } catch (error) {
        // Sound is optional; gameplay continues without audio.
    }
}

function createWord() {
    if (!isRunning || isPaused) return;

    const { text, type } = randomWord();
    const element = document.createElement("div");

    element.className = `falling-word ${type !== 'normal' ? type : ''}`;
    element.textContent = text;

    const maxX = Math.max(10, arena.clientWidth - 150);
    const x = Math.random() * maxX;

    element.style.left = x + "px";
    element.style.top = "-35px";

    wordsLayer.appendChild(element);

    let speed = 35 + (level - 1) * 9 + Math.random() * 15;
    if (gameMode === "chill") speed = 40;

    activeWords.push({
        word: text.replace(/[^\w]/g, ""),
        element,
        x,
        y: -35,
        speed,
        type
    });
}

function applyFreeze() {
    isFrozen = true;
    arena.classList.add("frozen");
    playTone(1000, 300);
    setTimeout(() => {
        isFrozen = false;
        arena.classList.remove("frozen");
    }, 3000);
}

function applyNuke() {
    playTone(200, 500);
    const toDestroy = [...activeWords];
    toDestroy.forEach(word => {
        if (word.type === "normal") destroyWord(word);
        else removeWord(word);
    });
}

function applyShield() {
    if (lives < (gameMode === "sudden" ? 1 : 3)) {
        lives++;
        playTone(800, 200);
        updateDashboard();
    }
}

function removeWord(wordObject) {
    wordObject.element.remove();

    activeWords = activeWords.filter(
        item => item !== wordObject
    );
}

function destroyWord(wordObject) {
    wordObject.element.classList.add("destroyed");

    if (wordObject.type === "freeze") applyFreeze();
    else if (wordObject.type === "nuke") applyNuke();
    else if (wordObject.type === "shield") applyShield();

    score += 10 + (combo * 2);
    combo++;

    if (combo > 0 && combo % 5 === 0) {
        score += 25;
    }

    const newLevel = Math.floor(score / 150) + 1;

    if (gameMode !== "chill" && newLevel > level) {
        level = newLevel;
        playTone(900, 180);
    } else {
        playTone(650, 90);
    }

    setTimeout(() => {
        removeWord(wordObject);
    }, 150);

    updateDashboard();
}

function missWord(wordObject) {
    removeWord(wordObject);

    lives--;
    combo = 0;

    playTone(180, 200);
    updateDashboard();

    if (lives <= 0) {
        endGame();
    }
}

function updateWords(deltaTime) {
    const arenaHeight = arena.clientHeight;
    const currentDelta = isFrozen ? deltaTime * 0.3 : deltaTime;

    activeWords.forEach(wordObject => {
        if (!isRunning || isPaused) return;

        wordObject.y += wordObject.speed * currentDelta / 1000;

        wordObject.element.style.top = wordObject.y + "px";

        if (wordObject.y > arenaHeight - 65) {
            missWord(wordObject);
        }
    });
}

function gameLoop(timestamp) {
    if (!isRunning || isPaused) return;

    const deltaTime = Math.min(timestamp - lastFrameTime, 50);
    lastFrameTime = timestamp;

    updateWords(deltaTime);

    animationFrame = requestAnimationFrame(gameLoop);
}

function startSpawning() {
    clearInterval(spawnTimer);

    const interval = Math.max(650, 1500 - (level - 1) * 100);

    spawnTimer = setInterval(() => {
        createWord();
    }, interval);
}

function startClock() {
    clearInterval(clockTimer);

    clockTimer = setInterval(() => {
        if (!isRunning || isPaused) return;

        timeLeft--;
        updateDashboard();

        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);
}

function startGame() {
    clearInterval(spawnTimer);
    clearInterval(clockTimer);
    cancelAnimationFrame(animationFrame);

    activeWords.forEach(item => item.element.remove());
    activeWords = [];

    score = 0;
    lives = gameMode === "sudden" ? 1 : 3;
    combo = 0;
    level = 1;
    timeLeft = 60;
    isFrozen = false;
    arena.classList.remove("frozen");

    isRunning = true;
    isPaused = false;

    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");

    typingInput.disabled = false;
    typingInput.value = "";
    typingInput.focus();

    pauseBtn.disabled = false;
    pauseBtn.textContent = "Ⅱ PAUSE";

    arenaStatus.textContent = "GAME IN PROGRESS";

    updateDashboard();

    createWord();
    startSpawning();
    startClock();

    lastFrameTime = performance.now();
    animationFrame = requestAnimationFrame(gameLoop);
}

function endGame() {
    if (!isRunning) return;

    isRunning = false;
    isPaused = false;

    clearInterval(spawnTimer);
    clearInterval(clockTimer);
    cancelAnimationFrame(animationFrame);

    typingInput.disabled = true;
    pauseBtn.disabled = true;

    arenaStatus.textContent = "GAME OVER";

    activeWords.forEach(item => item.element.remove());
    activeWords = [];

    document.getElementById("finalScore").textContent = score;

    let message = "YOUR SCORE!";

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("neonBestScore", bestScore);
        message = "🏆 YOUR SCORE!";
    } else if (score >= 300) {
        message = "Amazing performance!";
    } else if (score >= 100) {
        message = "Good job! Keep practicing!";
    }

    document.getElementById("finalMessage").textContent =
        message + " Best: " + bestScore;

    gameOverScreen.classList.remove("hidden");

    playTone(300, 300);
}

function togglePause() {
    if (!isRunning) return;

    isPaused = !isPaused;

    if (isPaused) {
        clearInterval(spawnTimer);
        cancelAnimationFrame(animationFrame);

        pauseScreen.classList.remove("hidden");
        pauseBtn.textContent = "▶ RESUME";
        arenaStatus.textContent = "GAME PAUSED";
    } else {
        pauseScreen.classList.add("hidden");

        pauseBtn.textContent = "Ⅱ PAUSE";
        arenaStatus.textContent = "GAME IN PROGRESS";

        startSpawning();

        lastFrameTime = performance.now();
        animationFrame = requestAnimationFrame(gameLoop);

        typingInput.focus();
    }
}

function handleTyping(isSubmit = false) {
    const typed = typingInput.value.trim().toUpperCase();

    const target = activeWords.find(
        item => item.word === typed
    );

    activeWords.forEach(item => {
        item.element.classList.toggle(
            "target",
            typed.length > 0 &&
            item.word.startsWith(typed)
        );
    });

    if (target) {
        if (autoDestroy || isSubmit) {
            destroyWord(target);
            typingInput.value = "";
        }
    }
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);

clearBtn.addEventListener("click", () => {
    typingInput.value = "";
    typingInput.focus();

    activeWords.forEach(item => {
        item.element.classList.remove("target");
    });
});

typingInput.addEventListener("input", () => {
    if (!isRunning || isPaused) return;
    handleTyping(false);
});

typingInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        handleTyping(true);
    }
    
    if (event.key === "Escape") {
        typingInput.value = "";

        activeWords.forEach(item => {
            item.element.classList.remove("target");
        });
    }
});

soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundBtn.textContent = soundEnabled
        ? "🔊 SOUND ON"
        : "🔇 SOUND OFF";

    if (soundEnabled) playTone(650, 100);
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && isRunning && !isPaused) {
        togglePause();
    }
});

updateDashboard();