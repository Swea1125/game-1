const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hpElement = document.getElementById("hpValue");
const scoreElement = document.getElementById("scoreValue");
const levelElement = document.getElementById("levelValue");
const timerElement = document.getElementById("timerValue");
const relicStatusElement = document.getElementById("relicStatus");
const progressValueElement = document.getElementById("progressValue");
const progressBarFillElement = document.getElementById("progressBarFill");

const tutorialOverlay = document.getElementById("tutorialOverlay");
const startExploreBtn = document.getElementById("startExploreBtn");
const tutorialBtn = document.getElementById("tutorialBtn");
const soundBtn = document.getElementById("soundBtn");
const hudRestartBtn = document.getElementById("hudRestartBtn");

const endOverlay = document.getElementById("endOverlay");
const endTitle = document.getElementById("endTitle");
const endSubtitle = document.getElementById("endSubtitle");
const endScoreSummary = document.getElementById("endScoreSummary");
const restartBtn = document.getElementById("restartBtn");

// Logical canvas dimensions
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

// Playable arena boundaries
const ARENA_BOUNDS = {
    left: 16,
    right: GAME_WIDTH - 16,
    top: 48,
    bottom: GAME_HEIGHT - 12,
};

// Deterministic PRNG for consistent desert layout
function createRng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function moveToward(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
}

function roundRectPath(c, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + radius, y);
    c.lineTo(x + w - radius, y);
    c.quadraticCurveTo(x + w, y, x + w, y + radius);
    c.lineTo(x + w, y + h - radius);
    c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    c.lineTo(x + radius, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - radius);
    c.lineTo(x, y + radius);
    c.quadraticCurveTo(x, y, x + radius, y);
    c.closePath();
}

function rectsOverlap(ax, ay, aw, ah, b) {
    return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

// ---------------------------------------------------------------------------
// Game State & Audio
// ---------------------------------------------------------------------------

const MAX_LEVEL = 2;
let currentLevel = 1;
let timeRemaining = 180;
let gameEnded = false;
let cluesDiscoveredCount = 0;

const gameState = {
    score: 0,
    hp: 100,
    isRunning: false, // Paused while welcome guide is open
    time: 0,
};

// Desert-themed Web Audio API music & sound effects
const desertAudio = {
    ctx: null,
    muted: false,
    musicTimer: null,
    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => { });
        }
        return this.ctx;
    },
    playTone(freq, duration = 0.25, type = "triangle", volume = 0.08, delay = 0) {
        if (this.muted) return;
        const c = this.ensureContext();
        if (!c) return;
        const now = c.currentTime + delay;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + duration + 0.03);
    },
    startMusic() {
        if (this.musicTimer || this.muted) return;
        const c = this.ensureContext();
        if (!c) return;
        const scale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 587.33];
        let step = 0;
        this.musicTimer = setInterval(() => {
            if (this.muted || !gameState.isRunning) return;
            const note = scale[(step * 3 + (step % 2)) % scale.length];
            this.playTone(note, 0.9, "sine", 0.035);
            if (step % 4 === 0) {
                this.playTone(146.83, 1.8, "triangle", 0.025);
            }
            step += 1;
        }, 720);
    },
    stopMusic() {
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
    },
    toggleMute() {
        this.muted = !this.muted;
        if (this.muted) this.stopMusic();
        else this.startMusic();
        return this.muted;
    },
    playClue() {
        this.playTone(587.33, 0.2, "sine", 0.07);
        this.playTone(739.99, 0.35, "sine", 0.07, 0.1);
    },
    playRelic() {
        this.playTone(587.33, 0.18, "triangle", 0.09);
        this.playTone(739.99, 0.22, "triangle", 0.09, 0.09);
        this.playTone(880.0, 0.45, "sine", 0.1, 0.18);
    },
    playShift() {
        this.playTone(196.0, 0.55, "sine", 0.045);
    },
    playVictory() {
        this.playTone(587.33, 0.25, "triangle", 0.1, 0);
        this.playTone(739.99, 0.25, "triangle", 0.1, 0.14);
        this.playTone(880.0, 0.3, "triangle", 0.1, 0.28);
        this.playTone(1174.66, 0.6, "sine", 0.12, 0.42);
    },
    playFail() {
        this.playTone(293.66, 0.35, "sawtooth", 0.05, 0);
        this.playTone(261.63, 0.5, "sawtooth", 0.05, 0.25);
    },
};

// ---------------------------------------------------------------------------
// Player & Input
// ---------------------------------------------------------------------------

const PLAYER_START = { x: 466, y: 486, facing: "up" };

const player = {
    x: PLAYER_START.x,
    y: PLAYER_START.y,
    width: 24,
    height: 16,
    vx: 0,
    vy: 0,
    speed: 215,
    accel: 1650,
    friction: 1850,
    facing: PLAYER_START.facing,
    isMoving: false,
    walkPhase: 0,
    idlePhase: 0,
    blinkTimer: 2.8,
    isBlinking: false,
    stepTimer: 0,
};

function resetPlayerToStart() {
    player.x = PLAYER_START.x;
    player.y = PLAYER_START.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = PLAYER_START.facing;
    player.isMoving = false;
    player.walkPhase = 0;
    player.idlePhase = 0;
}

const footDust = [];
const keys = new Set();

window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
    }
    keys.add(key);
    desertAudio.startMusic();
    if (key === "r" && !event.ctrlKey && !event.metaKey) {
        restartGame();
    }
});

window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => keys.clear());
window.addEventListener("pointerdown", () => desertAudio.startMusic(), { once: true });

// ---------------------------------------------------------------------------
// World Objects, Shifting Sands, Mechanisms & Collectibles
// ---------------------------------------------------------------------------

const solids = [];
const renderables = [];
const braziers = [];
const windTufts = [];

const dustRng = createRng(90210);
const dustMotes = Array.from({ length: 42 }, () => ({
    x: dustRng() * GAME_WIDTH,
    y: dustRng() * GAME_HEIGHT,
    r: 1 + dustRng() * 2.1,
    vx: 18 + dustRng() * 26,
    vy: 4 + dustRng() * 9,
    alpha: 0.16 + dustRng() * 0.28,
    phase: dustRng() * Math.PI * 2,
}));

