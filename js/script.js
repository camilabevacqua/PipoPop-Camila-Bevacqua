const GameState = Object.freeze({
  START: "start",
  PLAYING: "playing",
  WIN: "win",
  LOSE: "lose",
});

const SCORE = Object.freeze({
  NORMAL_FLOWER: 10,
  GOLDEN_BERRY: 100,
  BASKET_BONUS: 500,
  FEVER_BASKETS: [10000, 50000, 100000],
});

const screens = {
  menu: document.getElementById("screen-menu"),
  settings: document.getElementById("screen-settings"),
  level1: document.getElementById("screen-level-1"),
};

const uiState = {
  musicEnabled: true,
  sfxEnabled: true,
};
const cannon = {
  x: 540,
  y: 140,
  length: 120,
  angle: Math.PI / 2,
};

const game = {
  currentState: GameState.START,
  score: 0,
  berriesLeft: 0,
  seedsLeft: 6,
  shotMultiplier: 1,
  currentShotScore: 0,
  projectile: null,
  pegs: [],
  pegPopups: [],
  movingLogs: [],
  bushes: [],
  basket: null,
  basketDisabled: false,
  fever: {
    active: false,
    charge: 0,
    maxCharge: 100,
    chargePerBerry: 25,
    zones: [10000, 50000, 100000, 50000, 10000],
    highlightedZone: -1,
    highlightTimer: 0,
  },
  physics: {
    gravity: 980,
    wallRestitution: 0.92,
    pegRestitution: 0.9,
    bushDrag: 0.975,
  },
  aiming: {
    active: false,
    pointerX: 0,
    pointerY: 0,
  },
  lastFrameMs: 0,
};

const btnPlay = document.getElementById("btn-play");
const btnSettings = document.getElementById("btn-settings");
const btnExit = document.getElementById("btn-exit");
const btnBackMenu = document.getElementById("btn-back-menu");
const btnBackFromLevel = document.getElementById("btn-back-from-level");
const btnRestartLevel = document.getElementById("btn-restart-level");
const musicToggle = document.getElementById("toggle-music");
const sfxToggle = document.getElementById("toggle-sfx");
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const feverFill = document.getElementById("fever-fill");
const feverZonesEl = document.getElementById("fever-zones");
const feverSlotEls = Array.from(document.querySelectorAll(".fever-slot"));
const shotsLabelEl = document.getElementById("shots-label");
const shotDotEls = Array.from(document.querySelectorAll(".shot-dot"));

function showScreen(name) {
  Object.values(screens).forEach((screenEl) => screenEl.classList.remove("screen--active"));
  screens[name].classList.add("screen--active");
}

function setGameState(nextState) {
  game.currentState = nextState;
  updateLoseUI();
  renderGameState();
}

function updateLoseUI() {
  if (!btnRestartLevel) return;
  const shouldShow = game.currentState === GameState.LOSE;
  btnRestartLevel.classList.toggle("is-hidden", !shouldShow);
}

function createInitialPegs() {
  return [
    { id: 1, type: "normal", x: 220, y: 520, radius: 30, touchedThisShot: false },
    { id: 2, type: "normal", x: 500, y: 700, radius: 30, touchedThisShot: false },
    { id: 3, type: "normal", x: 840, y: 560, radius: 30, touchedThisShot: false },

    // NUEVOS AZULES
    { id: 11, type: "normal", x: 140, y: 820, radius: 30, touchedThisShot: false },
    { id: 12, type: "normal", x: 620, y: 620, radius: 30, touchedThisShot: false },
    { id: 13, type: "normal", x: 930, y: 860, radius: 30, touchedThisShot: false },
    { id: 14, type: "normal", x: 480, y: 1080, radius: 30, touchedThisShot: false },

    { id: 4, type: "objective", x: 320, y: 900, radius: 34, touchedThisShot: false },
    { id: 5, type: "objective", x: 740, y: 990, radius: 34, touchedThisShot: false },
    { id: 6, type: "objective", x: 540, y: 1220, radius: 34, touchedThisShot: false },

    // NUEVOS NARANJAS
    { id: 15, type: "objective", x: 860, y: 1180, radius: 34, touchedThisShot: false },

    { id: 7, type: "mushroom", x: 170, y: 1220, radius: 32, touchedThisShot: false },
    { id: 8, type: "mushroom", x: 910, y: 1310, radius: 32, touchedThisShot: false },

    // NUEVO VIOLETA
    { id: 16, type: "mushroom", x: 360, y: 760, radius: 32, touchedThisShot: false },

    { id: 9, type: "rock", x: 360, y: 1460, radius: 40, touchedThisShot: false },
    { id: 10, type: "rock", x: 760, y: 1550, radius: 40, touchedThisShot: false },
  ];
}
function createMovingLogs() {
  return [
    { id: 1, x: 260, y: 760, width: 180, height: 34, speed: 260, dir: 1, minX: 120, maxX: 520 },
    { id: 2, x: 820, y: 1140, width: 170, height: 34, speed: 300, dir: -1, minX: 560, maxX: 960 },
  ];
}

