// Reaction Time Test Game

const startBtn = document.getElementById("startBtn");
const nextRoundBtn = document.getElementById("nextRoundBtn");
const saveBtn = document.getElementById("saveBtn");
const loadBtn = document.getElementById("loadBtn");
const resetBtn = document.getElementById("resetBtn");
const backBtn = document.getElementById("backBtn");
const signalArea = document.getElementById("signalArea");
const messageArea = document.getElementById("messageArea");
const ruleArea = document.getElementById("ruleArea");
const resultsArea = document.getElementById("resultsArea");
const logArea = document.getElementById("logArea");

const SETTINGS_KEY = "reactionSettings";
let playerName = "";
let currentRound = 0;
let reactionTimes = [];
let falseStarts = 0;
let timerId = null;
let waitingForGo = false;
let startTime = 0;
let maxRounds = Infinity;
let currentSignalMode = "click";
let gameSettings = {
  difficulty: "medium",
  roundCount: "8",
  signalType: "click",
  soundEnabled: true,
  falseStartPenalty: true,
  showAverage: true,
};

function setCookie(name, value, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

function getCookie(name) {
  return document.cookie.split('; ').reduce((result, cookie) => {
    const [cookieName, cookieValue] = cookie.split('=');
    return cookieName === encodeURIComponent(name) ? decodeURIComponent(cookieValue) : result;
  }, "");
}

function playSound() {
  if (!gameSettings.soundEnabled) {
    return;
  }

  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    oscillator.frequency.value = 440;
    gain.gain.value = 0.15;
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.12);
  } catch (error) {
    console.warn("Sound API unavailable", error);
  }
}

function getSignalInstruction() {
  if (gameSettings.signalType === "mixed") {
    return currentSignalMode === "spacebar"
      ? "Press the spacebar when GO appears."
      : "Click the box when GO appears.";
  }
  if (gameSettings.signalType === "spacebar") {
    return "Press the spacebar when GO appears.";
  }
  return "Click the box when GO appears.";
}

function updateStats() {
  const displayPlayer = document.getElementById("displayPlayer");
  const displayRound = document.getElementById("displayRound");
  const displayScore = document.getElementById("displayScore");
  const displayBestTime = document.getElementById("displayBestTime");
  const displayAverageTime = document.getElementById("displayAverageTime");
  const displayFalseStarts = document.getElementById("displayFalseStarts");

  displayRound.textContent = currentRound;
  displayScore.textContent = reactionTimes.length;
  displayFalseStarts.textContent = falseStarts;

  if (reactionTimes.length === 0) {
    displayBestTime.textContent = "-";
    displayAverageTime.textContent = "-";
    resultsArea.textContent = "No results yet.";
  } else {
    const bestTime = Math.min(...reactionTimes);
    const averageTime = Math.round(reactionTimes.reduce((sum, ms) => sum + ms, 0) / reactionTimes.length);

    displayBestTime.textContent = `${bestTime} ms`;
    displayAverageTime.textContent = gameSettings.showAverage ? `${averageTime} ms` : "Hidden";
  }

  displayPlayer.textContent = playerName || "Player 1";
}

function isGameComplete() {
  return Number.isFinite(maxRounds) && maxRounds > 0 && currentRound >= maxRounds && !waitingForGo;
}

function updateButtons() {
  startBtn.disabled = waitingForGo || isGameComplete();
  nextRoundBtn.disabled = waitingForGo || reactionTimes.length === 0 || isGameComplete();
  saveBtn.disabled = false;
  loadBtn.disabled = false;
  resetBtn.disabled = false;
}

function resetSignalDisplay() {
  signalArea.textContent = "WAIT...";
  signalArea.className = "signal-area waiting";
}

function resetGame() {
  clearTimeout(timerId);
  currentRound = 0;
  reactionTimes = [];
  falseStarts = 0;
  waitingForGo = false;
  startTime = 0;

  ruleArea.textContent = "Press Start Test to begin your reaction time session.";
  messageArea.textContent = "Game reset. Click Start Test when ready.";
  logArea.textContent = "";
  resetSignalDisplay();
  updateStats();
  updateButtons();
}

function logEvent(text) {
  const stamp = new Date().toLocaleTimeString();
  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.textContent = `[${stamp}] ${text}`;
  logArea.prepend(entry);
}

function loadLauncherSettings() {
  let raw = sessionStorage.getItem(SETTINGS_KEY);
  if (!raw) {
    raw = getCookie(SETTINGS_KEY);
  }

  if (!raw) {
    const playerNameCookie = getCookie("playerName");
    if (playerNameCookie) {
      playerName = playerNameCookie;
    }
    return;
  }

  try {
    const settings = JSON.parse(raw);
    playerName = settings.playerName || playerName || getCookie("playerName") || "Player 1";
    gameSettings.difficulty = settings.difficulty || gameSettings.difficulty;
    gameSettings.roundCount = settings.roundCount || gameSettings.roundCount;
    gameSettings.signalType = settings.signalType || gameSettings.signalType;
    gameSettings.soundEnabled = settings.soundEnabled !== undefined ? settings.soundEnabled : gameSettings.soundEnabled;
    gameSettings.falseStartPenalty = settings.falseStartPenalty !== undefined ? settings.falseStartPenalty : gameSettings.falseStartPenalty;
    gameSettings.showAverage = settings.showAverage !== undefined ? settings.showAverage : gameSettings.showAverage;
    maxRounds = Number(settings.roundCount) || Infinity;

    setCookie(SETTINGS_KEY, raw, 365);
    setCookie("playerName", playerName, 365);
  } catch (error) {
    console.warn("Failed to load launcher settings", error);
  }
}

