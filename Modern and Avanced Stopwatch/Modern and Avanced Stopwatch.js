(function() {
    'use strict';

    const state = {
        isRunning: false,
        startTime: 0,
        elapsedTime: 0,
        laps: [],
        animationFrame: null
    };

    const elements = {
        timeDisplay: null,
        timeDisplayBox: null,
        lapIndicator: null,
        startPauseBtn: null,
        lapBtn: null,
        resetBtn: null,
        clearLapsBtn: null,
        lapsList: null,
        lapsEmpty: null,
        keyboardHints: null,
        themeToggle: null
    };

    function initElements() {
        elements.timeDisplay = document.getElementById('timeDisplay');
        elements.timeDisplayBox = document.getElementById('timeDisplayBox');
        elements.lapIndicator = document.getElementById('lapIndicator');
        elements.startPauseBtn = document.getElementById('startPauseBtn');
        elements.lapBtn = document.getElementById('lapBtn');
        elements.resetBtn = document.getElementById('resetBtn');
        elements.clearLapsBtn = document.getElementById('clearLapsBtn');
        elements.lapsList = document.getElementById('lapsList');
        elements.lapsEmpty = document.getElementById('lapsEmpty');
        elements.keyboardHints = document.getElementById('keyboardHints');
        elements.themeToggle = document.getElementById('themeToggle');
    }

    function formatTime(ms) {
        const hours = Math.floor(ms / 3600000);
        const minutes = Math.floor((ms % 3600000) / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        const milliseconds = ms % 1000;

        return {
            hours: String(hours).padStart(2, '0'),
            minutes: String(minutes).padStart(2, '0'),
            seconds: String(seconds).padStart(2, '0'),
            milliseconds: String(milliseconds).padStart(3, '0')
        };
    }

    function updateDisplay() {
        const now = state.isRunning ? performance.now() : state.startTime + state.elapsedTime;
        const currentElapsed = state.isRunning ? now - state.startTime + state.elapsedTime : state.elapsedTime;
        const parts = formatTime(currentElapsed);

        elements.timeDisplay.querySelector('.hours').textContent = parts.hours;
        elements.timeDisplay.querySelector('.minutes').textContent = parts.minutes;
        elements.timeDisplay.querySelector('.seconds').textContent = parts.seconds;
        elements.timeDisplay.querySelector('.milliseconds').textContent = parts.milliseconds;
    }

    function tick() {
        if (!state.isRunning) return;
        updateDisplay();
        state.animationFrame = requestAnimationFrame(tick);
    }

    function start() {
        if (state.isRunning) return;
        state.isRunning = true;
        state.startTime = performance.now();
        state.animationFrame = requestAnimationFrame(tick);

        elements.timeDisplayBox.classList.add('running');
        elements.startPauseBtn.setAttribute('aria-label', 'Pause');
        elements.startPauseBtn.querySelector('.icon-play').style.display = 'none';
        elements.startPauseBtn.querySelector('.icon-pause').style.display = 'block';
        elements.startPauseBtn.querySelector('span').textContent = 'Pause';
        elements.lapBtn.disabled = false;
    }

    function pause() {
        if (!state.isRunning) return;
        state.isRunning = false;
        state.elapsedTime += performance.now() - state.startTime;
        cancelAnimationFrame(state.animationFrame);

        elements.timeDisplayBox.classList.remove('running');
        elements.startPauseBtn.setAttribute('aria-label', 'Start');
        elements.startPauseBtn.querySelector('.icon-play').style.display = 'block';
        elements.startPauseBtn.querySelector('.icon-pause').style.display = 'none';
        elements.startPauseBtn.querySelector('span').textContent = 'Start';
        elements.lapBtn.disabled = true;
    }

    function toggleStartPause() {
        if (state.isRunning) {
            pause();
        } else {
            start();
        }
    }

    function reset() {
        state.isRunning = false;
        state.startTime = 0;
        state.elapsedTime = 0;
        cancelAnimationFrame(state.animationFrame);

        elements.timeDisplayBox.classList.remove('running');
        updateDisplay();

        elements.startPauseBtn.setAttribute('aria-label', 'Start');
        elements.startPauseBtn.querySelector('.icon-play').style.display = 'block';
        elements.startPauseBtn.querySelector('.icon-pause').style.display = 'none';
        elements.startPauseBtn.querySelector('span').textContent = 'Start';
        elements.lapBtn.disabled = true;

        state.laps = [];
        renderLaps();
        elements.lapIndicator.classList.remove('visible');
        elements.lapIndicator.textContent = '';
    }

    function recordLap() {
        if (!state.isRunning) return;

        const now = performance.now();
        const currentElapsed = now - state.startTime + state.elapsedTime;
        const lapTime = state.laps.length === 0 ? currentElapsed : currentElapsed - state.laps[state.laps.length - 1].totalTime;

        const lap = {
            number: state.laps.length + 1,
            lapTime: lapTime,
            totalTime: currentElapsed,
            timestamp: Date.now()
        };

        state.laps.push(lap);
        renderLaps();
        showLapIndicator(lap);
        elements.clearLapsBtn.disabled = false;
    }

    function showLapIndicator(lap) {
        const parts = formatTime(lap.lapTime);
        elements.lapIndicator.textContent = `Lap ${lap.number}: ${parts.minutes}:${parts.seconds}.${parts.milliseconds}`;
        elements.lapIndicator.classList.add('visible');

        setTimeout(() => {
            elements.lapIndicator.classList.remove('visible');
        }, 3000);
    }

    function clearLaps() {
        state.laps = [];
        renderLaps();
        elements.clearLapsBtn.disabled = true;
    }

    function renderLaps() {
        if (state.laps.length === 0) {
            elements.lapsList.innerHTML = '';
            elements.lapsEmpty.classList.add('visible');
            return;
        }

        elements.lapsEmpty.classList.remove('visible');

        const lapTimes = state.laps.map(l => l.lapTime);
        const bestTime = Math.min(...lapTimes);
        const worstTime = Math.max(...lapTimes);

        elements.lapsList.innerHTML = state.laps.map((lap, index) => {
            const isBest = lap.lapTime === bestTime && state.laps.length > 1;
            const isWorst = lap.lapTime === worstTime && state.laps.length > 1;

            const lapParts = formatTime(lap.lapTime);
            const totalParts = formatTime(lap.totalTime);

            let diffClass = 'neutral';
            let diffText = '--';
            if (index > 0) {
                const diff = lap.lapTime - state.laps[index - 1].lapTime;
                const diffParts = formatTime(Math.abs(diff));
                diffText = `${diff > 0 ? '+' : '-'}${diffParts.seconds}.${diffParts.milliseconds}`;
                diffClass = diff > 0 ? 'positive' : diff < 0 ? 'negative' : 'neutral';
            }

            return `
                <div class="lap-item ${isBest ? 'best' : ''} ${isWorst ? 'worst' : ''}" role="listitem">
                    <span class="lap-number">#${lap.number}</span>
                    <span class="lap-time">${lapParts.minutes}:${lapParts.seconds}.${lapParts.milliseconds}</span>
                    <span class="lap-diff ${diffClass}">${diffText}</span>
                </div>
            `;
        }).join('');

        elements.lapsList.scrollTop = elements.lapsList.scrollHeight;
    }

    function initTheme() {
        const savedTheme = localStorage.getItem('stopwatch-theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = savedTheme || (prefersDark ? 'dark' : 'light');
        document.documentElement.setAttribute('data-theme', theme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('stopwatch-theme', newTheme);
    }

    function handleKeydown(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        switch (e.code) {
            case 'Space':
                e.preventDefault();
                toggleStartPause();
                break;
            case 'KeyL':
                if (!elements.lapBtn.disabled) recordLap();
                break;
            case 'KeyR':
                reset();
                break;
            case 'KeyT':
                toggleTheme();
                break;
            case 'Delete':
            case 'Backspace':
                if (!elements.clearLapsBtn.disabled) clearLaps();
                break;
        }
    }

    function initEventListeners() {
        elements.startPauseBtn.addEventListener('click', toggleStartPause);
        elements.lapBtn.addEventListener('click', recordLap);
        elements.resetBtn.addEventListener('click', reset);
        elements.clearLapsBtn.addEventListener('click', clearLaps);
        elements.themeToggle.addEventListener('click', toggleTheme);
        document.addEventListener('keydown', handleKeydown);

        document.addEventListener('visibilitychange', () => {
            if (document.hidden && state.isRunning) {
                state.elapsedTime += performance.now() - state.startTime;
                cancelAnimationFrame(state.animationFrame);
            } else if (!document.hidden && state.isRunning) {
                state.startTime = performance.now();
                state.animationFrame = requestAnimationFrame(tick);
            }
        });
    }

    function init() {
        initElements();
        initTheme();
        initEventListeners();
        updateDisplay();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();