const SHIFT_INTERVAL = 7.5;
let sandShiftTimer = SHIFT_INTERVAL;
let sandPhase = 0;
let shiftBannerTimer = 0;
let bannerMessage = "The desert sands shift...";
const shiftParticles = [];

const shiftingSandPaths = [
    { name: "West Shrine", x: 242, y: 292, w: 64, h: 48, level: 0, target: 0, activePhases: [2] },
    { name: "Center Approach", x: 444, y: 196, w: 72, h: 42, level: 0, target: 0, activePhases: [1] },
    { name: "East Oasis", x: 640, y: 296, w: 64, h: 48, level: 1, target: 1, activePhases: [0] },
];

const movingBlocks = [
    { x: 216, y: 244, w: 32, h: 28, minX: 200, maxX: 292, speed: 58, baseSpeed: 58, dir: 1, linkedPathIndex: 0 },
    { x: 700, y: 244, w: 32, h: 28, minX: 648, maxX: 740, speed: 58, baseSpeed: 58, dir: -1, linkedPathIndex: 2 },
];

const slidingBarriers = [
    { x: 452, y: 224, w: 56, h: 16, baseX: 452, offset: 0, phase: 0, linkedPathIndex: 1 },
];

const rotatingMechanisms = [
    { cx: 336, cy: 316, radius: 34, angle: 0, speed: 1.4, baseSpeed: 1.4, linkedPathIndex: 0 },
    { cx: 624, cy: 316, radius: 34, angle: 1.5, speed: -1.4, baseSpeed: -1.4, linkedPathIndex: 2 },
];

const hiddenPassage = { x: 696, y: 120, w: 58, h: 28, open: false, openProgress: 0 };

const routeWaystones = [
    { name: "West Shrine", pathIndex: 0, x: 196, y: 244, discovered: false, pulse: 0 },
    { name: "Sun Temple", pathIndex: 1, x: 480, y: 158, discovered: false, pulse: 1.4 },
    { name: "Oasis Shore", pathIndex: 2, x: 710, y: 344, discovered: false, pulse: 2.8 },
];

const ancientInscriptions = [
    { x: 480, y: 316, symbol: "sun", discovered: false, hint: "“When the center wind parts, climb the steps to the Sun Temple.”" },
    { x: 244, y: 172, symbol: "obelisk", discovered: false, hint: "“Follow the western stones when the sanddrift subsides.”" },
    { x: 610, y: 318, symbol: "wave", discovered: false, hint: "“Where palm shadows touch turquoise water, a relic sleeps.”" },
];

const hiddenRelic = {
    x: 118,
    y: 150,
    revealed: false,
    collected: false,
    revealProgress: 0,
    bannerTimer: 0,
    burstParticles: [],
    ringRadius: 0,
    ringAlpha: 0,
};

// ---------------------------------------------------------------------------
// Static Desert Terrain (Offscreen Canvas)
// ---------------------------------------------------------------------------

const bgCanvas = document.createElement("canvas");
bgCanvas.width = GAME_WIDTH;
bgCanvas.height = GAME_HEIGHT;
const bgCtx = bgCanvas.getContext("2d");

function drawOasisPool(c, cx, cy) {
    c.save();
    c.translate(cx, cy);
    c.scale(1.38, 0.78);
    const damp = c.createRadialGradient(0, 0, 34, 0, 0, 74);
    damp.addColorStop(0, "rgba(120, 78, 34, 0.65)");
    damp.addColorStop(0.68, "rgba(155, 102, 42, 0.35)");
    damp.addColorStop(1, "rgba(155, 102, 42, 0)");
    c.fillStyle = damp;
    c.beginPath();
    c.arc(0, 0, 74, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = "rgba(86, 128, 62, 0.55)";
    c.beginPath();
    c.arc(0, 0, 56, 0, Math.PI * 2);
    c.fill();

    const water = c.createRadialGradient(-8, -10, 6, 0, 0, 48);
    water.addColorStop(0, "#5ad7c9");
    water.addColorStop(0.6, "#2c9e9a");
    water.addColorStop(1, "#1e6f72");
    c.fillStyle = water;
    c.beginPath();
    c.arc(0, 0, 46, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = "rgba(225, 250, 245, 0.5)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 41, -0.5, 2.2);
    c.stroke();
    c.restore();
}

function drawFlagstone(c, x, y, w, h, angle, rng) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = "rgba(105, 62, 24, 0.38)";
    roundRectPath(c, -w / 2 + 2, -h / 2 + 3, w, h, 5);
    c.fill();
    const shade = Math.floor(rng() * 18);
    c.fillStyle = `rgb(${212 - shade}, ${180 - shade}, ${132 - shade})`;
    roundRectPath(c, -w / 2, -h / 2, w, h, 5);
    c.fill();
    c.strokeStyle = "rgba(116, 74, 38, 0.45)";
    c.lineWidth = 1;
    c.stroke();
    c.restore();
}

function drawStoneTrail(c, points, rng, spacing = 34, jitter = 12) {
    c.save();
    c.beginPath();
    c.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
    c.strokeStyle = "rgba(176, 118, 52, 0.42)";
    c.lineWidth = 54;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke();
    c.restore();

    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const steps = Math.max(1, Math.floor(Math.hypot(dx, dy) / spacing));
        for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            drawFlagstone(
                c,
                a.x + dx * t + (rng() - 0.5) * jitter,
                a.y + dy * t + (rng() - 0.5) * jitter,
                22 + rng() * 14,
                15 + rng() * 10,
                (rng() - 0.5) * 0.4,
                rng
            );
        }
    }
}

