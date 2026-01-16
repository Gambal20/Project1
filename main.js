const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const oreCount = document.getElementById("ore-count");
const plateCount = document.getElementById("plate-count");
const gearCount = document.getElementById("gear-count");
const buttons = document.querySelectorAll(".build-btn");

const gridSize = 20;
const tileSize = canvas.width / gridSize;

const costs = {
  miner: { ore: 5 },
  furnace: { ore: 5 },
  assembler: { plate: 4 },
};

const recipes = {
  miner: { time: 1000, output: { ore: 1 } },
  furnace: { time: 2000, input: { ore: 2 }, output: { plate: 1 } },
  assembler: { time: 3000, input: { plate: 2 }, output: { gear: 1 } },
};

const stockpile = { ore: 30, plate: 0, gear: 0 };

const oreTiles = new Set();
const buildings = new Map();

let selectedBuild = "miner";
let lastTick = performance.now();

function seedOre() {
  const total = 45;
  while (oreTiles.size < total) {
    const x = Math.floor(Math.random() * gridSize);
    const y = Math.floor(Math.random() * gridSize);
    oreTiles.add(`${x},${y}`);
  }
}

function setSelectedBuild(type) {
  selectedBuild = type;
  buttons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.build === type);
  });
}

function canAfford(cost) {
  if (!cost) return true;
  return Object.entries(cost).every(([key, amount]) => stockpile[key] >= amount);
}

function spend(cost) {
  if (!cost) return;
  Object.entries(cost).forEach(([key, amount]) => {
    stockpile[key] -= amount;
  });
}

function refund(type) {
  const cost = costs[type];
  if (!cost) return;
  Object.entries(cost).forEach(([key, amount]) => {
    stockpile[key] += Math.floor(amount / 2);
  });
}

function placeBuilding(x, y) {
  const key = `${x},${y}`;

  if (selectedBuild === "erase") {
    const existing = buildings.get(key);
    if (existing) {
      refund(existing.type);
      buildings.delete(key);
    }
    return;
  }

  if (buildings.has(key)) return;

  if (selectedBuild === "miner" && !oreTiles.has(key)) {
    return;
  }

  const cost = costs[selectedBuild];
  if (!canAfford(cost)) return;

  spend(cost);
  buildings.set(key, { type: selectedBuild, progress: 0 });
}

function updateStockpileUI() {
  oreCount.textContent = stockpile.ore;
  plateCount.textContent = stockpile.plate;
  gearCount.textContent = stockpile.gear;
}

function processBuilding(building, delta) {
  const recipe = recipes[building.type];
  if (!recipe) return;

  building.progress += delta;
  while (building.progress >= recipe.time) {
    const canCraft = !recipe.input || Object.entries(recipe.input).every(
      ([key, amount]) => stockpile[key] >= amount
    );

    if (!canCraft) {
      building.progress = recipe.time;
      break;
    }

    if (recipe.input) {
      Object.entries(recipe.input).forEach(([key, amount]) => {
        stockpile[key] -= amount;
      });
    }

    Object.entries(recipe.output).forEach(([key, amount]) => {
      stockpile[key] += amount;
    });

    building.progress -= recipe.time;
  }
}

function tick(time) {
  const delta = time - lastTick;
  lastTick = time;

  buildings.forEach((building) => processBuilding(building, delta));
  updateStockpileUI();
  draw();

  requestAnimationFrame(tick);
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i <= gridSize; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tileSize, 0);
    ctx.lineTo(i * tileSize, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * tileSize);
    ctx.lineTo(canvas.width, i * tileSize);
    ctx.stroke();
  }
}

function drawOre() {
  oreTiles.forEach((key) => {
    const [x, y] = key.split(",").map(Number);
    ctx.fillStyle = "#a97142";
    ctx.fillRect(
      x * tileSize + 2,
      y * tileSize + 2,
      tileSize - 4,
      tileSize - 4
    );
  });
}

function drawBuildings() {
  buildings.forEach((building, key) => {
    const [x, y] = key.split(",").map(Number);
    const colors = {
      miner: "#4fc3f7",
      furnace: "#f9a825",
      assembler: "#66bb6a",
    };

    ctx.fillStyle = colors[building.type] || "#ffffff";
    ctx.fillRect(
      x * tileSize + 4,
      y * tileSize + 4,
      tileSize - 8,
      tileSize - 8
    );

    const recipe = recipes[building.type];
    if (!recipe) return;

    const progress = Math.min(building.progress / recipe.time, 1);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(
      x * tileSize + 4,
      y * tileSize + 4,
      tileSize - 8,
      tileSize - 8
    );
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(
      x * tileSize + 4,
      y * tileSize + 4 + (tileSize - 8) * (1 - progress),
      tileSize - 8,
      (tileSize - 8) * progress
    );
  });
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawOre();
  drawBuildings();
  drawGrid();
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / tileSize);
  const y = Math.floor((event.clientY - rect.top) / tileSize);

  if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return;

  placeBuilding(x, y);
  updateStockpileUI();
  draw();
});

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    setSelectedBuild(button.dataset.build);
  });
});

seedOre();
setSelectedBuild("miner");
updateStockpileUI();
draw();
requestAnimationFrame(tick);
