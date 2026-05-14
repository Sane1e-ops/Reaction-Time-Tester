const STORAGE_KEY = "reactionLauncherSettings";
const previewText = document.getElementById("previewText");
const openGameBtn = document.getElementById("openGameBtn");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const loadSettingsBtn = document.getElementById("loadSettingsBtn");
const resetSettingsBtn = document.getElementById("resetSettingsBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const playerNameInput = document.getElementById("playerName");
const difficultySelect = document.getElementById("difficulty");
const roundCountSelect = document.getElementById("roundCount");
const signalTypeRadios = document.querySelectorAll("input[name='signalType']");
const soundEnabledCheckbox = document.getElementById("soundEnabled");
const falseStartPenaltyCheckbox = document.getElementById("falseStartPenalty");
const showAverageCheckbox = document.getElementById("showAverage");

const defaultSettings = {
  playerName: "Player 1",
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

function getSelectedSignalType() {
  const selected = document.querySelector("input[name='signalType']:checked");
  return selected ? selected.value : "click";
}

function getCurrentSettings() {
  return {
    playerName: playerNameInput.value.trim() || defaultSettings.playerName,
    difficulty: difficultySelect.value,
    roundCount: roundCountSelect.value,
    signalType: getSelectedSignalType(),
    soundEnabled: soundEnabledCheckbox.checked,
    falseStartPenalty: falseStartPenaltyCheckbox.checked,
    showAverage: showAverageCheckbox.checked,
  };
}

function applySettingsToForm(settings) {
  playerNameInput.value = settings.playerName || defaultSettings.playerName;
  difficultySelect.value = settings.difficulty || defaultSettings.difficulty;
  roundCountSelect.value = settings.roundCount || defaultSettings.roundCount;
  soundEnabledCheckbox.checked = settings.soundEnabled !== undefined ? settings.soundEnabled : defaultSettings.soundEnabled;
  falseStartPenaltyCheckbox.checked = settings.falseStartPenalty !== undefined ? settings.falseStartPenalty : defaultSettings.falseStartPenalty;
  showAverageCheckbox.checked = settings.showAverage !== undefined ? settings.showAverage : defaultSettings.showAverage;
  signalTypeRadios.forEach((radio) => {
    radio.checked = radio.value === (settings.signalType || defaultSettings.signalType);
  });

  updatePreview();
}
  
function updatePreview() {
  const settings = getCurrentSettings();
  previewText.textContent = `Player: ${settings.playerName}. Difficulty: ${settings.difficulty}. ` +
    `${settings.roundCount} rounds. Signal: ${settings.signalType}. ` +
    `${settings.soundEnabled ? "Sound on" : "Sound off"}. ` +
    `${settings.falseStartPenalty ? "False start penalty enabled" : "No false start penalty"}. ` +
    `${settings.showAverage ? "Average score shown" : "Average score hidden"}.`;
}

function saveSettings() {
  const settings = getCurrentSettings();
  const serialized = JSON.stringify(settings);
  localStorage.setItem(STORAGE_KEY, serialized);
  setCookie(STORAGE_KEY, serialized, 365);
  setCookie("playerName", settings.playerName, 365);
  updatePreview();
  alert("Settings saved.");
}

function loadSettings() {
  let raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    raw = getCookie(STORAGE_KEY);
  }

  if (!raw) {
    applySettingsToForm(defaultSettings);
    return;
  }

  try {
    const settings = JSON.parse(raw);
    applySettingsToForm(settings);
  } catch (error) {
    applySettingsToForm(defaultSettings);
  }
}

function resetSettings() {
  applySettingsToForm(defaultSettings);
  updatePreview();
}

function openGameWindow() {
  const settings = getCurrentSettings();
  const serialized = JSON.stringify(settings);
  localStorage.setItem(STORAGE_KEY, serialized);
  sessionStorage.setItem(STORAGE_KEY, serialized);
  setCookie(STORAGE_KEY, serialized, 365);
  setCookie("playerName", settings.playerName, 365);

  const gameWindow = window.open("game.html", "reaction-time-game", "width=1000,height=800,resizable,scrollbars");
  if (!gameWindow) {
    alert("Unable to open game window. Please allow pop-ups for this site.");
    return;
  }
  gameWindow.focus();
}

function openInstructions() {
  window.location.href = "instructions.html";
}

window.addEventListener("DOMContentLoaded", () => {
  loadSettings();

  const inputs = [
    playerNameInput,
    difficultySelect,
    roundCountSelect,
    soundEnabledCheckbox,
    falseStartPenaltyCheckbox,
    showAverageCheckbox,
    ...signalTypeRadios,
  ];

  inputs.forEach((input) => {
    input.addEventListener("change", updatePreview);
  });

  openGameBtn.addEventListener("click", openGameWindow);
  saveSettingsBtn.addEventListener("click", saveSettings);
  loadSettingsBtn.addEventListener("click", loadSettings);
  resetSettingsBtn.addEventListener("click", resetSettings);
  instructionsBtn.addEventListener("click", openInstructions);
});