function createBushes() {
  return [
    { id: 1, x: 320, y: 1350, width: 170, height: 90 },
    { id: 2, x: 740, y: 1420, width: 180, height: 96 },
  ];
}

function createBasket() {
  return {
    x: canvas.width * 0.5,
    y: canvas.height - 120,
    width: 240,
    height: 44,
    speed: 430,
    dir: 1,
  };
}

function createProjectile() {
  return {
    x: cannon.x + Math.cos(cannon.angle) * cannon.length,
y: cannon.y + Math.sin(cannon.angle) * cannon.length,
    radius: 20,
    color: "#f5e7c0",
    vx: 0,
    vy: 0,
    isLaunched: false,
  };
}

function resetRun() {
  game.score = 0;
  game.seedsLeft = 6;
  game.shotMultiplier = 1;
  game.currentShotScore = 0;
  game.pegPopups = [];
  game.pegs = createInitialPegs();
  game.movingLogs = createMovingLogs();
  game.bushes = createBushes();
  game.basket = createBasket();
  game.basketDisabled = false;
  game.projectile = createProjectile();
  game.fever.active = false;
  game.fever.charge = 0;
  game.fever.highlightedZone = -1;
  game.fever.highlightTimer = 0;
  game.berriesLeft = game.pegs.filter((peg) => peg.type === "objective").length;
  syncFeverUI();
  syncShotsUI();
}

function startGame() {
  resetRun();
  showScreen("level1");
  setGameState(GameState.PLAYING);
}

function goToMenu() {
  showScreen("menu");
  setGameState(GameState.START);
}

function checkWinLose() {
  if (game.berriesLeft <= 0) {
    setGameState(GameState.WIN);
    return;
  }

  if (game.seedsLeft <= 0) {
    setGameState(GameState.LOSE);
  }
}

function toCanvasCoords(pointerEvent) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (pointerEvent.clientX - rect.left) * scaleX,
    y: (pointerEvent.clientY - rect.top) * scaleY,
  };
}

function launchProjectile(targetX, targetY) {
  const projectile = game.projectile;
  if (!projectile || projectile.isLaunched) return;

  const dx = targetX - projectile.x;
  const dy = targetY - projectile.y;
  const length = Math.hypot(dx, dy) || 1;
  const speed = 1250;

  projectile.vx = (dx / length) * speed;
  projectile.vy = (dy / length) * speed;
  projectile.isLaunched = true;
  game.aiming.active = false;
}

function exitGame() {
  const userConfirmed = window.confirm("Quieres salir de PipoPop?");
  if (!userConfirmed) return;
  window.location.href = "about:blank";
}

function renderBackground() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#9edfff");
  gradient.addColorStop(1, "#b9f0a5");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function getPegColor(pegType) {
  if (pegType === "objective") return "#ff9f1c";
  if (pegType === "mushroom") return "#9858d6";
  if (pegType === "rock") return "#8894a3";
  return "#3e8df1";
}

function getLitPegColor(pegType) {
  if (pegType === "objective") return "#ffd27b";
  if (pegType === "mushroom") return "#c8a5f2";
  if (pegType === "rock") return "#b0bbc7";
  return "#8fc0ff";
}

function drawCircle(x, y, radius, fillColor, strokeColor = "#ffffff") {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();
}
function renderCannon() {
  const startX = cannon.x;
  const startY = cannon.y;

  const endX = startX + Math.cos(cannon.angle) * cannon.length;
  const endY = startY + Math.sin(cannon.angle) * cannon.length;

  ctx.lineWidth = 32;
  ctx.strokeStyle = "#5b4636";
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  drawCircle(startX, startY, 38, "#7a5a44");
}

