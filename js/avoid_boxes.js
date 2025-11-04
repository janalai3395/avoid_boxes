// ========================================
// Avoid Boxes - 개선 버전 (유령+아이템 모드 동시지원, 무적 점멸)
// ========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuScreen = document.getElementById("menuScreen");
const resultScreen = document.getElementById("resultScreen");
const gameContainer = document.getElementById("gameContainer");

const difficultyBtns = document.querySelectorAll("[data-diff]");
const modeBtns = document.querySelectorAll("[data-mode]");
const modeChecks = document.querySelectorAll(".modeCheck"); // 체크박스용
const startBtn = document.getElementById("startBtn");
const backToMenuBtn = document.getElementById("backToMenu");
const resultTime = document.getElementById("resultTime");

canvas.width = 800;
canvas.height = 500;

let mode = null;
let difficulty = null;
let selectedModes = []; // 다중 모드 저장
let gameOver = false;
let countdown = 3;
let startTime = 0;
let elapsedTime = 0;
let frameCount = 0;

const HALF = canvas.width / 2;
const HEIGHT = canvas.height;
const WIDTH = canvas.width;

const difficultySettings = {
  Easy: { obstacleSpeed: [1.5, 2.5], spawnRate: 45 },
  Normal: { obstacleSpeed: [2, 3.5], spawnRate: 30 },
  Hard: { obstacleSpeed: [3, 5], spawnRate: 20 },
};

let player1 = { x: HALF / 2 - 20, y: HEIGHT - 40, width: 40, height: 20, color: "blue", speed: 6, alive: true, blink: false };
let player2 = { x: HALF + HALF / 2 - 20, y: HEIGHT - 40, width: 40, height: 20, color: "red", speed: 6, alive: true, blink: false };
let obstacles = { left: [], right: [] };
let items = [];

let isInvincible1 = false;
let isInvincible2 = false;

let keys = { a: false, d: false, ArrowLeft: false, ArrowRight: false };
document.addEventListener("keydown", e => { if (e.key in keys) keys[e.key] = true; });
document.addEventListener("keyup", e => { if (e.key in keys) keys[e.key] = false; });

// ========== 메뉴 초기화 ==========
menuScreen.classList.add("active");

function highlight(btnList, clicked) {
  btnList.forEach(b => b.style.backgroundColor = "#ddd");
  clicked.style.backgroundColor = "#7fffd4";
}

difficultyBtns.forEach(btn => btn.addEventListener("click", () => {
  difficulty = btn.dataset.diff;
  highlight(difficultyBtns, btn);
}));

modeBtns.forEach(btn => btn.addEventListener("click", () => {
  mode = btn.dataset.mode;
  highlight(modeBtns, btn);
}));

startBtn.addEventListener("click", () => {
  if (!difficulty || !mode) {
    alert("난이도와 플레이어 수를 선택하세요!");
    return;
  }

  // ✅ 체크된 모드 저장
  selectedModes = Array.from(modeChecks)
    .filter(c => c.checked)
    .map(c => c.value);

  startCountdown();
});

backToMenuBtn.addEventListener("click", () => {
  document.body.classList.remove("game-started");
  resultScreen.classList.remove("active");
  menuScreen.classList.add("active");
  difficulty = mode = null;
  selectedModes = [];
  player1.alive = player2.alive = true;
  obstacles.left = [];
  obstacles.right = [];
  items = [];
  isInvincible1 = isInvincible2 = false;
  [...difficultyBtns, ...modeBtns].forEach(btn => btn.style.backgroundColor = "#ddd");
  modeChecks.forEach(c => (c.checked = false));
});

// ========================================
// 카운트다운 & 게임 시작
// ========================================
function startCountdown() {
  menuScreen.classList.remove("active");
  gameContainer.classList.add("active");
  countdown = 3;

  const interval = setInterval(() => {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "white";
    ctx.font = "60px Arial";
    ctx.textAlign = "center";
    ctx.fillText(countdown > 0 ? countdown : "START!", WIDTH / 2, HEIGHT / 2);
    countdown--;
    if (countdown < 0) {
      clearInterval(interval);
      startGame();
    }
  }, 1000);
}

function startGame() {
  document.body.classList.add("game-started");
  gameOver = false;
  startTime = Date.now();
  frameCount = 0;
  player1.alive = true;
  player2.alive = true;
  obstacles.left = [];
  obstacles.right = [];
  items = [];
  isInvincible1 = isInvincible2 = false;
  update();
}

// ========================================
// 게임 로직
// ========================================
function getRandomColor() {
  const r = Math.floor(Math.random() * 156) + 100;
  const g = Math.floor(Math.random() * 156) + 100;
  const b = Math.floor(Math.random() * 156) + 100;
  return `rgb(${r},${g},${b})`;
}

function generateObstacle(zone) {
  const [min, max] = difficultySettings[difficulty].obstacleSpeed;
  const speed = min + Math.random() * (max - min);
  const x = zone === "left" ? Math.random() * (HALF - 40) : HALF + Math.random() * (HALF - 40);
  obstacles[zone].push({ x, y: 0, width: 40, height: 20, speed, color: getRandomColor() });
}

// 아이템 생성
function generateItem() {
  if (!selectedModes.includes("Item") || Math.random() > 0.05) return;

  let spawnSide = "left";
  if (mode === "2P") {
    if (!player1.alive && player2.alive) spawnSide = "right";
    else if (!player2.alive && player1.alive) spawnSide = "left";
    else spawnSide = Math.random() < 0.5 ? "left" : "right";
  }

  const x = spawnSide === "left"
    ? Math.random() * (HALF - 20)
    : HALF + Math.random() * (HALF - 20);
  items.push({ x, y: 0, width: 20, height: 20, color: "gold", side: spawnSide });
}