function startRound() {
  if (waitingForGo || isGameComplete()) {
    if (isGameComplete()) {
      messageArea.textContent = "Game complete. Use Back to Settings to change launcher options.";
    }
    return;
  }

  waitingForGo = false;
  startTime = 0;
  resetSignalDisplay();
  currentSignalMode = gameSettings.signalType === "mixed"
    ? (Math.random() < 0.5 ? "click" : "spacebar")
    : gameSettings.signalType;

  ruleArea.textContent = `Round ${currentRound}: ${getSignalInstruction()}`;
  messageArea.textContent = "Get ready";

  clearTimeout(timerId);

  const delay = Math.floor(Math.random() * 2500) + 1200;
  timerId = setTimeout(() => {
    signalArea.textContent = "GO!";
    signalArea.className = "signal-area ready";
    waitingForGo = true;
    startTime = Date.now();
    playSound();
    messageArea.textContent = currentSignalMode === "spacebar" ? "Press spacebar now!" : "Click now!";
  }, delay);

  updateButtons();
}

function handleFalseStart() {
  falseStarts += 1;
  clearTimeout(timerId);
  waitingForGo = false;
  startTime = 0;
  signalArea.textContent = "Not Yet!";
  signalArea.className = "signal-area false-start";
  messageArea.textContent = "Oops! False start. Wait for \"GO\" before clicking the box.";
  ruleArea.textContent = `Round ${currentRound}: Don't click again until the green signal.`;
  logEvent(`False start on round ${currentRound}.`);
  updateStats();
  updateButtons();

  timerId = setTimeout(() => {
    resetSignalDisplay();
    messageArea.textContent = "Click \"Next Round\" to try again.";
  }, 1200);
}

function recordReaction(inputType) {
  if (!waitingForGo) {
    handleFalseStart();
    return;
  }

  if (currentSignalMode === "spacebar" && inputType === "click") {
    messageArea.textContent = "This round requires the spacebar. Press spacebar when GO appears.";
    return;
  }

  if (currentSignalMode === "click" && inputType === "spacebar") {
    messageArea.textContent = "This round requires a click. Click the box when GO appears.";
    return;
  }

  const endTime = Date.now();
  const reactionTime = endTime - startTime;
  reactionTimes.push(reactionTime);
  waitingForGo = false;
  startTime = 0;
  clearTimeout(timerId);

  resultsArea.textContent = `Round ${currentRound} reaction time: ${reactionTime} ms`;
  logEvent(`Round ${currentRound} - ${reactionTime} ms`);
  signalArea.textContent = "CLICKED";
  signalArea.className = "signal-area waiting";

  updateStats();

  if (isGameComplete()) {
    messageArea.textContent = "You finished the configured rounds. Back to Settings to change options.";
  } else {
    messageArea.textContent = "Solid work! Click \"Next Round\" to continue.";
  }

  updateButtons();
}

function saveSession() {
  const session = {
    playerName,
    currentRound,
    reactionTimes,
    falseStarts,
    gameSettings,
    maxRounds,
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem("reactionTimeSession", JSON.stringify(session));
  setCookie("reactionTimeSession", JSON.stringify(session), 365);
  logEvent("Session saved to local storage.");
  messageArea.textContent = "Session saved.";
}

function loadSession() {
  let raw = localStorage.getItem("reactionTimeSession");
  if (!raw) {
    raw = getCookie("reactionTimeSession");
  }

  if (!raw) {
    messageArea.textContent = "No saved session found.";
    return;
  }

  try {
    const session = JSON.parse(raw);
    playerName = session.playerName || playerName || "Player 1";
    reactionTimes = Array.isArray(session.reactionTimes) ? session.reactionTimes : [];
    falseStarts = session.falseStarts || 0;
    currentRound = Number.isFinite(session.currentRound) ? session.currentRound : Number(session.currentRound) || 0;
    gameSettings = {
      ...gameSettings,
      ...(session.gameSettings || {}),
    };
    maxRounds = Number(session.maxRounds) || Number(gameSettings.roundCount) || Infinity;
    waitingForGo = false;
    startTime = 0;

    logEvent("Session loaded from storage.");
    messageArea.textContent = "Session loaded. Click Start Test to continue.";
    updateStats();
    updateButtons();
  } catch (error) {
    console.warn("Failed to load saved session", error);
    messageArea.textContent = "Saved session data is invalid.";
  }
}

function goBack() {
  if (document.referrer) {
    window.history.back();
  } else {
    window.location.href = "index.html";
  }
}

window.addEventListener("DOMContentLoaded", () => {
  playerName = sessionStorage.getItem("playerName") || "";
  loadLauncherSettings();

  if (!playerName) {
    playerName = prompt("Enter your player name:", "Player 1") || "Player 1";
    sessionStorage.setItem("playerName", playerName);
  }

  if (currentRound === 0 && Number.isFinite(maxRounds) && maxRounds > 0) {
    ruleArea.textContent = `Ready for ${maxRounds} rounds. Press Start Test when ready.`;
  } else {
    ruleArea.textContent = "Press Start Test to begin your reaction time session.";
  }

  messageArea.textContent = "Click Start Test when you are ready.";
  resetSignalDisplay();
  updateStats();
  updateButtons();
});

startBtn.addEventListener("click", () => {
  if (currentRound === 0) {
    currentRound = 1;
  }
  startRound();
});

nextRoundBtn.addEventListener("click", () => {
  if (!isGameComplete()) {
    currentRound += 1;
    startRound();
  }
});

saveBtn.addEventListener("click", saveSession);
loadBtn.addEventListener("click", loadSession);
resetBtn.addEventListener("click", resetGame);
backBtn.addEventListener("click", goBack);

signalArea.addEventListener("click", () => {
  recordReaction("click");
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.key === " ") {
    event.preventDefault();
    recordReaction("spacebar");
  }
});