function renderBushes() {
  game.bushes.forEach((bush) => {
    ctx.fillStyle = "#6fae56";
    ctx.fillRect(bush.x - bush.width / 2, bush.y - bush.height / 2, bush.width, bush.height);
    ctx.strokeStyle = "#4f8040";
    ctx.lineWidth = 4;
    ctx.strokeRect(bush.x - bush.width / 2, bush.y - bush.height / 2, bush.width, bush.height);
  });
}

function renderMovingLogs() {
  game.movingLogs.forEach((log) => {
    ctx.fillStyle = "#9a6a3f";
    ctx.fillRect(log.x - log.width / 2, log.y - log.height / 2, log.width, log.height);
    ctx.strokeStyle = "#6c4628";
    ctx.lineWidth = 4;
    ctx.strokeRect(log.x - log.width / 2, log.y - log.height / 2, log.width, log.height);
  });
}

function renderBasket() {
  if (game.basketDisabled) return;
  if (!game.basket) return;
  const b = game.basket;
  const left = b.x - b.width / 2;
  const top = b.y - b.height / 2;

  ctx.fillStyle = "#8c5a31";
  ctx.fillRect(left, top, b.width, b.height);
  ctx.strokeStyle = "#5f3a1d";
  ctx.lineWidth = 6;
  ctx.strokeRect(left, top, b.width, b.height);

  ctx.fillStyle = "#b9f0a5";
  ctx.fillRect(left + 14, top + 10, b.width - 28, b.height - 20);
}

function renderPegs() {
  game.pegs.forEach((peg) => {
    const isLit = peg.touchedThisShot;
    const fillColor = isLit ? getLitPegColor(peg.type) : getPegColor(peg.type);
    const strokeColor = isLit ? "#fff2b3" : "#ffffff";
    if (isLit) {
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, peg.radius + 18, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 244, 170, 0.45)";
      ctx.fill();
    }
    drawCircle(peg.x, peg.y, peg.radius, fillColor, strokeColor);
  });
}

function renderPegPopups() {
  game.pegPopups.forEach((popup) => {
    const alpha = Math.max(0, popup.life / popup.maxLife);
    ctx.font = "bold 26px Arial";
    ctx.textAlign = "left";
    ctx.fillStyle = `rgba(45, 42, 36, ${alpha})`;
    ctx.fillText(popup.text, popup.x, popup.y);
  });
}

function renderProjectile() {
  if (!game.projectile) return;
  drawCircle(game.projectile.x, game.projectile.y, game.projectile.radius, game.projectile.color, "#d9c27a");
}