function movePlayers() {
  if (keys.a) player1.x -= player1.speed;
  if (keys.d) player1.x += player1.speed;
  if (keys.ArrowLeft) player2.x -= player2.speed;
  if (keys.ArrowRight) player2.x += player2.speed;

  if (player1.x < 0) player1.x = 0;
  if (player1.x + player1.width > HALF) player1.x = HALF - player1.width;
  if (player2.x < HALF) player2.x = HALF;
  if (player2.x + player2.width > WIDTH) player2.x = WIDTH - player2.width;
}

function drawHUD() {
  elapsedTime = ((Date.now() - startTime) / 1000).toFixed(1);
  ctx.fillStyle = "#e8f4ff"; ctx.fillRect(0, 0, HALF, HEIGHT);
  ctx.fillStyle = "#ffe8e8"; ctx.fillRect(HALF, 0, HALF, HEIGHT);
  ctx.strokeStyle = "black"; ctx.beginPath(); ctx.moveTo(HALF, 0); ctx.lineTo(HALF, HEIGHT); ctx.stroke();
  ctx.fillStyle = "black"; ctx.font = "20px Arial"; ctx.textAlign = "center";

  // ✅ null 방지: 선택된 모드 표시
  const modeText = selectedModes.length > 0 ? selectedModes.join(", ") : "Normal";
  ctx.fillText(`시간: ${elapsedTime}초`, WIDTH / 2, 30);
  ctx.fillText(`모드: ${modeText}`, WIDTH / 2, 60);
  ctx.fillText(`난이도: ${difficulty}`, WIDTH / 2, 90);
}

function drawPlayers() {
  if (player1.alive) {
    ctx.fillStyle = isInvincible1
      ? (player1.blink ? "aqua" : "white")
      : player1.color;
    ctx.fillRect(player1.x, player1.y, player1.width, player1.height);
  }
  if (mode === "2P" && player2.alive) {
    ctx.fillStyle = isInvincible2
      ? (player2.blink ? "aqua" : "white")
      : player2.color;
    ctx.fillRect(player2.x, player2.y, player2.width, player2.height);
  }
}

function drawObstacles(zone) {
  obstacles[zone].forEach(ob => {
    if (selectedModes.includes("Ghost") && ob.y > HEIGHT / 2)
      ctx.globalAlpha = 0.1;
    else
      ctx.globalAlpha = 1;
    ctx.fillStyle = ob.color;
    ctx.fillRect(ob.x, ob.y, ob.width, ob.height);
    ctx.globalAlpha = 1;
    ob.y += ob.speed;
  });
  obstacles[zone] = obstacles[zone].filter(ob => ob.y < HEIGHT);
}

function drawItems() {
  items.forEach(it => {
    ctx.fillStyle = it.color;
    ctx.beginPath();
    ctx.arc(it.x + 10, it.y + 10, 10, 0, Math.PI * 2);
    ctx.fill();
    it.y += 2.5;
  });
  items = items.filter(it => it.y < HEIGHT);
}

function checkCollision(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
         a.y < b.y + b.height && a.y + a.height > b.y;
}

function update() {
  if (gameOver) return;

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawHUD();
  movePlayers();
  drawPlayers();
  drawObstacles("left");
  if (mode === "2P") drawObstacles("right");
  drawItems();

  if (!isInvincible1)
    obstacles.left.forEach(ob => { if (player1.alive && checkCollision(player1, ob)) player1.alive = false; });
  if (mode === "2P" && !isInvincible2)
    obstacles.right.forEach(ob => { if (player2.alive && checkCollision(player2, ob)) player2.alive = false; });

  items.forEach(it => {
    if (checkCollision(player1, it) && player1.alive) {
      items = items.filter(x => x !== it);
      activateInvincible(1);
    }
    if (mode === "2P" && checkCollision(player2, it) && player2.alive) {
      items = items.filter(x => x !== it);
      activateInvincible(2);
    }
  });

  if ((mode === "1P" && !player1.alive) || (mode === "2P" && !player1.alive && !player2.alive)) {
    showResult();
    return;
  }

  frameCount++;
  const rate = difficultySettings[difficulty].spawnRate;
  if (frameCount % rate === 0) {
    generateObstacle("left");
    if (mode === "2P") generateObstacle("right");
    generateItem();
  }

  requestAnimationFrame(update);
}

// ========================================
// 무적 (3초 + 마지막 1초는 빠른 깜빡임)
// ========================================
function activateInvincible(p) {
  const player = p === 1 ? player1 : player2;
  if (p === 1) isInvincible1 = true;
  else isInvincible2 = true;

  // 기본 깜빡임 (0~2초)
  let blinkSpeed = 300;
  player.blink = false;
  const blinkInterval = setInterval(() => {
    player.blink = !player.blink;
  }, blinkSpeed);

  // 2초 후부터 빠르게 깜빡이기 (2~3초)
  setTimeout(() => {
    clearInterval(blinkInterval);
    const fastBlink = setInterval(() => {
      player.blink = !player.blink;
    }, 100); // 빠른 깜빡임
    setTimeout(() => {
      clearInterval(fastBlink);
      player.blink = false;
      if (p === 1) isInvincible1 = false;
      else isInvincible2 = false;
    }, 1000);
  }, 2000);
}

// ========================================
function showResult() {
  gameOver = true;
  document.body.classList.remove("game-started");
  gameContainer.classList.remove("active");
  resultScreen.classList.add("active");
  resultTime.textContent = `생존 시간: ${elapsedTime}초`;
}