function drawCentralCourtyard(c, cx, cy, rng) {
    c.save();
    c.translate(cx, cy);
    c.scale(1.25, 0.78);
    const plazaGrad = c.createRadialGradient(-18, -18, 10, 0, 0, 84);
    plazaGrad.addColorStop(0, "#dfbe89");
    plazaGrad.addColorStop(0.75, "#c9a06a");
    plazaGrad.addColorStop(1, "#a77c48");
    c.fillStyle = plazaGrad;
    c.beginPath();
    c.arc(0, 0, 82, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#8a5f32";
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = "rgba(52, 178, 168, 0.55)";
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(0, 0, 52, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 6; i++) {
        const a = rng() * Math.PI * 2;
        c.fillStyle = "rgba(232, 180, 96, 0.52)";
        c.beginPath();
        c.arc(Math.cos(a) * 66, Math.sin(a) * 66, 16 + rng() * 14, 0, Math.PI * 2);
        c.fill();
    }
    c.restore();
}

function buildDesertBackground() {
    const rng = createRng(42077);
    const baseGrad = bgCtx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    baseGrad.addColorStop(0, "#e5b05c");
    baseGrad.addColorStop(0.35, "#efc46e");
    baseGrad.addColorStop(0.75, "#e7af58");
    baseGrad.addColorStop(1, "#cc893b");
    bgCtx.fillStyle = baseGrad;
    bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const dunes = [
        { yBase: 86, c1: [240, 34], c2: [680, 128], endY: 74, shadeH: 26 },
        { yBase: 165, c1: [290, 222], c2: [620, 118], endY: 182, shadeH: 30 },
        { yBase: 270, c1: [250, 210], c2: [700, 315], endY: 256, shadeH: 34 },
        { yBase: 382, c1: [310, 442], c2: [660, 338], endY: 396, shadeH: 36 },
    ];
    for (const d of dunes) {
        bgCtx.beginPath();
        bgCtx.moveTo(0, d.yBase);
        bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
        bgCtx.strokeStyle = "rgba(255, 240, 190, 0.45)";
        bgCtx.lineWidth = 4;
        bgCtx.stroke();
    }

    for (let i = 0; i < 900; i++) {
        bgCtx.fillStyle = rng() < 0.45 ? "rgba(255, 244, 206, 0.28)" : "rgba(145, 86, 28, 0.2)";
        bgCtx.fillRect(rng() * GAME_WIDTH, rng() * GAME_HEIGHT, 1.3, 1.3);
    }

    drawOasisPool(bgCtx, 818, 434);
    drawStoneTrail(bgCtx, [{ x: 478, y: 542 }, { x: 478, y: 455 }, { x: 480, y: 316 }, { x: 480, y: 175 }], rng, 30, 14);
    drawStoneTrail(bgCtx, [{ x: 480, y: 316 }, { x: 330, y: 326 }, { x: 205, y: 270 }, { x: 158, y: 205 }], rng, 32, 14);
    drawStoneTrail(bgCtx, [{ x: 480, y: 316 }, { x: 635, y: 318 }, { x: 750, y: 365 }], rng, 34, 14);
    drawCentralCourtyard(bgCtx, 480, 316, rng);
}

// ---------------------------------------------------------------------------
// World Prop Builders
// ---------------------------------------------------------------------------

function addSolid(x, y, w, h, type = "obstacle") {
    solids.push({ x, y, w, h, type });
}

function addTemple() {
    const tx = 350, ty = 16, tw = 260, th = 148;
    addSolid(tx + 12, ty + 20, tw - 24, th - 36, "temple");
    braziers.push({ x: 432, y: 158 }, { x: 528, y: 158 });
    addSolid(422, 148, 20, 14, "brazier");
    addSolid(518, 148, 20, 14, "brazier");

    renderables.push({
        sortY: ty + th - 6,
        draw(c, time) {
            c.fillStyle = "rgba(88, 48, 18, 0.38)";
            roundRectPath(c, tx - 14, ty + 24, tw + 34, th + 4, 10);
            c.fill();
            c.fillStyle = "#b5854f";
            roundRectPath(c, tx - 10, ty + 106, tw + 20, 44, 5);
            c.fill();
            c.strokeStyle = "#6e4924";
            c.lineWidth = 2;
            c.stroke();

            const wallGrad = c.createLinearGradient(tx, ty + 20, tx, ty + 122);
            wallGrad.addColorStop(0, "#d7ab6e");
            wallGrad.addColorStop(1, "#aa7842");
            c.fillStyle = wallGrad;
            roundRectPath(c, tx, ty + 26, tw, 96, 4);
            c.fill();
            c.strokeStyle = "#6c4622";
            c.stroke();

            c.fillStyle = "#e6c289";
            c.fillRect(tx - 6, ty + 16, tw + 12, 20);
            c.strokeRect(tx - 6, ty + 16, tw + 12, 20);
            c.fillStyle = "#efd09b";
            c.fillRect(tx + 28, ty, tw - 56, 20);
            c.strokeRect(tx + 28, ty, tw - 56, 20);

            const pulse = 0.72 + Math.sin(time * 2.4) * 0.22;
            c.fillStyle = "#0e2226";
            roundRectPath(c, 452, 66, 56, 56, 20);
            c.fill();
            const glow = c.createRadialGradient(480, 96, 4, 480, 96, 40);
            glow.addColorStop(0, `rgba(98, 240, 224, ${0.78 * pulse})`);
            glow.addColorStop(1, "rgba(16, 48, 52, 0)");
            c.fillStyle = glow;
            c.beginPath();
            c.arc(480, 96, 42, 0, Math.PI * 2);
            c.fill();
        },
    });
}

function addObeliskShrine() {
    const ox = 152, oy = 186;
    addSolid(ox - 24, oy - 14, 48, 26, "shrine");
    renderables.push({
        sortY: oy + 12,
        draw(c, time) {
            const pulse = 0.65 + Math.sin(time * 2.1 + 1.1) * 0.3;
            c.fillStyle = "#b98a55";
            c.beginPath();
            c.ellipse(ox, oy, 38, 17, 0, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = "#6c4823";
            c.stroke();

            c.fillStyle = "#c59862";
            c.beginPath();
            c.moveTo(ox - 13, oy - 6);
            c.lineTo(ox - 9, oy - 86);
            c.lineTo(ox, oy - 104);
            c.lineTo(ox + 9, oy - 86);
            c.lineTo(ox + 13, oy - 6);
            c.closePath();
            c.fill();
            c.stroke();

            c.fillStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
            c.fillRect(ox - 3, oy - 64, 6, 18);
        },
    });
}

function addPillar(x, y, height = 58, broken = false) {
    addSolid(x - 13, y - 9, 26, 18, "pillar");
    renderables.push({
        sortY: y + 8,
        draw(c) {
            c.fillStyle = "#b88954";
            c.fillRect(x - 14, y - 8, 28, 15);
            c.strokeStyle = "#6e4924";
            c.strokeRect(x - 14, y - 8, 28, 15);
            c.fillStyle = "#d9b37c";
            c.fillRect(x - 10, y - height, 20, height - 6);
            c.strokeRect(x - 10, y - height, 20, height - 6);
            if (!broken) {
                c.fillStyle = "#f2d8a6";
                c.fillRect(x - 13, y - height - 7, 26, 8);
                c.strokeRect(x - 13, y - height - 7, 26, 8);
            }
        },
    });
}

function addRuinWall(x, y, w, h) {
    addSolid(x, y + h - 22, w, 22, "wall");
    renderables.push({
        sortY: y + h,
        draw(c) {
            c.fillStyle = "rgba(88, 48, 18, 0.34)";
            roundRectPath(c, x + 6, y + 10, w + 4, h, 4);
            c.fill();
            c.fillStyle = "#c99a5d";
            roundRectPath(c, x, y, w, h, 3);
            c.fill();
            c.strokeStyle = "#6b4520";
            c.lineWidth = 1.6;
            c.stroke();
            c.fillStyle = "#f2d6a4";
            c.fillRect(x, y, w, 8);
        },
    });
}

function addBoulder(x, y, scale = 1) {
    const rx = 20 * scale, ry = 12 * scale;
    addSolid(x - rx * 0.78, y - ry * 0.65, rx * 1.56, ry * 1.3, "rock");
    renderables.push({
        sortY: y + ry * 0.5,
        draw(c) {
            c.save();
            c.translate(x, y);
            c.scale(scale, scale);
            c.fillStyle = "#b3804e";
            c.strokeStyle = "#613e1e";
            c.lineWidth = 1.5;
            c.beginPath();
            c.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.restore();
        },
    });
}

function addCactus(x, y, scale = 1, hasFlower = false) {
    addSolid(x - 7 * scale, y - 5 * scale, 14 * scale, 10 * scale, "cactus");
    renderables.push({
        sortY: y + 4 * scale,
        draw(c) {
            c.save();
            c.translate(x, y);
            c.scale(scale, scale);
            c.fillStyle = "#4d8a4b";
            c.strokeStyle = "#2b542a";
            c.lineWidth = 1.4;
            roundRectPath(c, -16, -30, 8, 18, 4);
            c.fill();
            c.stroke();
            roundRectPath(c, 8, -36, 8, 22, 4);
            c.fill();
            c.stroke();
            roundRectPath(c, -7, -48, 14, 50, 7);
            c.fill();
            c.stroke();
            if (hasFlower) {
                c.fillStyle = "#ff7c8a";
                c.beginPath();
                c.arc(0, -50, 4, 0, Math.PI * 2);
                c.fill();
            }
            c.restore();
        },
    });
}

function addPalmTree(x, y, scale = 1) {
    addSolid(x - 8 * scale, y - 6 * scale, 16 * scale, 12 * scale, "palm");
    renderables.push({
        sortY: y + 6 * scale,
        draw(c, time) {
            const sway = Math.sin(time * 1.4 + x * 0.02) * 3.5;
            c.save();
            c.translate(x, y);
            c.scale(scale, scale);
            c.strokeStyle = "#8a5a32";
            c.lineWidth = 9;
            c.lineCap = "round";
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(8, -42, 4 + sway * 0.35, -80);
            c.stroke();
            const crownX = 4 + sway * 0.35, crownY = -80;
            const angles = [-2.5, -1.8, -1.0, -0.3, 0.4, 2.2];
            for (const a of angles) {
                c.fillStyle = "#4f8f47";
                c.beginPath();
                c.moveTo(crownX, crownY);
                c.quadraticCurveTo(crownX + Math.cos(a) * 20, crownY + Math.sin(a) * 14 - 10, crownX + Math.cos(a) * 40, crownY + Math.sin(a) * 24 + 8);
                c.quadraticCurveTo(crownX + Math.cos(a) * 20, crownY + Math.sin(a) * 14 + 4, crownX, crownY);
                c.fill();
            }
            c.restore();
        },
    });
}

function populateDesertScene() {
    addTemple();
    addObeliskShrine();
    addRuinWall(64, 96, 120, 42);
    addPillar(244, 152, 62, false);
    addPillar(296, 200, 38, true);
    addPillar(672, 162, 66, false);
    addPillar(736, 186, 44, true);
    addRuinWall(774, 118, 126, 40);
    addPillar(378, 286, 52, true);
    addPillar(582, 286, 58, false);
    addPillar(430, 240, 48, true);
    addPillar(530, 240, 48, true);
    addRuinWall(250, 355, 86, 28);
    addRuinWall(610, 355, 86, 28);
    addRuinWall(102, 412, 92, 34);
    addBoulder(86, 272, 1.1);
    addBoulder(872, 250, 1.15);
    addBoulder(412, 396, 0.85);
    addBoulder(546, 396, 0.85);
    addBoulder(292, 488, 1.0);
    addBoulder(642, 470, 0.9);
    addCactus(64, 186, 0.9, true);
    addCactus(186, 346, 1.0, false);
    addCactus(228, 224, 0.85, true);
    addCactus(726, 266, 0.85, false);
    addCactus(894, 198, 0.95, true);
    addPalmTree(884, 392, 1.0);
    addPalmTree(774, 486, 0.86);
    addSolid(766, 404, 104, 58, "water");

    const scrub = [[138, 224, 1], [328, 254, 1.1], [556, 208, 0.95], [776, 326, 1.15], [354, 442, 0.9], [540, 446, 0.95]];
    for (const [x, y, s] of scrub) windTufts.push({ x, y, size: s, phase: x * 0.05 });
}

// ---------------------------------------------------------------------------
// HUD, Menus, Progression & Restart
// ---------------------------------------------------------------------------

function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function updateHud() {
    if (hpElement) hpElement.textContent = gameState.hp;
    if (scoreElement) scoreElement.textContent = gameState.score;
    if (levelElement) levelElement.textContent = currentLevel;
    if (timerElement) timerElement.textContent = formatTime(timeRemaining);
    if (relicStatusElement) {
        relicStatusElement.textContent = hiddenRelic.collected
            ? "Collected"
            : hiddenRelic.revealed
                ? "Revealed"
                : "Hidden";
    }
    const done = routeWaystones.filter((w) => w.discovered).length + (hiddenRelic.collected ? 1 : 0);
    const pct = Math.min(100, Math.round((done / (routeWaystones.length + 1)) * 100));
    if (progressValueElement) progressValueElement.textContent = `${pct}%`;
    if (progressBarFillElement) progressBarFillElement.style.width = `${pct}%`;
}

function pulseScoreHud() {
    if (!scoreElement) return;
    scoreElement.style.transition = "transform 0.2s ease, text-shadow 0.2s ease";
    scoreElement.style.display = "inline-block";
    scoreElement.style.transform = "scale(1.3)";
    scoreElement.style.textShadow = "0 0 10px #62e0d2";
    setTimeout(() => {
        scoreElement.style.transform = "scale(1)";
        scoreElement.style.textShadow = "none";
    }, 240);
}

function openTutorial() {
    if (tutorialOverlay) tutorialOverlay.classList.remove("hidden");
    gameState.isRunning = false;
    keys.clear();
}

function closeTutorial() {
    if (tutorialOverlay) tutorialOverlay.classList.add("hidden");
    if (!gameEnded) gameState.isRunning = true;
    desertAudio.startMusic();
}

function resetLevelObjects() {
    cluesDiscoveredCount = 0;
    for (const w of routeWaystones) w.discovered = false;
    for (const ins of ancientInscriptions) ins.discovered = false;
    hiddenRelic.revealed = false;
    hiddenRelic.collected = false;
    hiddenRelic.revealProgress = 0;
    hiddenRelic.bannerTimer = 0;
    hiddenRelic.burstParticles.length = 0;
    hiddenRelic.ringAlpha = 0;
    hiddenPassage.open = false;
    hiddenPassage.openProgress = 0;
    resetPlayerToStart();
}

function advanceToNextLevel() {
    currentLevel = 2;
    timeRemaining = 150;
    resetLevelObjects();
    for (const b of movingBlocks) b.baseSpeed = 78;
    for (const r of rotatingMechanisms) r.baseSpeed = r.baseSpeed > 0 ? 1.9 : -1.9;
    bannerMessage = "Level 2: Inner Sanctum!";
    shiftBannerTimer = 2.8;
    desertAudio.playShift();
    updateHud();
}

function showEndScreen(victory) {
    if (gameEnded) return;
    if (victory && currentLevel < MAX_LEVEL) {
        gameState.score += 200;
        desertAudio.playVictory();
        advanceToNextLevel();
        return;
    }
    gameEnded = true;
    gameState.isRunning = false;
    keys.clear();
    if (victory) {
        gameState.score += 200;
        desertAudio.playVictory();
        if (endTitle) endTitle.textContent = "DESERT RELIC — Victory!";
        if (endSubtitle) endSubtitle.textContent = "You conquered both levels and recovered the ancient relics!";
    } else {
        desertAudio.playFail();
        if (endTitle) endTitle.textContent = "Expedition Failed";
        if (endSubtitle) endSubtitle.textContent = "The desert sands claimed the ruins before the expedition finished.";
    }
    if (endScoreSummary) {
        const wf = routeWaystones.filter((w) => w.discovered).length;
        endScoreSummary.innerHTML =
            `Final Score: <strong>${gameState.score}</strong><br>` +
            `Clues Discovered: ${cluesDiscoveredCount} / ${ancientInscriptions.length}<br>` +
            `Waystones Found: ${wf} / ${routeWaystones.length}<br>` +
            `Sunspire Relic: ${hiddenRelic.collected ? "Recovered (+250)" : "Not Found"}`;
    }
    if (endOverlay) endOverlay.classList.remove("hidden");
    updateHud();
}

function restartGame() {
    gameEnded = false;
    currentLevel = 1;
    timeRemaining = 180;
    gameState.score = 0;
    gameState.hp = 100;
    gameState.isRunning = true;
    for (const b of movingBlocks) b.baseSpeed = 58;
    for (const r of rotatingMechanisms) r.baseSpeed = r.baseSpeed > 0 ? 1.4 : -1.4;
    resetLevelObjects();
    if (endOverlay) endOverlay.classList.add("hidden");
    if (tutorialOverlay) tutorialOverlay.classList.add("hidden");
    updateHud();
}

if (startExploreBtn) startExploreBtn.addEventListener("click", closeTutorial);
if (tutorialBtn) tutorialBtn.addEventListener("click", openTutorial);
if (restartBtn) restartBtn.addEventListener("click", restartGame);
if (hudRestartBtn) hudRestartBtn.addEventListener("click", restartGame);
if (soundBtn) {
    soundBtn.addEventListener("click", () => {
        const muted = desertAudio.toggleMute();
        soundBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
    });
}

// ---------------------------------------------------------------------------
// Update Logic
// ---------------------------------------------------------------------------

function mechanismCollides(px, py) {
    for (const b of movingBlocks) if (rectsOverlap(px, py, player.width, player.height, b)) return true;
    for (const s of slidingBarriers) if (rectsOverlap(px, py, player.width, player.height, s)) return true;
    const pcx = px + player.width / 2, pcy = py + player.height / 2;
    for (const r of rotatingMechanisms) {
        for (let i = 0; i < 2; i++) {
            const a = r.angle + i * Math.PI;
            if (Math.hypot(pcx - (r.cx + Math.cos(a) * r.radius * 0.6), pcy - (r.cy + Math.sin(a) * r.radius * 0.6)) < 16) return true;
        }
    }
    return false;
}

function collidesAt(px, py) {
    return (
        solids.some((s) => rectsOverlap(px, py, player.width, player.height, s)) ||
        shiftingSandPaths.some((s) => s.level > 0.55 && rectsOverlap(px, py, player.width, player.height, s)) ||
        mechanismCollides(px, py)
    );
}

function collectHiddenRelic() {
    if (hiddenRelic.collected) return;
    hiddenRelic.collected = true;
    gameState.score += 250;
    hiddenRelic.bannerTimer = 3.0;
    hiddenRelic.ringRadius = 8;
    hiddenRelic.ringAlpha = 1;
    desertAudio.playRelic();
    pulseScoreHud();
    for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const spd = 45 + Math.random() * 65;
        hiddenRelic.burstParticles.push({
            x: hiddenRelic.x, y: hiddenRelic.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 18,
            r: 2 + Math.random() * 2.5, life: 0.75, maxLife: 0.75, isGold: i % 2 === 0,
        });
    }
}

function update(dt) {
    gameState.time += dt;
    timeRemaining = Math.max(0, timeRemaining - dt);

    // Shifting sand pathways
    sandShiftTimer -= dt;
    if (sandShiftTimer <= 0) {
        sandShiftTimer = currentLevel === 2 ? 5.8 : SHIFT_INTERVAL;
        sandPhase = (sandPhase + 1) % 3;
        bannerMessage = "The desert sands shift...";
        shiftBannerTimer = 2.4;
        desertAudio.playShift();
        for (const s of shiftingSandPaths) s.target = s.activePhases.includes(sandPhase) ? 1 : 0;
    }
    if (shiftBannerTimer > 0) shiftBannerTimer = Math.max(0, shiftBannerTimer - dt);
    for (const s of shiftingSandPaths) {
        if (Math.abs(s.level - s.target) > 0.005) {
            s.level = moveToward(s.level, s.target, dt * 0.9);
            if (shiftParticles.length < 70 && Math.random() < 0.65) {
                const rising = s.target > s.level;
                const a = Math.random() * Math.PI * 2;
                shiftParticles.push({
                    x: s.x + s.w / 2 + Math.cos(a) * (rising ? 32 : 10),
                    y: s.y + s.h / 2 + Math.sin(a) * (rising ? 20 : 8),
                    vx: rising ? -Math.cos(a) * 28 : Math.cos(a) * 32 + 16,
                    vy: rising ? -Math.sin(a) * 18 : Math.sin(a) * 14,
                    r: 1.8 + Math.random() * 2.2, life: 0.55, maxLife: 0.55, isOpenGlow: !rising && s.level < 0.45,
                });
            }
        } else {
            s.level = s.target;
        }
    }
    for (let i = shiftParticles.length - 1; i >= 0; i--) {
        const p = shiftParticles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) shiftParticles.splice(i, 1);
    }

    // Linked moving blockers
    for (const b of movingBlocks) {
        const closed = shiftingSandPaths[b.linkedPathIndex]?.level > 0.5;
        b.speed = closed ? b.baseSpeed * 1.45 : b.baseSpeed * 0.72;
        b.x += b.dir * b.speed * dt;
        if (b.x <= b.minX) { b.x = b.minX; b.dir = 1; }
        else if (b.x >= b.maxX) { b.x = b.maxX; b.dir = -1; }
    }
    for (const s of slidingBarriers) {
        const closed = shiftingSandPaths[s.linkedPathIndex]?.level > 0.5;
        s.phase += dt * 1.4 * (closed ? 1.65 : 0.85);
        s.x = s.baseX + (Math.sin(s.phase) * 0.5 + 0.5) * 44;
    }
    for (const r of rotatingMechanisms) {
        const closed = shiftingSandPaths[r.linkedPathIndex]?.level > 0.5;
        r.speed = r.baseSpeed * (sandPhase % 2 === 0 ? 1 : -1) * (closed ? 1.4 : 0.8);
        r.angle += r.speed * dt;
    }

    // Smooth player movement
    let inputX = 0, inputY = 0;
    if (keys.has("w") || keys.has("arrowup")) inputY -= 1;
    if (keys.has("s") || keys.has("arrowdown")) inputY += 1;
    if (keys.has("a") || keys.has("arrowleft")) inputX -= 1;
    if (keys.has("d") || keys.has("arrowright")) inputX += 1;
    if (inputX !== 0 || inputY !== 0) {
        const len = Math.hypot(inputX, inputY);
        inputX /= len; inputY /= len;
        player.facing = Math.abs(inputX) > Math.abs(inputY) ? (inputX > 0 ? "right" : "left") : (inputY > 0 ? "down" : "up");
    }
    player.vx = moveToward(player.vx, inputX * player.speed, (inputX ? player.accel : player.friction) * dt);
    player.vy = moveToward(player.vy, inputY * player.speed, (inputY ? player.accel : player.friction) * dt);

    const clampedX = Math.max(ARENA_BOUNDS.left, Math.min(ARENA_BOUNDS.right - player.width, player.x + player.vx * dt));
    if (!collidesAt(clampedX, player.y)) player.x = clampedX; else player.vx = 0;
    const clampedY = Math.max(ARENA_BOUNDS.top, Math.min(ARENA_BOUNDS.bottom - player.height, player.y + player.vy * dt));
    if (!collidesAt(player.x, clampedY)) player.y = clampedY; else player.vy = 0;

    const spd = Math.hypot(player.vx, player.vy);
    if (spd > 12) {
        player.isMoving = true;
        player.walkPhase += dt * (4 + 7.5 * (spd / player.speed));
        player.stepTimer -= dt;
        if (player.stepTimer <= 0) {
            player.stepTimer = 0.16;
            footDust.push({ x: player.x + player.width / 2, y: player.y + player.height - 2, r: 3, life: 0.4, maxLife: 0.4 });
        }
    } else {
        player.isMoving = false;
        player.walkPhase = 0;
        player.idlePhase += dt * 2.6;
    }

    for (let i = footDust.length - 1; i >= 0; i--) {
        footDust[i].life -= dt;
        footDust[i].r += dt * 5;
        if (footDust[i].life <= 0) footDust.splice(i, 1);
    }

    const px = player.x + player.width / 2, py = player.y + player.height / 2;

    // Hidden passage
    if (!hiddenPassage.open && Math.hypot(px - (hiddenPassage.x + 29), py - (hiddenPassage.y + 14)) < 52) {
        hiddenPassage.open = true;
        desertAudio.playClue();
    }
    if (hiddenPassage.open && hiddenPassage.openProgress < 1) {
        hiddenPassage.openProgress = Math.min(1, hiddenPassage.openProgress + dt * 2);
    }

    // Clues
    for (const ins of ancientInscriptions) {
        if (!ins.discovered && Math.hypot(px - ins.x, py - ins.y) < 58) {
            ins.discovered = true;
            cluesDiscoveredCount += 1;
            gameState.score += 50;
            desertAudio.playClue();
            pulseScoreHud();
        }
    }

    // Waystones
    for (const w of routeWaystones) {
        w.pulse += dt * 3;
        if (!w.discovered && shiftingSandPaths[w.pathIndex]?.level < 0.25 && Math.hypot(px - w.x, py - w.y) < 26) {
            w.discovered = true;
            gameState.score += 100;
            desertAudio.playRelic();
            pulseScoreHud();
        }
    }

    // Hidden Sunspire Relic
    if (hiddenRelic.bannerTimer > 0) hiddenRelic.bannerTimer = Math.max(0, hiddenRelic.bannerTimer - dt);
    if (hiddenRelic.ringAlpha > 0) {
        hiddenRelic.ringRadius += dt * 95;
        hiddenRelic.ringAlpha = Math.max(0, hiddenRelic.ringAlpha - dt * 1.6);
    }
    for (let i = hiddenRelic.burstParticles.length - 1; i >= 0; i--) {
        const p = hiddenRelic.burstParticles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.life -= dt;
        if (p.life <= 0) hiddenRelic.burstParticles.splice(i, 1);
    }
    const rDist = Math.hypot(px - hiddenRelic.x, py - hiddenRelic.y);
    if (!hiddenRelic.revealed && rDist < 44) hiddenRelic.revealed = true;
    if (hiddenRelic.revealed && hiddenRelic.revealProgress < 1) {
        hiddenRelic.revealProgress = Math.min(1, hiddenRelic.revealProgress + dt * 1.8);
    }
    if (hiddenRelic.revealed && !hiddenRelic.collected && (rDist < 22 || (rDist < 42 && (keys.has("e") || keys.has(" "))))) {
        collectHiddenRelic();
    }

    // Dust motes
    for (const m of dustMotes) {
        m.x += m.vx * dt;
        m.y += (m.vy + Math.sin(gameState.time * 1.8 + m.phase) * 5) * dt;
        if (m.x > GAME_WIDTH + 10) m.x = -10;
        if (m.y > GAME_HEIGHT + 10) m.y = -10;
    }

    // Victory / Failure check
    if (routeWaystones.every((w) => w.discovered) && hiddenRelic.collected) {
        showEndScreen(true);
    } else if (timeRemaining <= 0 || gameState.hp <= 0) {
        showEndScreen(false);
    }
    updateHud();
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function drawPlayer(c = ctx) {
    const cx = player.x + player.width / 2;
    const baseY = player.y + player.height;
    const bob = player.isMoving ? Math.abs(Math.sin(player.walkPhase)) * 3.4 : Math.sin(player.idlePhase) * 0.8;
    const stride = player.isMoving ? Math.sin(player.walkPhase) : 0;

    c.fillStyle = "rgba(82, 46, 18, 0.42)";
    c.beginPath();
    c.ellipse(cx, baseY - 1, 13, 5.5, 0, 0, Math.PI * 2);
    c.fill();

    c.save();
    c.translate(cx, baseY - bob);

    // Boots
    c.fillStyle = "#5c361e";
    roundRectPath(c, -8.5, -7 - Math.max(0, stride) * 3, 7, 7, 2.5);
    c.fill();
    roundRectPath(c, 1.5, -7 - Math.max(0, -stride) * 3, 7, 7, 2.5);
    c.fill();

    // Cloak / tunic
    c.fillStyle = "#1c8783";
    c.strokeStyle = "#0f4241";
    c.lineWidth = 1.4;
    roundRectPath(c, -10, -25, 20, 19, 5);
    c.fill();
    c.stroke();

    // Golden scarf
    c.fillStyle = "#f2c15a";
    roundRectPath(c, -11, -26, 22, 5.5, 2.5);
    c.fill();

    // Head
    c.fillStyle = "#e8be92";
    c.beginPath();
    c.arc(0, -32, 8.8, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Explorer hat
    c.fillStyle = "#f2e6cf";
    c.beginPath();
    c.ellipse(0, -36.5, 12.2, 3.6, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -36.5, 8.8, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#1d8a86";
    c.fillRect(-8.3, -39, 16.6, 2.8);

    c.restore();
}

function render() {
    ctx.drawImage(bgCanvas, 0, 0);

    // Shifting sandbanks
    for (const s of shiftingSandPaths) {
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2, lvl = easeInOutCubic(s.level);
        if (lvl < 0.45) {
            ctx.strokeStyle = "rgba(98, 240, 224, 0.42)";
            ctx.setLineDash([5, 5]);
            roundRectPath(ctx, s.x + 4, s.y + 4, s.w - 8, s.h - 8, 12);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        if (lvl > 0.02) {
            ctx.fillStyle = `rgba(222, 164, 78, ${0.95 * lvl})`;
            ctx.beginPath();
            ctx.ellipse(cx, cy - lvl * 4, (s.w / 2) * (0.85 + lvl * 0.2), (s.h / 2) * (0.75 + lvl * 0.3), 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    for (const p of shiftParticles) {
        ctx.fillStyle = p.isOpenGlow ? "rgba(110,244,226,0.7)" : "rgba(252,222,154,0.7)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Hidden passage
    const hpAlpha = 1 - easeInOutCubic(hiddenPassage.openProgress) * 0.82;
    ctx.fillStyle = `rgba(196, 152, 92, ${hpAlpha})`;
    roundRectPath(ctx, hiddenPassage.x, hiddenPassage.y, hiddenPassage.w, hiddenPassage.h, 4);
    ctx.fill();

    // Ancient clues
    for (const ins of ancientInscriptions) {
        ctx.strokeStyle = ins.discovered ? "rgba(244, 198, 92, 0.8)" : "rgba(98, 240, 224, 0.65)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ins.x, ins.y, 12, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Waystones
    for (const w of routeWaystones) {
        const isSafe = shiftingSandPaths[w.pathIndex]?.level < 0.25;
        ctx.fillStyle = w.discovered ? "rgba(240,198,102,0.5)" : isSafe ? "#62f0e0" : "rgba(180,140,90,0.35)";
        ctx.beginPath();
        ctx.arc(w.x, w.y, isSafe && !w.discovered ? 9 : 6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Hidden relic
    if (hiddenRelic.ringAlpha > 0) {
        ctx.strokeStyle = `rgba(98, 240, 224, ${hiddenRelic.ringAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hiddenRelic.x, hiddenRelic.y, hiddenRelic.ringRadius, 0, Math.PI * 2);
        ctx.stroke();
    }
    for (const p of hiddenRelic.burstParticles) {
        ctx.fillStyle = p.isGold ? "#f4c65c" : "#62f0e0";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }
    if (!hiddenRelic.collected) {
        if (!hiddenRelic.revealed) {
            ctx.strokeStyle = "rgba(98, 240, 224, 0.5)";
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(hiddenRelic.x, hiddenRelic.y, 15, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        } else {
            ctx.save();
            ctx.translate(hiddenRelic.x, hiddenRelic.y + Math.sin(gameState.time * 3.2) * 3.5);
            ctx.fillStyle = "#4ff0df";
            ctx.strokeStyle = "#8a5a1e";
            ctx.beginPath();
            ctx.moveTo(0, -11); ctx.lineTo(8, 0); ctx.lineTo(0, 11); ctx.lineTo(-8, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    // Mechanisms
    for (const b of movingBlocks) {
        ctx.fillStyle = "rgba(88, 52, 22, 0.35)";
        ctx.fillRect(b.minX, b.y + b.h / 2 - 3, b.maxX - b.minX + b.w, 6);
        ctx.fillStyle = "#b88954";
        roundRectPath(ctx, b.x, b.y, b.w, b.h, 4);
        ctx.fill();
    }
    for (const s of slidingBarriers) {
        ctx.fillStyle = "#8a5a2c";
        roundRectPath(ctx, s.x, s.y, s.w, s.h, 3);
        ctx.fill();
    }
    for (const r of rotatingMechanisms) {
        ctx.save();
        ctx.translate(r.cx, r.cy);
        ctx.rotate(r.angle);
        ctx.fillStyle = "#a67540";
        roundRectPath(ctx, -r.radius, -6, r.radius * 2, 12, 4);
        ctx.fill();
        ctx.restore();
    }

    // Grass tufts & footstep dust
    for (const t of windTufts) {
        const sway = Math.sin(gameState.time * 2.2 + t.phase) * 3 * t.size;
        ctx.strokeStyle = "#5c7d3c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y);
        ctx.quadraticCurveTo(t.x + sway * 0.6, t.y - 7 * t.size, t.x + sway, t.y - 12 * t.size);
        ctx.stroke();
    }
    for (const p of footDust) {
        ctx.fillStyle = `rgba(244, 214, 152, ${(p.life / p.maxLife) * 0.45})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Depth-sorted props & player
    const drawList = [...renderables, { sortY: player.y + player.height, draw: drawPlayer }];
    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw(ctx, gameState.time);

    // Braziers
    for (const b of braziers) {
        const fl = Math.sin(gameState.time * 12 + b.x) * 2;
        ctx.fillStyle = "#6d4826";
        ctx.fillRect(b.x - 8, b.y - 10, 16, 12);
        ctx.fillStyle = "#ff8524";
        ctx.beginPath();
        ctx.arc(b.x, b.y - 18 - fl * 0.3, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Dust motes
    for (const m of dustMotes) {
        ctx.fillStyle = `rgba(255, 236, 184, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Inscription hint popup
    const px = player.x + player.width / 2, py = player.y + player.height / 2;
    const activeHint = ancientInscriptions.find((ins) => Math.hypot(px - ins.x, py - ins.y) < 58);
    if (activeHint) {
        ctx.save();
        ctx.fillStyle = "rgba(34, 22, 13, 0.85)";
        roundRectPath(ctx, GAME_WIDTH / 2 - 220, GAME_HEIGHT - 54, 440, 32, 8);
        ctx.fill();
        ctx.strokeStyle = "#d9a84e";
        ctx.stroke();
        ctx.fillStyle = "#f7e3b5";
        ctx.font = "600 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(activeHint.hint, GAME_WIDTH / 2, GAME_HEIGHT - 38);
        ctx.restore();
    }

    // Shift / Level banner
    if (shiftBannerTimer > 0) {
        ctx.save();
        ctx.fillStyle = "rgba(38, 24, 14, 0.78)";
        roundRectPath(ctx, GAME_WIDTH / 2 - 135, 14, 270, 28, 14);
        ctx.fill();
        ctx.strokeStyle = "#f4c96b";
        ctx.stroke();
        ctx.fillStyle = "#fae09c";
        ctx.font = "600 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(bannerMessage, GAME_WIDTH / 2, 28);
        ctx.restore();
    }
}

// Initialize & run
buildDesertBackground();
populateDesertScene();
resetPlayerToStart();
updateHud();

let lastTime = 0;
function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    if (gameState.isRunning) update(dt);
    render();
    requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