function renderAimPrediction() {
  const projectile = game.projectile;
  if (!projectile || projectile.isLaunched || !game.aiming.active) return;

  const dx = game.aiming.pointerX - projectile.x;
  const dy = game.aiming.pointerY - projectile.y;

  cannon.angle = Math.atan2(dy, dx);

  const minAngle = 0.2;
const maxAngle = Math.PI - 0.2;

  cannon.angle = Math.max(minAngle, Math.min(maxAngle, cannon.angle));

  projectile.x = cannon.x + Math.cos(cannon.angle) * cannon.length;
  projectile.y = cannon.y + Math.sin(cannon.angle) * cannon.length;

  const length = Math.hypot(dx, dy);
  if (length < 1) return;

  const speed = 1250;
  let simX = projectile.x;
  let simY = projectile.y;
  let simVx = (dx / length) * speed;
  let simVy = (dy / length) * speed;
  const dotRadius = 8;
  const stepSec = 0.06;
  const steps = 22;

  for (let i = 0; i < steps; i += 1) {
    simVy += game.physics.gravity * stepSec;
    simX += simVx * stepSec;
    simY += simVy * stepSec;

    if (simX <= dotRadius) {
      simX = dotRadius;
      simVx = Math.abs(simVx) * game.physics.wallRestitution;
    } else if (simX >= canvas.width - dotRadius) {
      simX = canvas.width - dotRadius;
      simVx = -Math.abs(simVx) * game.physics.wallRestitution;
    }

    if (simY <= dotRadius) {
      simY = dotRadius;
      simVy = Math.abs(simVy) * game.physics.wallRestitution;
    }

    const alpha = 1 - i / steps;
    ctx.beginPath();
    ctx.arc(simX, simY, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.2, alpha)})`;
    ctx.fill();
  }
}

function renderText() {
  renderTopHud();
}

function renderTopHud() {
  ctx.fillStyle = "#2d2a24";
  ctx.textAlign = "right";
  ctx.font = "bold 52px Arial";
  ctx.fillText(`Score: ${game.score}`, canvas.width - 34, 72);

  ctx.textAlign = "left";
  ctx.font = "40px Arial";
  ctx.fillText(`Berries: ${game.berriesLeft}`, 34, 68);
  ctx.fillText(`x${game.shotMultiplier}`, 34, 116);

  if (game.currentState === GameState.WIN) {
    ctx.textAlign = "center";
    ctx.font = "bold 72px Arial";
    ctx.fillText("YOU WIN!", canvas.width / 2, 820);
  }

  if (game.currentState === GameState.LOSE) {
    ctx.textAlign = "center";
    ctx.font = "bold 72px Arial";
    ctx.fillText("YOU LOSE", canvas.width / 2, 820);
  }
}

function renderGameState() {
  if (!ctx) return;
  renderBackground();
  renderBushes();
  renderMovingLogs();
  renderBasket();
  renderPegs();
  renderPegPopups();
  renderAimPrediction();
  renderCannon();
  renderProjectile();
  renderText();
}

function resolveWallBounce(projectile) {
  const minX = projectile.radius;
  const maxX = canvas.width - projectile.radius;
  const minY = projectile.radius;

  if (projectile.x <= minX) {
    projectile.x = minX;
    projectile.vx = Math.abs(projectile.vx) * game.physics.wallRestitution;
  } else if (projectile.x >= maxX) {
    projectile.x = maxX;
    projectile.vx = -Math.abs(projectile.vx) * game.physics.wallRestitution;
  }

  if (projectile.y <= minY) {
    projectile.y = minY;
    projectile.vy = Math.abs(projectile.vy) * game.physics.wallRestitution;
  }
}

function circleIntersectsRect(circleX, circleY, circleR, rectX, rectY, rectW, rectH) {
  const closestX = Math.max(rectX, Math.min(circleX, rectX + rectW));
  const closestY = Math.max(rectY, Math.min(circleY, rectY + rectH));
  const dx = circleX - closestX;
  const dy = circleY - closestY;
  return dx * dx + dy * dy < circleR * circleR;
}

function applyPegHit(peg) {
  if (peg.touchedThisShot) return;
  peg.touchedThisShot = true;

  let basePoints = 0;
  if (peg.type === "objective") {
    basePoints = SCORE.GOLDEN_BERRY;
    addFeverCharge(game.fever.chargePerBerry);
  } else if (peg.type === "mushroom") {
    game.shotMultiplier += 1;
  } else if (peg.type === "rock") {
    basePoints = 0;
  } else {
    basePoints = SCORE.NORMAL_FLOWER;
  }

  const gained = basePoints * game.shotMultiplier;
  game.currentShotScore += gained;
  game.score += gained;
  addPegPopup(peg, gained);
}

function addFeverCharge(amount) {
  if (game.fever.active) return;
  game.fever.charge = Math.min(game.fever.maxCharge, game.fever.charge + amount);
  if (game.fever.charge >= game.fever.maxCharge) {
    game.fever.active = true;
    game.basketDisabled = true;
    console.log("Fever activado");
  }
  syncFeverUI();
}

function syncFeverUI() {
  if (!feverFill || !feverZonesEl) return;
  const percent = game.fever.active ? 100 : Math.max(0, Math.min(100, game.fever.charge));
  feverFill.style.width = `${percent}%`;
  feverZonesEl.classList.toggle("is-active", game.fever.active);
}

function syncShotsUI() {
  if (shotsLabelEl) {
    shotsLabelEl.textContent = `Shots: ${Math.max(0, game.seedsLeft)}`;
  }
  if (!shotDotEls.length) return;
  const maxDots = shotDotEls.length;
  const filled = Math.max(0, Math.min(game.seedsLeft, maxDots));
  shotDotEls.forEach((dotEl, index) => {
    const isFilled = index < filled;
    dotEl.classList.toggle("is-empty", !isFilled);
  });
}

function addPegPopup(peg, gained) {
  let label = "";
  if (peg.type === "mushroom") {
    label = `x${game.shotMultiplier}`;
  } else if (gained > 0) {
    label = `+${gained}`;
  } else {
    label = "0";
  }

  game.pegPopups.push({
    x: peg.x + peg.radius + 10,
    y: peg.y - peg.radius - 4,
    text: label,
    life: 1.2,
    maxLife: 1.2,
  });
}

function addTextPopup(x, y, text) {
  game.pegPopups.push({
    x,
    y,
    text,
    life: 1.2,
    maxLife: 1.2,
  });
}

function resolvePegCollisions(projectile) {
  game.pegs.forEach((peg) => {
    const dx = projectile.x - peg.x;
    const dy = projectile.y - peg.y;
    const distance = Math.hypot(dx, dy) || 0.0001;
    const minDistance = projectile.radius + peg.radius;
    if (distance >= minDistance) return;

    applyPegHit(peg);

    const nx = dx / distance;
    const ny = dy / distance;
    const overlap = minDistance - distance;

    projectile.x += nx * overlap;
    projectile.y += ny * overlap;

    const dot = projectile.vx * nx + projectile.vy * ny;
    projectile.vx = (projectile.vx - 2 * dot * nx) * game.physics.pegRestitution;
    projectile.vy = (projectile.vy - 2 * dot * ny) * game.physics.pegRestitution;
  });
}

function resolveMovingLogCollisions(projectile) {
  game.movingLogs.forEach((log) => {
    const left = log.x - log.width / 2;
    const top = log.y - log.height / 2;
    if (!circleIntersectsRect(projectile.x, projectile.y, projectile.radius, left, top, log.width, log.height)) {
      return;
    }

    if (projectile.y < log.y) {
      projectile.y = top - projectile.radius;
      projectile.vy = -Math.abs(projectile.vy) * game.physics.wallRestitution;
    } else {
      projectile.y = top + log.height + projectile.radius;
      projectile.vy = Math.abs(projectile.vy) * game.physics.wallRestitution;
    }
  });
}

function applyBushDrag(projectile) {
  game.bushes.forEach((bush) => {
    const left = bush.x - bush.width / 2;
    const top = bush.y - bush.height / 2;
    if (!circleIntersectsRect(projectile.x, projectile.y, projectile.radius, left, top, bush.width, bush.height)) {
      return;
    }
    projectile.vx *= game.physics.bushDrag;
    projectile.vy *= game.physics.bushDrag;
  });
}

function isProjectileInBasket(projectile) {
  if (game.basketDisabled) return false;
  if (game.fever.active) return false;
  if (!game.basket) return false;
  const b = game.basket;
  const left = b.x - b.width / 2;
  const right = b.x + b.width / 2;
  const top = b.y - b.height / 2;
  const bottom = b.y + b.height / 2;
  return (
    projectile.x + projectile.radius > left &&
    projectile.x - projectile.radius < right &&
    projectile.y + projectile.radius > top &&
    projectile.y - projectile.radius < bottom
  );
}

function getFeverZoneHit(projectile) {
  if (!game.fever.active) return -1;
  const zoneTop = canvas.height - 70;
  if (projectile.y + projectile.radius < zoneTop) return -1;
  const zoneWidth = canvas.width / game.fever.zones.length;
  const idx = Math.floor(projectile.x / zoneWidth);
  if (idx < 0 || idx >= game.fever.zones.length) return -1;
  return idx;
}

function resolveEndOfShot(caughtByBasket, feverBonus = 0) {
  game.pegs = game.pegs.filter((peg) => peg.type === "rock" || !peg.touchedThisShot);
  game.pegs.forEach((peg) => {
    peg.touchedThisShot = false;
  });
  game.berriesLeft = game.pegs.filter((peg) => peg.type === "objective").length;
  if (!caughtByBasket) {
    game.seedsLeft = Math.max(0, game.seedsLeft - 1);
  } else {
    game.score += SCORE.BASKET_BONUS;
    if (game.basket) {
      addTextPopup(game.basket.x + game.basket.width / 2 + 12, game.basket.y - 14, "free shot");
    }
  }
  if (feverBonus > 0) {
    game.score += feverBonus;
    game.fever.active = false;
    game.fever.charge = 0;
    game.basketDisabled = false;
    triggerFeverZoneHighlight();
    syncFeverUI();
  }

  game.shotMultiplier = 1;
  game.currentShotScore = 0;
  game.seedsLeft = Math.max(0, game.seedsLeft);
  syncShotsUI();
  checkWinLose();
  if (game.currentState !== GameState.PLAYING) return;
  game.projectile = createProjectile();
}

function resolveOutOfBounds(projectile) {
  if (projectile.y - projectile.radius <= canvas.height) return;
  resolveEndOfShot(false);
}

function updateMovingLogs(deltaSec) {
  game.movingLogs.forEach((log) => {
    log.x += log.dir * log.speed * deltaSec;
    if (log.x <= log.minX) {
      log.x = log.minX;
      log.dir = 1;
    } else if (log.x >= log.maxX) {
      log.x = log.maxX;
      log.dir = -1;
    }
  });
}

function updateBasket(deltaSec) {
  if (game.basketDisabled) return;
  if (!game.basket) return;
  const b = game.basket;
  b.x += b.dir * b.speed * deltaSec;
  const minX = b.width / 2;
  const maxX = canvas.width - b.width / 2;
  if (b.x <= minX) {
    b.x = minX;
    b.dir = 1;
  } else if (b.x >= maxX) {
    b.x = maxX;
    b.dir = -1;
  }
}

function triggerFeverZoneHighlight() {
  if (!feverSlotEls.length) return;
  feverSlotEls.forEach((el, index) => {
    el.classList.toggle("is-hit", index === game.fever.highlightedZone);
  });
}

function updateFeverHighlight(deltaSec) {
  if (game.fever.highlightTimer <= 0) return;
  game.fever.highlightTimer -= deltaSec;
  if (game.fever.highlightTimer <= 0) {
    game.fever.highlightedZone = -1;
    triggerFeverZoneHighlight();
  }
}

function updatePegPopups(deltaSec) {
  game.pegPopups = game.pegPopups
    .map((popup) => ({
      ...popup,
      y: popup.y - 28 * deltaSec,
      life: popup.life - deltaSec,
    }))
    .filter((popup) => popup.life > 0);
}

function updatePhysics(deltaSec) {
  updatePegPopups(deltaSec);
  updateFeverHighlight(deltaSec);
  updateMovingLogs(deltaSec);
  updateBasket(deltaSec);

  const projectile = game.projectile;
  if (!projectile || !projectile.isLaunched) return;

  projectile.vy += game.physics.gravity * deltaSec;
  projectile.x += projectile.vx * deltaSec;
  projectile.y += projectile.vy * deltaSec;

  resolveWallBounce(projectile);
  resolvePegCollisions(projectile);
  resolveMovingLogCollisions(projectile);
  applyBushDrag(projectile);

  if (isProjectileInBasket(projectile)) {
    resolveEndOfShot(true);
    return;
  }

  const feverZoneHit = getFeverZoneHit(projectile);
  if (feverZoneHit >= 0) {
    game.fever.highlightedZone = feverZoneHit;
    game.fever.highlightTimer = 0.28;
    const feverBonus = game.fever.zones[feverZoneHit];
    addPegPopup(
      { x: projectile.x, y: projectile.y, radius: 0, type: "objective" },
      feverBonus
    );
    resolveEndOfShot(false, feverBonus);
    return;
  }

  resolveOutOfBounds(projectile);
}

function gameLoop(frameMs) {
  const deltaSec = Math.min((frameMs - game.lastFrameMs) / 1000 || 0, 0.033);
  game.lastFrameMs = frameMs;

  if (game.currentState === GameState.PLAYING) {
    updatePhysics(deltaSec);
  }

  renderGameState();
  window.requestAnimationFrame(gameLoop);
}

function initUIEvents() {
  btnPlay.addEventListener("click", startGame);
  btnSettings.addEventListener("click", () => showScreen("settings"));
  btnExit.addEventListener("click", exitGame);
  btnBackMenu.addEventListener("click", goToMenu);
  btnBackFromLevel.addEventListener("click", goToMenu);
  btnRestartLevel.addEventListener("click", startGame);

  musicToggle.addEventListener("change", (event) => {
    uiState.musicEnabled = event.target.checked;
  });

  sfxToggle.addEventListener("change", (event) => {
    uiState.sfxEnabled = event.target.checked;
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (game.currentState !== GameState.PLAYING) return;
    if (!game.projectile || game.projectile.isLaunched) return;
    const target = toCanvasCoords(event);
    game.aiming.active = true;
    game.aiming.pointerX = target.x;
    game.aiming.pointerY = target.y;
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!game.aiming.active) return;
    const target = toCanvasCoords(event);
    game.aiming.pointerX = target.x;
    game.aiming.pointerY = target.y;
  });

  canvas.addEventListener("pointerup", (event) => {
    if (!game.aiming.active) return;
    const target = toCanvasCoords(event);
    launchProjectile(target.x, target.y);
  });

  canvas.addEventListener("pointercancel", () => {
    game.aiming.active = false;
  });
}

function initGame() {
  resetRun();
  initUIEvents();
  setGameState(GameState.START);
  checkWinLose();
  game.lastFrameMs = performance.now();
  syncFeverUI();
  syncShotsUI();
  window.requestAnimationFrame(gameLoop);
}

initGame();
