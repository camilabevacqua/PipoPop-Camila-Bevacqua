const screens = {
  menu: document.getElementById("screen-menu"),
  settings: document.getElementById("screen-settings"),
  level1: document.getElementById("screen-level-1"),
};

const state = {
  musicEnabled: true,
  sfxEnabled: true,
};

const btnPlay = document.getElementById("btn-play");
const btnSettings = document.getElementById("btn-settings");
const btnExit = document.getElementById("btn-exit");
const btnBackMenu = document.getElementById("btn-back-menu");
const btnBackFromLevel = document.getElementById("btn-back-from-level");
const musicToggle = document.getElementById("toggle-music");
const sfxToggle = document.getElementById("toggle-sfx");

function showScreen(name) {
  Object.values(screens).forEach((screenEl) => {
    screenEl.classList.remove("screen--active");
  });
  screens[name].classList.add("screen--active");
}

function startLevel1() {
  showScreen("level1");
  console.log("Inicio del nivel 1");
}

function exitGame() {
  // En navegador web no existe una API confiable para cerrar pestañas abiertas manualmente.
  // Mostramos una confirmacion para mantener comportamiento esperado de "salir".
  const userConfirmed = window.confirm("Quieres salir de PipoPop?");
  if (!userConfirmed) return;

  window.location.href = "about:blank";
}

function initMenuFlow() {
  btnPlay.addEventListener("click", startLevel1);
  btnSettings.addEventListener("click", () => showScreen("settings"));
  btnExit.addEventListener("click", exitGame);
  btnBackMenu.addEventListener("click", () => showScreen("menu"));
  btnBackFromLevel.addEventListener("click", () => showScreen("menu"));

  musicToggle.addEventListener("change", (event) => {
    state.musicEnabled = event.target.checked;
  });

  sfxToggle.addEventListener("change", (event) => {
    state.sfxEnabled = event.target.checked;
  });
}

initMenuFlow();
