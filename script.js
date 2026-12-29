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
const endOverlay = document.getElementById("endOverlay");
const endTitle = document.getElementById("endTitle");
const endSubtitle = document.getElementById("endSubtitle");
const endScoreSummary = document.getElementById("endScoreSummary");
const restartBtn = document.getElementById("restartBtn");
const startExploreBtn = document.getElementById("startExploreBtn");
const tutorialBtn = document.getElementById("tutorialBtn");

function openTutorial() {
    tutorialOverlay.classList.remove("hidden");
    gameState.isRunning = false;
    keys.clear();
}

function closeTutorial() {
    tutorialOverlay.classList.add("hidden");
    gameState.isRunning = true;
}

startExploreBtn.addEventListener("click", closeTutorial);
tutorialBtn.addEventListener("click", openTutorial);

// Logical canvas dimensions (matches HTML width/height)
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

// Playable arena boundaries (keeps the entire explorer sprite inside the screen)
const ARENA_BOUNDS = {
    left: 16,
    right: GAME_WIDTH - 16,
    top: 48,
    bottom: GAME_HEIGHT - 12,
};

// Deterministic PRNG so the desert layout & details stay consistent
function createRng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

// Game state
const gameState = {
    score: 0,
    hp: 100,
    isRunning: true,
    time: 0,
    score: 0,
    hp: 100,
    isRunning: true,
    time: 0,
    score: 0,
    hp: 100,
    isRunning: true,
    time: 0,
    score: 0,
    hp: 100,
    isRunning: true,
    time: 0,
};

// Placeholder player entity
// Player entity (placed near the southern rocky pathway entrance)
// Starting location (southern rocky pathway entrance, facing the Sun Temple)
const PLAYER_START = { x: 466, y: 486, facing: "up" };

// Main explorer entity
// Main explorer entity with smooth velocity-based movement
const player = {
    x: GAME_WIDTH / 2 - 16,
    y: GAME_HEIGHT / 2 - 16,
    width: 32,
    height: 32,
    speed: 220, // pixels per second
    color: "#58a6ff",
    x: 466,
    y: 446,
    width: 24,
    height: 16, // Foot hitbox for natural 3/4 depth
    speed: 205,
    facing: "up",
    walkPhase: 0,
    x: PLAYER_START.x,
    y: PLAYER_START.y,
    width: 24,
    height: 16, // Foot hitbox for natural 3/4 depth
    speed: 205,
    facing: PLAYER_START.facing,
    state: "idle", // "idle" | "walk"
    isMoving: false,
    walkPhase: 0,
    idlePhase: 0,
    blinkTimer: 2.8,
    isBlinking: false,
    stepTimer: 0,
    x: PLAYER_START.x,
    y: PLAYER_START.y,
    width: 24,
    height: 16, // Foot hitbox for natural 3/4 depth
    vx: 0,
    vy: 0,
    speed: 215, // Max speed (pixels per second)
    accel: 1650, // Smooth acceleration
    friction: 1850, // Smooth deceleration when keys are released
    facing: PLAYER_START.facing,
    state: "idle", // "idle" | "walk"
    isMoving: false,
    walkPhase: 0,
    idlePhase: 0,
    blinkTimer: 2.8,
    isBlinking: false,
    stepTimer: 0,
    x: PLAYER_START.x,
    y: PLAYER_START.y,
    width: 24,
    height: 16, // Foot hitbox for natural 3/4 depth
    vx: 0,
    vy: 0,
    speed: 215, // Max speed (pixels per second)
    accel: 1650, // Smooth acceleration
    friction: 1850, // Smooth deceleration when keys are released
    facing: PLAYER_START.facing,
    state: "idle", // "idle" | "walk"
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
    player.facing = PLAYER_START.facing;
    player.state = "idle";
    player.isMoving = false;
    player.walkPhase = 0;
    player.idlePhase = 0;
    player.x = PLAYER_START.x;
    player.y = PLAYER_START.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = PLAYER_START.facing;
    player.state = "idle";
    player.isMoving = false;
    player.walkPhase = 0;
    player.idlePhase = 0;
    player.x = PLAYER_START.x;
    player.y = PLAYER_START.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = PLAYER_START.facing;
    player.state = "idle";
    player.isMoving = false;
    player.walkPhase = 0;
    player.idlePhase = 0;
}

// Dynamic shifting sand pathways (rise to block routes, subside to open them)
const SHIFT_INTERVAL = 7.5; // Seconds between desert wind shifts
let sandShiftTimer = SHIFT_INTERVAL;
let sandPhase = 0;
let shiftBannerTimer = 0;
const shiftParticles = [];

// Route-discovery waystones: players observe which sand path is safe/open to reach each relic
const routeWaystones = [
    { name: "West Shrine", pathIndex: 0, x: 196, y: 244, discovered: false, pulse: 0 },
    { name: "Sun Temple", pathIndex: 1, x: 480, y: 158, discovered: false, pulse: 1.4 },
    { name: "Oasis Shore", pathIndex: 2, x: 710, y: 344, discovered: false, pulse: 2.8 },
];

// Hidden passage in the northeastern ruins that opens when approached
const hiddenPassage = {
    x: 696,
    y: 120,
    w: 58,
    h: 28,
    open: false,
    openProgress: 0,
};

function updateHiddenPassage(dt) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dist = Math.hypot(px - (hiddenPassage.x + hiddenPassage.w / 2), py - (hiddenPassage.y + hiddenPassage.h / 2));
    if (!hiddenPassage.open && dist < 52) {
        hiddenPassage.open = true;
    }
    if (hiddenPassage.open && hiddenPassage.openProgress < 1) {
        hiddenPassage.openProgress = Math.min(1, hiddenPassage.openProgress + dt * 2.0);
    }
}

function drawHiddenPassage(time) {
    const p = easeInOutCubic(hiddenPassage.openProgress);
    const alpha = 1 - p * 0.82;
    ctx.save();
    ctx.fillStyle = `rgba(196, 152, 92, ${alpha})`;
    roundRectPath(ctx, hiddenPassage.x, hiddenPassage.y, hiddenPassage.w, hiddenPassage.h, 4);
    ctx.fill();
    ctx.strokeStyle = `rgba(107, 69, 32, ${alpha})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (!hiddenPassage.open) {
        const glow = 0.45 + Math.sin(time * 3) * 0.25;
        ctx.fillStyle = `rgba(98, 240, 224, ${glow})`;
        ctx.beginPath();
        ctx.arc(hiddenPassage.x + hiddenPassage.w / 2, hiddenPassage.y + hiddenPassage.h / 2, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

// Moving stone blocks, sliding barriers, and rotating ancient mechanisms
// Coupled to the shifting sand pathways so players must adapt their route as phases change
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

function updateMechanisms(dt) {
    for (const b of movingBlocks) {
        const path = shiftingSandPaths[b.linkedPathIndex];
        // When the linked sand route is open, the stone block slows to a navigable pace;
        // when the wind closes that route, it surges faster to guard the corridor.
        const isClosed = path && path.level > 0.5;
        b.speed = isClosed ? b.baseSpeed * 1.45 : b.baseSpeed * 0.72;
        b.x += b.dir * b.speed * dt;
        if (b.x <= b.minX) {
            b.x = b.minX;
            b.dir = 1;
        } else if (b.x >= b.maxX) {
            b.x = b.maxX;
            b.dir = -1;
        }
    }

    for (const s of slidingBarriers) {
        const path = shiftingSandPaths[s.linkedPathIndex];
        const speedMult = path && path.level > 0.5 ? 1.65 : 0.85;
        s.phase += dt * 1.4 * speedMult;
        s.offset = (Math.sin(s.phase) * 0.5 + 0.5) * 44;
        s.x = s.baseX + s.offset;
    }

    for (const r of rotatingMechanisms) {
        const path = shiftingSandPaths[r.linkedPathIndex];
        const phaseDir = sandPhase % 2 === 0 ? 1 : -1;
        const speedMult = path && path.level > 0.5 ? 1.4 : 0.8;
        r.speed = r.baseSpeed * phaseDir * speedMult;
        r.angle += r.speed * dt;
    }
}

function mechanismCollides(px, py) {
    for (const b of movingBlocks) {
        if (rectsOverlap(px, py, player.width, player.height, b)) return true;
    }
    for (const s of slidingBarriers) {
        if (rectsOverlap(px, py, player.width, player.height, s)) return true;
    }
    const pcx = px + player.width / 2;
    const pcy = py + player.height / 2;
    for (const r of rotatingMechanisms) {
        for (let i = 0; i < 2; i++) {
            const a = r.angle + i * Math.PI;
            const bx = r.cx + Math.cos(a) * (r.radius * 0.6);
            const by = r.cy + Math.sin(a) * (r.radius * 0.6);
            if (Math.hypot(pcx - bx, pcy - by) < 16) return true;
        }
    }
    return false;
}

function drawMechanisms() {
    for (const b of movingBlocks) {
        ctx.fillStyle = "rgba(88, 52, 22, 0.35)";
        ctx.fillRect(b.minX, b.y + b.h / 2 - 3, b.maxX - b.minX + b.w, 6);

        ctx.fillStyle = "#b88954";
        ctx.strokeStyle = "#5c3a1a";
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, b.x, b.y, b.w, b.h, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e5c38b";
        ctx.fillRect(b.x + 4, b.y + 4, b.w - 8, 6);
    }

    for (const s of slidingBarriers) {
        ctx.fillStyle = "#8a5a2c";
        ctx.strokeStyle = "#4d2e12";
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, s.x, s.y, s.w, s.h, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f2c65e";
        ctx.fillRect(s.x + 6, s.y + 5, s.w - 12, 4);
    }

    for (const r of rotatingMechanisms) {
        ctx.save();
        ctx.translate(r.cx, r.cy);
        ctx.rotate(r.angle);

        ctx.fillStyle = "#a67540";
        ctx.strokeStyle = "#5c3a1a";
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, -r.radius, -6, r.radius * 2, 12, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#62f0e0";
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function updateWaystones(dt) {
    for (const w of routeWaystones) {
        w.pulse += dt * 3;
        if (w.discovered) continue;
        const path = shiftingSandPaths[w.pathIndex];
        const isSafeRoute = path && path.level < 0.25;
        if (!isSafeRoute) continue;

        const dist = Math.hypot(
            player.x + player.width / 2 - w.x,
            player.y + player.height / 2 - w.y
        );
        if (dist < 26) {
            w.discovered = true;
            gameState.score += 1;
        }
    }
}

// Hidden ancient symbols & inscriptions that hint at each relic's location
const ancientInscriptions = [
    {
        x: 480,
        y: 316,
        symbol: "sun",
        hint: "“When the center wind parts, climb the steps to the Sun Temple.”",
    },
    {
        x: 244,
        y: 172,
        symbol: "obelisk",
        hint: "“Follow the western stones when the sanddrift subsides.”",
    },
    {
        x: 610,
        y: 318,
        symbol: "wave",
        hint: "“Where palm shadows touch turquoise water, a relic sleeps.”",
    },
];

function drawAncientMarkings(time) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    for (const ins of ancientInscriptions) {
        const dist = Math.hypot(px - ins.x, py - ins.y);
        const reveal = Math.max(0.18, Math.min(1, 1 - (dist - 35) / 85));
        const pulse = 0.7 + Math.sin(time * 2.5 + ins.x) * 0.25;

        ctx.save();
        ctx.translate(ins.x, ins.y);

        // Carved sandstone glyph ring
        ctx.strokeStyle = `rgba(98, 240, 224, ${0.55 * reveal * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();

        // Symbol inside the ring
        ctx.strokeStyle = `rgba(248, 212, 120, ${0.8 * reveal})`;
        ctx.lineWidth = 1.5;
        if (ins.symbol === "sun") {
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.moveTo(0, -8);
            ctx.lineTo(0, -5);
            ctx.moveTo(0, 5);
            ctx.lineTo(0, 8);
            ctx.stroke();
        } else if (ins.symbol === "obelisk") {
            ctx.beginPath();
            ctx.moveTo(0, -7);
            ctx.lineTo(4, 5);
            ctx.lineTo(-4, 5);
            ctx.closePath();
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(-6, 0);
            ctx.quadraticCurveTo(-3, -4, 0, 0);
            ctx.quadraticCurveTo(3, 4, 6, 0);
            ctx.stroke();
        }

        ctx.restore();
    }
}

function drawInscriptionHint() {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    let active = null;
    for (const ins of ancientInscriptions) {
        if (Math.hypot(px - ins.x, py - ins.y) < 58) {
            active = ins;
            break;
        }
    }
    if (!active) return;

    ctx.save();
    ctx.font = "600 13px system-ui, sans-serif";
    const textW = Math.min(460, ctx.measureText(active.hint).width + 32);
    const boxX = GAME_WIDTH / 2 - textW / 2;
    const boxY = GAME_HEIGHT - 54;

    ctx.fillStyle = "rgba(34, 22, 13, 0.84)";
    roundRectPath(ctx, boxX, boxY, textW, 34, 8);
    ctx.fill();
    ctx.strokeStyle = "#d9a84e";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#f7e3b5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(active.hint, GAME_WIDTH / 2, boxY + 17);
    ctx.restore();
}

// Mysterious ancient relic hidden inside the western desert ruins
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

function pulseRelicsHud() {
    scoreElement.style.transition = "transform 0.2s ease, text-shadow 0.2s ease";
    scoreElement.style.display = "inline-block";
    scoreElement.style.transform = "scale(1.35)";
    scoreElement.style.textShadow = "0 0 10px #62e0d2";
    setTimeout(() => {
        scoreElement.style.transform = "scale(1)";
        scoreElement.style.textShadow = "none";
    }, 260);
}

function collectHiddenRelic() {
    if (hiddenRelic.collected) return;
    if (!hiddenRelic.collected) {
        // Guard against duplicate collection calls
    }
    hiddenRelic.collected = true;
    gameState.score += 250;
    hiddenRelic.bannerTimer = 3.0;
    hiddenRelic.ringRadius = 8;
    hiddenRelic.ringAlpha = 1;
    pulseRelicsHud();

    for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 45 + Math.random() * 65;
        hiddenRelic.burstParticles.push({
            x: hiddenRelic.x,
            y: hiddenRelic.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 18,
            r: 2 + Math.random() * 2.5,
            life: 0.75,
            maxLife: 0.75,
            isGold: i % 2 === 0,
        });
    }
}

function updateHiddenRelic(dt) {
    if (hiddenRelic.bannerTimer > 0) {
        hiddenRelic.bannerTimer = Math.max(0, hiddenRelic.bannerTimer - dt);
    }

    if (hiddenRelic.ringAlpha > 0) {
        hiddenRelic.ringRadius += dt * 95;
        hiddenRelic.ringAlpha = Math.max(0, hiddenRelic.ringAlpha - dt * 1.6);
    }

    for (let i = hiddenRelic.burstParticles.length - 1; i >= 0; i--) {
        const p = hiddenRelic.burstParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 40 * dt;
        p.life -= dt;
        if (p.life <= 0) {
            hiddenRelic.burstParticles.splice(i, 1);
        }
    }

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dist = Math.hypot(px - hiddenRelic.x, py - hiddenRelic.y);

    if (!hiddenRelic.revealed && dist < 44) {
        hiddenRelic.revealed = true;
    }

    if (hiddenRelic.revealed && hiddenRelic.revealProgress < 1) {
        hiddenRelic.revealProgress = Math.min(1, hiddenRelic.revealProgress + dt * 1.8);
    }

    if (hiddenRelic.revealed && !hiddenRelic.collected) {
        if (dist < 22 || (dist < 42 && (keys.has("e") || keys.has(" ")))) {
            collectHiddenRelic();
        }
    }
}

function drawHiddenRelic(time) {
    // Draw collection shockwave ring & burst particles
    if (hiddenRelic.ringAlpha > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(98, 240, 224, ${hiddenRelic.ringAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hiddenRelic.x, hiddenRelic.y, hiddenRelic.ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    for (const p of hiddenRelic.burstParticles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.isGold
            ? `rgba(244, 198, 92, ${alpha})`
            : `rgba(98, 240, 224, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }

    if (hiddenRelic.collected) {
        if (hiddenRelic.bannerTimer > 0) {
            const alpha = Math.min(1, hiddenRelic.bannerTimer);
            ctx.save();
            ctx.fillStyle = `rgba(34, 22, 13, ${0.85 * alpha})`;
            roundRectPath(ctx, GAME_WIDTH / 2 - 165, 50, 330, 30, 10);
            ctx.fill();
            ctx.strokeStyle = `rgba(98, 240, 224, ${0.85 * alpha})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = `rgba(248, 232, 184, ${alpha})`;
            ctx.font = "600 13px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("Discovered the Hidden Sunspire Relic!", GAME_WIDTH / 2, 65);
            ctx.restore();
        }
        return;
    }

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dist = Math.hypot(px - hiddenRelic.x, py - hiddenRelic.y);

    // Subtle faint shimmer in the sand when explorer gets close before reveal
    if (!hiddenRelic.revealed) {
        if (dist < 95) {
            const hintAlpha = (1 - dist / 95) * (0.25 + Math.sin(time * 5) * 0.12);
            ctx.fillStyle = `rgba(98, 240, 224, ${hintAlpha})`;
            ctx.beginPath();
            ctx.arc(hiddenRelic.x, hiddenRelic.y, 10, 0, Math.PI * 2);
            ctx.fill();
        }
        return;
    }

    const p = easeInOutCubic(hiddenRelic.revealProgress);
    const bob = Math.sin(time * 3.2) * 3.5;

    ctx.save();
    ctx.translate(hiddenRelic.x, hiddenRelic.y + bob - (1 - p) * 10);
    ctx.scale(p, p);

    // Radiant turquoise-gold aura
    const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
    aura.addColorStop(0, "rgba(98, 240, 224, 0.85)");
    aura.addColorStop(0.5, "rgba(244, 198, 92, 0.35)");
    aura.addColorStop(1, "rgba(244, 198, 92, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Rotating outer golden rune ring
    ctx.save();
    ctx.rotate(time * 1.1);
    ctx.strokeStyle = "#f2c65e";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner glowing turquoise sun-crystal
    ctx.fillStyle = "#4ff0df";
    ctx.strokeStyle = "#8a5a1e";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center golden eye core
    ctx.fillStyle = "#fff1b8";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Show [E] Collect prompt when explorer is within interaction range
    if (dist < 42) {
        ctx.save();
        ctx.fillStyle = "rgba(34, 22, 13, 0.85)";
        roundRectPath(ctx, hiddenRelic.x - 46, hiddenRelic.y - 38, 92, 20, 6);
        ctx.fill();
        ctx.strokeStyle = "#f2c65e";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#f7e3b5";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("[E] Collect Relic", hiddenRelic.x, hiddenRelic.y - 28);
        ctx.restore();
    }
}

function drawWaystones() {
    for (const w of routeWaystones) {
        const path = shiftingSandPaths[w.pathIndex];
        const isSafe = path && path.level < 0.25;
        const glow = 0.65 + Math.sin(w.pulse) * 0.3;

        ctx.save();
        if (w.discovered) {
            ctx.fillStyle = "rgba(240, 198, 102, 0.45)";
            ctx.beginPath();
            ctx.arc(w.x, w.y, 7, 0, Math.PI * 2);
            ctx.fill();
        } else if (isSafe) {
            const aura = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, 22);
            aura.addColorStop(0, `rgba(98, 240, 224, ${0.75 * glow})`);
            aura.addColorStop(1, "rgba(98, 240, 224, 0)");
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(w.x, w.y, 22, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#62f0e0";
            ctx.strokeStyle = "#185c58";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(w.x, w.y - 10);
            ctx.lineTo(w.x + 8, w.y);
            ctx.lineTo(w.x, w.y + 10);
            ctx.lineTo(w.x - 8, w.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.fillStyle = "rgba(180, 140, 90, 0.35)";
            ctx.beginPath();
            ctx.arc(w.x, w.y, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Three route-altering sanddrifts: [West Shrine, Center Temple Approach, East Oasis]
const shiftingSandPaths = [
    {
        name: "West Shrine",
        x: 242,
        y: 292,
        w: 64,
        h: 48,
        level: 0, // 0 = open, 1 = raised/blocked
        target: 0,
        activePhases: [2], // Blocked during phase 2
    },
    {
        name: "Center Approach",
        x: 444,
        y: 196,
        w: 72,
        h: 42,
        level: 0,
        target: 0,
        activePhases: [1], // Blocked during phase 1
    },
    {
        name: "East Oasis",
        x: 640,
        y: 296,
        w: 64,
        h: 48,
        level: 1,
        target: 1,
        activePhases: [0], // Blocked during phase 0
    },
];

function updateShiftingSand(dt) {
    sandShiftTimer -= dt;
    if (sandShiftTimer <= 0) {
        sandShiftTimer = SHIFT_INTERVAL;
        sandPhase = (sandPhase + 1) % 3;
        shiftBannerTimer = 2.4;
        for (const s of shiftingSandPaths) {
            s.target = s.activePhases.includes(sandPhase) ? 1 : 0;
        }
    }

    if (shiftBannerTimer > 0) {
        shiftBannerTimer = Math.max(0, shiftBannerTimer - dt);
    }

    for (const s of shiftingSandPaths) {
        const isTransitioning = Math.abs(s.level - s.target) > 0.005;
        if (isTransitioning) {
            s.level = moveToward(s.level, s.target, dt * 0.9);

                // Spawn swirling sand particles (capped for smooth performance)
                if (shiftParticles.length < 70 && Math.random() < 0.65) {
                    const cx = s.x + s.w / 2;
                    const cy = s.y + s.h / 2;
                    const rising = s.target > s.level;
                    const angle = Math.random() * Math.PI * 2;
                    const dist = rising ? 26 + Math.random() * 14 : 6 + Math.random() * 12;
                    shiftParticles.push({
                        x: cx + Math.cos(angle) * dist,
                        y: cy + Math.sin(angle) * (dist * 0.65),
                        vx: rising ? -Math.cos(angle) * 28 + 14 : Math.cos(angle) * 32 + 22,
                        vy: rising ? -Math.sin(angle) * 18 - 10 : Math.sin(angle) * 16 - 6,
                        r: 1.8 + Math.random() * 2.4,
                        life: 0.55,
                        maxLife: 0.55,
                        isOpenGlow: !rising && s.level < 0.45,
                    });
                }
            } else {
                s.level = s.target;
            }
        }

        for (let i = shiftParticles.length - 1; i >= 0; i--) {
            const p = shiftParticles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) {
                shiftParticles.splice(i, 1);
            }
        }
    }

    // Footstep sand dust puffs spawned while walking
    const footDust = [];

    // Scoring & Victory/Failure state
    let gameEnded = false;
    let cluesDiscoveredCount = 0;

    function showEndScreen(victory) {
        if (gameEnded) return;
        gameEnded = true;
        gameState.isRunning = false;
        keys.clear();

        if (victory) {
            gameState.score += 200; // Level completion bonus
            if (endTitle) endTitle.textContent = "Victory — Level Complete!";
            if (endSubtitle) endSubtitle.textContent = "You uncovered the clues, navigated the shifting sands, and recovered the relic.";
        } else {
            if (endTitle) endTitle.textContent = "Expedition Failed";
            if (endSubtitle) endSubtitle.textContent = "The desert sands claimed the ruins before the expedition finished.";
        }

        if (endScoreSummary) {
            const waystonesFound = routeWaystones.filter((w) => w.discovered).length;
            endScoreSummary.innerHTML =
                `Final Score: <strong>${gameState.score}</strong><br>` +
                `Clues Discovered: ${cluesDiscoveredCount} / ${ancientInscriptions.length}<br>` +
                `Waystones Found: ${waystonesFound} / ${routeWaystones.length}<br>` +
                `Sunspire Relic: ${hiddenRelic.collected ? "Recovered (+250)" : "Not Found"}`;
        }

        if (endOverlay) endOverlay.classList.remove("hidden");
        updateHud();
    }

    function restartGame() {
        gameEnded = false;
        cluesDiscoveredCount = 0;
        timeRemaining = 180;
        gameState.score = 0;
        gameState.hp = 100;
        gameState.isRunning = true;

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
        if (endOverlay) endOverlay.classList.add("hidden");
        updateHud();
    }

    if (restartBtn) {
        restartBtn.addEventListener("click", restartGame);
    }

    const hudRestartBtn = document.getElementById("hudRestartBtn");
    if (hudRestartBtn) {
        hudRestartBtn.addEventListener("click", restartGame);
    }

    // Press R to quickly restart the level
    window.addEventListener("keydown", (event) => {
        if (event.key.toLowerCase() === "r" && !event.ctrlKey && !event.metaKey) {
            restartGame();
        }
    });

    // Countdown timer & HUD state updater
    let timeRemaining = 180; // 3 minutes

    function formatTime(seconds) {
        const s = Math.max(0, Math.ceil(seconds));
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    function updateHud() {
        if (hpElement) hpElement.textContent = gameState.hp;
        if (scoreElement) scoreElement.textContent = gameState.score;
        if (levelElement) levelElement.textContent = 1;
        if (timerElement) timerElement.textContent = formatTime(timeRemaining);

        if (relicStatusElement) {
            if (hiddenRelic.collected) {
                relicStatusElement.textContent = "Collected";
            } else if (hiddenRelic.revealed) {
                relicStatusElement.textContent = "Revealed";
            } else {
                relicStatusElement.textContent = "Hidden";
            }
        }

        const discoveredWaystones = routeWaystones.filter((w) => w.discovered).length;
        const totalObjectives = routeWaystones.length + 1; // 3 waystones + 1 hidden relic
        const completed = discoveredWaystones + (hiddenRelic.collected ? 1 : 0);
        const pct = Math.min(100, Math.round((completed / totalObjectives) * 100));

        if (progressValueElement) progressValueElement.textContent = `${pct}%`;
        if (progressBarFillElement) progressBarFillElement.style.width = `${pct}%`;
    }

    // Track currently pressed keys
    const keys = new Set();

    function handleKeyDown(event) {
        const key = event.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
            event.preventDefault();
        }
        keys.add(key);
        const key = event.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
            event.preventDefault();
        }
        keys.add(key);
        const key = event.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
            event.preventDefault();
        }
        keys.add(key);
        const key = event.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
            event.preventDefault();
        }
        keys.add(key);
    }

    function handleKeyUp(event) {
        keys.delete(event.key.toLowerCase());
        keys.delete(event.key.toLowerCase());
        keys.delete(event.key.toLowerCase());
        keys.delete(event.key.toLowerCase());
    }

    function handleWindowBlur() {
        keys.clear();
        keys.clear();
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);

    // Update game logic
    // Offscreen static background canvas (dunes, sand ripples, rocky pathways, courtyard)
    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = GAME_WIDTH;
    bgCanvas.height = GAME_HEIGHT;
    const bgCtx = bgCanvas.getContext("2d");

    // World objects (colliders + drawables)
    const solids = [];
    const renderables = [];
    const braziers = [];
    const windTufts = [];

    // Floating wind-blown golden dust / sand motes
    const dustRng = createRng(90210);
    const dustMotes = Array.from({ length: 42 }, () => ({
        x: dustRng() * GAME_WIDTH,
        y: dustRng() * GAME_HEIGHT,
        r: 1 + dustRng() * 2.1,
        vx: 18 + dustRng() * 26,
        vy: 4 + dustRng() * 9,
        alpha: 0.16 + dustRng() * 0.28,
        phase: dustRng() * Math.PI * 2,
        x: dustRng() * GAME_WIDTH,
        y: dustRng() * GAME_HEIGHT,
        r: 1 + dustRng() * 2.1,
        vx: 18 + dustRng() * 26,
        vy: 4 + dustRng() * 9,
        alpha: 0.16 + dustRng() * 0.28,
        phase: dustRng() * Math.PI * 2,
        x: dustRng() * GAME_WIDTH,
        y: dustRng() * GAME_HEIGHT,
        r: 1 + dustRng() * 2.1,
        vx: 18 + dustRng() * 26,
        vy: 4 + dustRng() * 9,
        alpha: 0.16 + dustRng() * 0.28,
        phase: dustRng() * Math.PI * 2,
        x: dustRng() * GAME_WIDTH,
        y: dustRng() * GAME_HEIGHT,
        r: 1 + dustRng() * 2.1,
        vx: 18 + dustRng() * 26,
        vy: 4 + dustRng() * 9,
        alpha: 0.16 + dustRng() * 0.28,
        phase: dustRng() * Math.PI * 2,
    }));

    // Helper: draw rounded stone rectangle
    // Helper: draw rounded rectangle path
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

    // Helper: move current value smoothly toward target by maxDelta
    function moveToward(current, target, maxDelta) {
        if (Math.abs(target - current) <= maxDelta) return target;
        return current + Math.sign(target - current) * maxDelta;
        if (Math.abs(target - current) <= maxDelta) return target;
        return current + Math.sign(target - current) * maxDelta;
    }

    // ---------------------------------------------------------------------------
    // Static Desert Terrain Rendering (Sand Dunes, Ripples, Rocky Pathways, Plaza)
    // ---------------------------------------------------------------------------

    function buildDesertBackground() {
        const rng = createRng(42077);
        const rng = createRng(42077);
        const rng = createRng(42077);
        const rng = createRng(42077);

        // Warm golden desert base gradient
        const baseGrad = bgCtx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        baseGrad.addColorStop(0, "#e5b05c");
        baseGrad.addColorStop(0.35, "#efc46e");
        baseGrad.addColorStop(0.75, "#e7af58");
        baseGrad.addColorStop(1, "#cc893b");
        bgCtx.fillStyle = baseGrad;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        // Warm golden desert base gradient
        const baseGrad = bgCtx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        baseGrad.addColorStop(0, "#e5b05c");
        baseGrad.addColorStop(0.35, "#efc46e");
        baseGrad.addColorStop(0.75, "#e7af58");
        baseGrad.addColorStop(1, "#cc893b");
        bgCtx.fillStyle = baseGrad;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const baseGrad = bgCtx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        baseGrad.addColorStop(0, "#e5b05c");
        baseGrad.addColorStop(0.35, "#efc46e");
        baseGrad.addColorStop(0.75, "#e7af58");
        baseGrad.addColorStop(1, "#cc893b");
        bgCtx.fillStyle = baseGrad;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const baseGrad = bgCtx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        baseGrad.addColorStop(0, "#e5b05c");
        baseGrad.addColorStop(0.35, "#efc46e");
        baseGrad.addColorStop(0.75, "#e7af58");
        baseGrad.addColorStop(1, "#cc893b");
        bgCtx.fillStyle = baseGrad;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        // Layered flowing golden sand dunes
        const dunes = [
            {
                yBase: 86,
                c1: [240, 34],
                c2: [680, 128],
                endY: 74,
                lit: "#f6cf7f",
                shade: "#c98537",
                shadeH: 26,
            },
            {
                yBase: 165,
                c1: [290, 222],
                c2: [620, 118],
                endY: 182,
                lit: "#f4ca75",
                shade: "#c78235",
                shadeH: 30,
            },
            {
                yBase: 270,
                c1: [250, 210],
                c2: [700, 315],
                endY: 256,
                lit: "#f7d484",
                shade: "#c88134",
                shadeH: 34,
            },
            {
                yBase: 382,
                c1: [310, 442],
                c2: [660, 338],
                endY: 396,
                lit: "#f2c36b",
                shade: "#b9732b",
                shadeH: 36,
            },
            {
                yBase: 472,
                c1: [280, 434],
                c2: [690, 512],
                endY: 468,
                lit: "#ecc06a",
                shade: "#aa6725",
                shadeH: 30,
            },
        ];
        // Layered flowing golden sand dunes
        const dunes = [
            { yBase: 86, c1: [240, 34], c2: [680, 128], endY: 74, shadeH: 26 },
            { yBase: 165, c1: [290, 222], c2: [620, 118], endY: 182, shadeH: 30 },
            { yBase: 270, c1: [250, 210], c2: [700, 315], endY: 256, shadeH: 34 },
            { yBase: 382, c1: [310, 442], c2: [660, 338], endY: 396, shadeH: 36 },
            { yBase: 472, c1: [280, 434], c2: [690, 512], endY: 468, shadeH: 30 },
        ];
        const dunes = [
            { yBase: 86, c1: [240, 34], c2: [680, 128], endY: 74, shadeH: 26 },
            { yBase: 165, c1: [290, 222], c2: [620, 118], endY: 182, shadeH: 30 },
            { yBase: 270, c1: [250, 210], c2: [700, 315], endY: 256, shadeH: 34 },
            { yBase: 382, c1: [310, 442], c2: [660, 338], endY: 396, shadeH: 36 },
            { yBase: 472, c1: [280, 434], c2: [690, 512], endY: 468, shadeH: 30 },
        ];
        const dunes = [
            { yBase: 86, c1: [240, 34], c2: [680, 128], endY: 74, shadeH: 26 },
            { yBase: 165, c1: [290, 222], c2: [620, 118], endY: 182, shadeH: 30 },
            { yBase: 270, c1: [250, 210], c2: [700, 315], endY: 256, shadeH: 34 },
            { yBase: 382, c1: [310, 442], c2: [660, 338], endY: 396, shadeH: 36 },
            { yBase: 472, c1: [280, 434], c2: [690, 512], endY: 468, shadeH: 30 },
        ];

        for (const d of dunes) {
            // Leeward shaded slope below crest
            bgCtx.beginPath();
            bgCtx.moveTo(0, d.yBase);
            bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
            bgCtx.lineTo(GAME_WIDTH, d.endY + d.shadeH);
            bgCtx.bezierCurveTo(
                d.c2[0],
                d.c2[1] + d.shadeH * 1.15,
                d.c1[0],
                d.c1[1] + d.shadeH * 0.9,
                0,
                d.yBase + d.shadeH
            );
            bgCtx.closePath();
            const shadeGrad = bgCtx.createLinearGradient(0, d.yBase - 12, 0, d.yBase + d.shadeH + 20);
            shadeGrad.addColorStop(0, "rgba(176, 108, 38, 0.38)");
            shadeGrad.addColorStop(1, "rgba(176, 108, 38, 0)");
            bgCtx.fillStyle = shadeGrad;
            bgCtx.fill();
            for (const d of dunes) {
                bgCtx.beginPath();
                bgCtx.moveTo(0, d.yBase);
                bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                bgCtx.lineTo(GAME_WIDTH, d.endY + d.shadeH);
                bgCtx.bezierCurveTo(
                    d.c2[0],
                    d.c2[1] + d.shadeH * 1.15,
                    d.c1[0],
                    d.c1[1] + d.shadeH * 0.9,
                    0,
                    d.yBase + d.shadeH
                );
                bgCtx.closePath();
                const shadeGrad = bgCtx.createLinearGradient(0, d.yBase - 12, 0, d.yBase + d.shadeH + 20);
                shadeGrad.addColorStop(0, "rgba(176, 108, 38, 0.38)");
                shadeGrad.addColorStop(1, "rgba(176, 108, 38, 0)");
                bgCtx.fillStyle = shadeGrad;
                bgCtx.fill();
                for (const d of dunes) {
                    bgCtx.beginPath();
                    bgCtx.moveTo(0, d.yBase);
                    bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                    bgCtx.lineTo(GAME_WIDTH, d.endY + d.shadeH);
                    bgCtx.bezierCurveTo(
                        d.c2[0],
                        d.c2[1] + d.shadeH * 1.15,
                        d.c1[0],
                        d.c1[1] + d.shadeH * 0.9,
                        0,
                        d.yBase + d.shadeH
                    );
                    bgCtx.closePath();
                    const shadeGrad = bgCtx.createLinearGradient(0, d.yBase - 12, 0, d.yBase + d.shadeH + 20);
                    shadeGrad.addColorStop(0, "rgba(176, 108, 38, 0.38)");
                    shadeGrad.addColorStop(1, "rgba(176, 108, 38, 0)");
                    bgCtx.fillStyle = shadeGrad;
                    bgCtx.fill();
                    for (const d of dunes) {
                        bgCtx.beginPath();
                        bgCtx.moveTo(0, d.yBase);
                        bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                        bgCtx.lineTo(GAME_WIDTH, d.endY + d.shadeH);
                        bgCtx.bezierCurveTo(
                            d.c2[0],
                            d.c2[1] + d.shadeH * 1.15,
                            d.c1[0],
                            d.c1[1] + d.shadeH * 0.9,
                            0,
                            d.yBase + d.shadeH
                        );
                        bgCtx.closePath();
                        const shadeGrad = bgCtx.createLinearGradient(0, d.yBase - 12, 0, d.yBase + d.shadeH + 20);
                        shadeGrad.addColorStop(0, "rgba(176, 108, 38, 0.38)");
                        shadeGrad.addColorStop(1, "rgba(176, 108, 38, 0)");
                        bgCtx.fillStyle = shadeGrad;
                        bgCtx.fill();

                        // Sunlit ridge highlight along crest
                        bgCtx.beginPath();
                        bgCtx.moveTo(0, d.yBase);
                        bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                        bgCtx.strokeStyle = "rgba(255, 240, 190, 0.45)";
                        bgCtx.lineWidth = 4;
                        bgCtx.stroke();
                        // Sunlit ridge highlight along crest
                        bgCtx.beginPath();
                        bgCtx.moveTo(0, d.yBase);
                        bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                        bgCtx.strokeStyle = "rgba(255, 240, 190, 0.45)";
                        bgCtx.lineWidth = 4;
                        bgCtx.stroke();
                        bgCtx.beginPath();
                        bgCtx.moveTo(0, d.yBase);
                        bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                        bgCtx.strokeStyle = "rgba(255, 240, 190, 0.45)";
                        bgCtx.lineWidth = 4;
                        bgCtx.stroke();
                        bgCtx.beginPath();
                        bgCtx.moveTo(0, d.yBase);
                        bgCtx.bezierCurveTo(d.c1[0], d.c1[1], d.c2[0], d.c2[1], GAME_WIDTH, d.endY);
                        bgCtx.strokeStyle = "rgba(255, 240, 190, 0.45)";
                        bgCtx.lineWidth = 4;
                        bgCtx.stroke();

                        bgCtx.beginPath();
                        bgCtx.moveTo(0, d.yBase + 2);
                        bgCtx.bezierCurveTo(d.c1[0], d.c1[1] + 2, d.c2[0], d.c2[1] + 2, GAME_WIDTH, d.endY + 2);
                        bgCtx.strokeStyle = "rgba(165, 98, 32, 0.22)";
                        bgCtx.lineWidth = 2;
                        bgCtx.stroke();
                    }
                    bgCtx.beginPath();
                    bgCtx.moveTo(0, d.yBase + 2);
                    bgCtx.bezierCurveTo(d.c1[0], d.c1[1] + 2, d.c2[0], d.c2[1] + 2, GAME_WIDTH, d.endY + 2);
                    bgCtx.strokeStyle = "rgba(165, 98, 32, 0.22)";
                    bgCtx.lineWidth = 2;
                    bgCtx.stroke();
                }
                bgCtx.beginPath();
                bgCtx.moveTo(0, d.yBase + 2);
                bgCtx.bezierCurveTo(d.c1[0], d.c1[1] + 2, d.c2[0], d.c2[1] + 2, GAME_WIDTH, d.endY + 2);
                bgCtx.strokeStyle = "rgba(165, 98, 32, 0.22)";
                bgCtx.lineWidth = 2;
                bgCtx.stroke();
            }
            bgCtx.beginPath();
            bgCtx.moveTo(0, d.yBase + 2);
            bgCtx.bezierCurveTo(d.c1[0], d.c1[1] + 2, d.c2[0], d.c2[1] + 2, GAME_WIDTH, d.endY + 2);
            bgCtx.strokeStyle = "rgba(165, 98, 32, 0.22)";
            bgCtx.lineWidth = 2;
            bgCtx.stroke();
        }

        // Soft sunlit pools on upper dunes & subtle corner vignette
        const sunGlow = bgCtx.createRadialGradient(780, 70, 20, 780, 70, 420);
        sunGlow.addColorStop(0, "rgba(255, 244, 196, 0.32)");
        sunGlow.addColorStop(1, "rgba(255, 244, 196, 0)");
        bgCtx.fillStyle = sunGlow;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        // Soft sunlit pools on upper dunes
        const sunGlow = bgCtx.createRadialGradient(780, 70, 20, 780, 70, 420);
        sunGlow.addColorStop(0, "rgba(255, 244, 196, 0.32)");
        sunGlow.addColorStop(1, "rgba(255, 244, 196, 0)");
        bgCtx.fillStyle = sunGlow;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const sunGlow = bgCtx.createRadialGradient(780, 70, 20, 780, 70, 420);
        sunGlow.addColorStop(0, "rgba(255, 244, 196, 0.32)");
        sunGlow.addColorStop(1, "rgba(255, 244, 196, 0)");
        bgCtx.fillStyle = sunGlow;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const sunGlow = bgCtx.createRadialGradient(780, 70, 20, 780, 70, 420);
        sunGlow.addColorStop(0, "rgba(255, 244, 196, 0.32)");
        sunGlow.addColorStop(1, "rgba(255, 244, 196, 0)");
        bgCtx.fillStyle = sunGlow;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        // Wind-swept sand ripple lines
        bgCtx.lineCap = "round";
        for (let i = 0; i < 95; i++) {
            const rx = rng() * GAME_WIDTH;
            const ry = rng() * GAME_HEIGHT;
            const len = 26 + rng() * 58;
            const curve = (rng() - 0.5) * 10;
            bgCtx.beginPath();
            bgCtx.moveTo(rx, ry);
            bgCtx.quadraticCurveTo(rx + len / 2, ry + curve, rx + len, ry + 1);
            bgCtx.strokeStyle =
                i % 2 === 0 ? "rgba(255, 236, 178, 0.22)" : "rgba(160, 96, 32, 0.16)";
            bgCtx.lineWidth = 1.5;
            bgCtx.stroke();
        }
        // Wind-swept sand ripple lines
        bgCtx.lineCap = "round";
        for (let i = 0; i < 95; i++) {
            const rx = rng() * GAME_WIDTH;
            const ry = rng() * GAME_HEIGHT;
            const len = 26 + rng() * 58;
            const curve = (rng() - 0.5) * 10;
            bgCtx.beginPath();
            bgCtx.moveTo(rx, ry);
            bgCtx.quadraticCurveTo(rx + len / 2, ry + curve, rx + len, ry + 1);
            bgCtx.strokeStyle =
                i % 2 === 0 ? "rgba(255, 236, 178, 0.22)" : "rgba(160, 96, 32, 0.16)";
            bgCtx.lineWidth = 1.5;
            bgCtx.stroke();
        }
        bgCtx.lineCap = "round";
        for (let i = 0; i < 95; i++) {
            const rx = rng() * GAME_WIDTH;
            const ry = rng() * GAME_HEIGHT;
            const len = 26 + rng() * 58;
            const curve = (rng() - 0.5) * 10;
            bgCtx.beginPath();
            bgCtx.moveTo(rx, ry);
            bgCtx.quadraticCurveTo(rx + len / 2, ry + curve, rx + len, ry + 1);
            bgCtx.strokeStyle =
                i % 2 === 0 ? "rgba(255, 236, 178, 0.22)" : "rgba(160, 96, 32, 0.16)";
            bgCtx.lineWidth = 1.5;
            bgCtx.stroke();
        }
        bgCtx.lineCap = "round";
        for (let i = 0; i < 95; i++) {
            const rx = rng() * GAME_WIDTH;
            const ry = rng() * GAME_HEIGHT;
            const len = 26 + rng() * 58;
            const curve = (rng() - 0.5) * 10;
            bgCtx.beginPath();
            bgCtx.moveTo(rx, ry);
            bgCtx.quadraticCurveTo(rx + len / 2, ry + curve, rx + len, ry + 1);
            bgCtx.strokeStyle =
                i % 2 === 0 ? "rgba(255, 236, 178, 0.22)" : "rgba(160, 96, 32, 0.16)";
            bgCtx.lineWidth = 1.5;
            bgCtx.stroke();
        }

        // Fine sand grain speckles
        for (let i = 0; i < 1200; i++) {
            const sx = rng() * GAME_WIDTH;
            const sy = rng() * GAME_HEIGHT;
            const r = rng() < 0.8 ? 1 : 1.7;
            bgCtx.fillStyle =
                rng() < 0.45 ? "rgba(255, 244, 206, 0.3)" : "rgba(145, 86, 28, 0.22)";
            bgCtx.fillRect(sx, sy, r, r);
        }
        // Fine sand grain speckles
        for (let i = 0; i < 1200; i++) {
            const sx = rng() * GAME_WIDTH;
            const sy = rng() * GAME_HEIGHT;
            const r = rng() < 0.8 ? 1 : 1.7;
            bgCtx.fillStyle =
                rng() < 0.45 ? "rgba(255, 244, 206, 0.3)" : "rgba(145, 86, 28, 0.22)";
            bgCtx.fillRect(sx, sy, r, r);
        }
        for (let i = 0; i < 1200; i++) {
            const sx = rng() * GAME_WIDTH;
            const sy = rng() * GAME_HEIGHT;
            const r = rng() < 0.8 ? 1 : 1.7;
            bgCtx.fillStyle =
                rng() < 0.45 ? "rgba(255, 244, 206, 0.3)" : "rgba(145, 86, 28, 0.22)";
            bgCtx.fillRect(sx, sy, r, r);
        }
        for (let i = 0; i < 1200; i++) {
            const sx = rng() * GAME_WIDTH;
            const sy = rng() * GAME_HEIGHT;
            const r = rng() < 0.8 ? 1 : 1.7;
            bgCtx.fillStyle =
                rng() < 0.45 ? "rgba(255, 244, 206, 0.3)" : "rgba(145, 86, 28, 0.22)";
            bgCtx.fillRect(sx, sy, r, r);
        }

        // Subtle oasis depression on the lower-right corner (cool turquoise pool edge)
        drawOasisPool(bgCtx, 818, 434);
        // Oasis pool on lower right
        drawOasisPool(bgCtx, 818, 434);
        drawOasisPool(bgCtx, 818, 434);
        drawRockyPathway(bgCtx, rng);
        drawCentralCourtyard(bgCtx, 480, 316, rng);
        drawOasisPool(bgCtx, 818, 434);
        drawRockyPathway(bgCtx, rng);
        drawCentralCourtyard(bgCtx, 480, 316, rng);

        // Rocky compacted dirt under-paths
        drawRockyPathway(bgCtx, rng);
        // Rocky pathways
        drawRockyPathway(bgCtx, rng);
        for (let i = 0; i < 110; i++) {
            const px = rng() * GAME_WIDTH;
            const py = rng() * GAME_HEIGHT;
            const rx = 2 + rng() * 4.5;
            const ry = 1.5 + rng() * 2.8;
            const rot = rng() * Math.PI;
            bgCtx.fillStyle = "rgba(102, 62, 26, 0.35)";
            bgCtx.beginPath();
            bgCtx.ellipse(px + 1, py + 1.5, rx, ry, rot, 0, Math.PI * 2);
            bgCtx.fill();
            for (let i = 0; i < 110; i++) {
                const px = rng() * GAME_WIDTH;
                const py = rng() * GAME_HEIGHT;
                const rx = 2 + rng() * 4.5;
                const ry = 1.5 + rng() * 2.8;
                const rot = rng() * Math.PI;
                bgCtx.fillStyle = "rgba(102, 62, 26, 0.35)";
                bgCtx.beginPath();
                bgCtx.ellipse(px + 1, py + 1.5, rx, ry, rot, 0, Math.PI * 2);
                bgCtx.fill();

                // Ancient cracked sundial mosaic courtyard in the center
                drawCentralCourtyard(bgCtx, 480, 316, rng);
                // Ancient cracked sundial mosaic courtyard in the center
                drawCentralCourtyard(bgCtx, 480, 316, rng);
                bgCtx.fillStyle = rng() < 0.5 ? "#c9a87c" : "#b28e63";
                bgCtx.beginPath();
                bgCtx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
                bgCtx.fill();
            }
            bgCtx.fillStyle = rng() < 0.5 ? "#c9a87c" : "#b28e63";
            bgCtx.beginPath();
            bgCtx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
            bgCtx.fill();
        }

        // Scatter small pebbles along paths and ruins
        for (let i = 0; i < 110; i++) {
            const px = rng() * GAME_WIDTH;
            const py = rng() * GAME_HEIGHT;
            const rx = 2 + rng() * 4.5;
            const ry = 1.5 + rng() * 2.8;
            bgCtx.fillStyle = "rgba(102, 62, 26, 0.35)";
            bgCtx.beginPath();
            bgCtx.ellipse(px + 1, py + 1.5, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
            bgCtx.fill();
            // Scattered pebbles along paths and ruins
            for (let i = 0; i < 110; i++) {
                const px = rng() * GAME_WIDTH;
                const py = rng() * GAME_HEIGHT;
                const rx = 2 + rng() * 4.5;
                const ry = 1.5 + rng() * 2.8;
                const rot = rng() * Math.PI;
                bgCtx.fillStyle = "rgba(102, 62, 26, 0.35)";
                bgCtx.beginPath();
                bgCtx.ellipse(px + 1, py + 1.5, rx, ry, rot, 0, Math.PI * 2);
                bgCtx.fill();

                bgCtx.fillStyle = rng() < 0.5 ? "#c9a87c" : "#b28e63";
                bgCtx.beginPath();
                bgCtx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
                bgCtx.fill();
            }
            bgCtx.fillStyle = rng() < 0.5 ? "#c9a87c" : "#b28e63";
            bgCtx.beginPath();
            bgCtx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
            bgCtx.fill();
        }

        // Subtle warm atmospheric edge vignette
        const vignette = bgCtx.createRadialGradient(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.32,
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.68
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(62, 34, 14, 0.28)");
        bgCtx.fillStyle = vignette;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        // Subtle warm atmospheric edge vignette
        const vignette = bgCtx.createRadialGradient(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.32,
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.68
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(62, 34, 14, 0.28)");
        bgCtx.fillStyle = vignette;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const vignette = bgCtx.createRadialGradient(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.32,
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.68
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(62, 34, 14, 0.28)");
        bgCtx.fillStyle = vignette;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const vignette = bgCtx.createRadialGradient(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.32,
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH * 0.68
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(62, 34, 14, 0.28)");
        bgCtx.fillStyle = vignette;
        bgCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }

    function drawOasisPool(c, cx, cy) {
        // Damp darkened sand rim
        c.save();
        c.translate(cx, cy);
        c.scale(1.38, 0.78);
        c.save();
        c.translate(cx, cy);
        c.scale(1.38, 0.78);
        c.save();
        c.translate(cx, cy);
        c.scale(1.38, 0.78);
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
        const damp = c.createRadialGradient(0, 0, 34, 0, 0, 74);
        damp.addColorStop(0, "rgba(120, 78, 34, 0.65)");
        damp.addColorStop(0.68, "rgba(155, 102, 42, 0.35)");
        damp.addColorStop(1, "rgba(155, 102, 42, 0)");
        c.fillStyle = damp;
        c.beginPath();
        c.arc(0, 0, 74, 0, Math.PI * 2);
        c.fill();
        const damp = c.createRadialGradient(0, 0, 34, 0, 0, 74);
        damp.addColorStop(0, "rgba(120, 78, 34, 0.65)");
        damp.addColorStop(0.68, "rgba(155, 102, 42, 0.35)");
        damp.addColorStop(1, "rgba(155, 102, 42, 0)");
        c.fillStyle = damp;
        c.beginPath();
        c.arc(0, 0, 74, 0, Math.PI * 2);
        c.fill();
        const damp = c.createRadialGradient(0, 0, 34, 0, 0, 74);
        damp.addColorStop(0, "rgba(120, 78, 34, 0.65)");
        damp.addColorStop(0.68, "rgba(155, 102, 42, 0.35)");
        damp.addColorStop(1, "rgba(155, 102, 42, 0)");
        c.fillStyle = damp;
        c.beginPath();
        c.arc(0, 0, 74, 0, Math.PI * 2);
        c.fill();

        // Lush grass patches near water edge
        c.fillStyle = "rgba(86, 128, 62, 0.55)";
        c.beginPath();
        c.arc(0, 0, 56, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "rgba(86, 128, 62, 0.55)";
        c.beginPath();
        c.arc(0, 0, 56, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "rgba(86, 128, 62, 0.55)";
        c.beginPath();
        c.arc(0, 0, 56, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "rgba(86, 128, 62, 0.55)";
        c.beginPath();
        c.arc(0, 0, 56, 0, Math.PI * 2);
        c.fill();

        // Water body
        const water = c.createRadialGradient(-8, -10, 6, 0, 0, 48);
        water.addColorStop(0, "#5ad7c9");
        water.addColorStop(0.6, "#2c9e9a");
        water.addColorStop(1, "#1e6f72");
        c.fillStyle = water;
        c.beginPath();
        c.arc(0, 0, 46, 0, Math.PI * 2);
        c.fill();
        const water = c.createRadialGradient(-8, -10, 6, 0, 0, 48);
        water.addColorStop(0, "#5ad7c9");
        water.addColorStop(0.6, "#2c9e9a");
        water.addColorStop(1, "#1e6f72");
        c.fillStyle = water;
        c.beginPath();
        c.arc(0, 0, 46, 0, Math.PI * 2);
        c.fill();
        const water = c.createRadialGradient(-8, -10, 6, 0, 0, 48);
        water.addColorStop(0, "#5ad7c9");
        water.addColorStop(0.6, "#2c9e9a");
        water.addColorStop(1, "#1e6f72");
        c.fillStyle = water;
        c.beginPath();
        c.arc(0, 0, 46, 0, Math.PI * 2);
        c.fill();
        const water = c.createRadialGradient(-8, -10, 6, 0, 0, 48);
        water.addColorStop(0, "#5ad7c9");
        water.addColorStop(0.6, "#2c9e9a");
        water.addColorStop(1, "#1e6f72");
        c.fillStyle = water;
        c.beginPath();
        c.arc(0, 0, 46, 0, Math.PI * 2);
        c.fill();

        // Soft shoreline highlight
        c.strokeStyle = "rgba(225, 250, 245, 0.5)";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 41, -0.5, 2.2);
        c.stroke();
        c.restore();
        c.strokeStyle = "rgba(225, 250, 245, 0.5)";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 41, -0.5, 2.2);
        c.stroke();
        c.restore();
        c.strokeStyle = "rgba(225, 250, 245, 0.5)";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 41, -0.5, 2.2);
        c.stroke();
        c.restore();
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
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.save();
        c.translate(x, y);
        c.rotate(angle);

        // Embedded shadow
        c.fillStyle = "rgba(105, 62, 24, 0.38)";
        roundRectPath(c, -w / 2 + 2, -h / 2 + 3, w, h, 5);
        c.fill();
        c.fillStyle = "rgba(105, 62, 24, 0.38)";
        roundRectPath(c, -w / 2 + 2, -h / 2 + 3, w, h, 5);
        c.fill();
        c.fillStyle = "rgba(105, 62, 24, 0.38)";
        roundRectPath(c, -w / 2 + 2, -h / 2 + 3, w, h, 5);
        c.fill();
        c.fillStyle = "rgba(105, 62, 24, 0.38)";
        roundRectPath(c, -w / 2 + 2, -h / 2 + 3, w, h, 5);
        c.fill();

        // Base sandstone slab
        const shade = Math.floor(rng() * 18);
        c.fillStyle = `rgb(${212 - shade}, ${180 - shade}, ${132 - shade})`;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.fill();
        const shade = Math.floor(rng() * 18);
        c.fillStyle = `rgb(${212 - shade}, ${180 - shade}, ${132 - shade})`;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.fill();
        const shade = Math.floor(rng() * 18);
        c.fillStyle = `rgb(${212 - shade}, ${180 - shade}, ${132 - shade})`;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.fill();
        const shade = Math.floor(rng() * 18);
        c.fillStyle = `rgb(${212 - shade}, ${180 - shade}, ${132 - shade})`;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.fill();

        // Sunlit top bevel
        c.strokeStyle = "rgba(255, 238, 198, 0.55)";
        c.lineWidth = 1.5;
        c.strokeStyle = "rgba(255, 238, 198, 0.55)";
        c.lineWidth = 1.5;
        c.strokeStyle = "rgba(255, 238, 198, 0.55)";
        c.lineWidth = 1.5;
        c.strokeStyle = "rgba(255, 238, 198, 0.55)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-w / 2 + 4, -h / 2 + 2);
        c.lineTo(w / 2 - 4, -h / 2 + 2);
        c.stroke();

        if (rng() < 0.45) {
            c.strokeStyle = "rgba(104, 68, 36, 0.45)";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(-w / 2 + 4, -h / 2 + 2);
            c.lineTo(w / 2 - 4, -h / 2 + 2);
            c.moveTo(-w * 0.2, -h * 0.1);
            c.lineTo(w * 0.05, h * 0.15);
            c.lineTo(w * 0.25, h * 0.08);
            c.stroke();
        }

        if (rng() < 0.45) {
            c.strokeStyle = "rgba(104, 68, 36, 0.45)";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(-w / 2 + 4, -h / 2 + 2);
            c.lineTo(w / 2 - 4, -h / 2 + 2);
            c.moveTo(-w * 0.2, -h * 0.1);
            c.lineTo(w * 0.05, h * 0.15);
            c.lineTo(w * 0.25, h * 0.08);
            c.stroke();
        }

        if (rng() < 0.45) {
            c.strokeStyle = "rgba(104, 68, 36, 0.45)";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(-w / 2 + 4, -h / 2 + 2);
            c.lineTo(w / 2 - 4, -h / 2 + 2);
            c.moveTo(-w * 0.2, -h * 0.1);
            c.lineTo(w * 0.05, h * 0.15);
            c.lineTo(w * 0.25, h * 0.08);
            c.stroke();
        }

        // Subtle crack
        if (rng() < 0.45) {
            c.strokeStyle = "rgba(104, 68, 36, 0.45)";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(-w * 0.2, -h * 0.1);
            c.lineTo(w * 0.05, h * 0.15);
            c.lineTo(w * 0.25, h * 0.08);
            c.stroke();
        }

        c.strokeStyle = "rgba(116, 74, 38, 0.45)";
        c.lineWidth = 1;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.stroke();
        c.restore();
        c.strokeStyle = "rgba(116, 74, 38, 0.45)";
        c.lineWidth = 1;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.stroke();
        c.restore();
        c.strokeStyle = "rgba(116, 74, 38, 0.45)";
        c.lineWidth = 1;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.stroke();
        c.restore();
        c.strokeStyle = "rgba(116, 74, 38, 0.45)";
        c.lineWidth = 1;
        roundRectPath(c, -w / 2, -h / 2, w, h, 5);
        c.stroke();
        c.restore();
    }

    function drawStoneTrail(c, points, rng, spacing = 34, jitter = 12) {
        // Compacted sand bed
        c.save();
        c.beginPath();
        c.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            c.lineTo(points[i].x, points[i].y);
        }
        c.strokeStyle = "rgba(176, 118, 52, 0.42)";
        c.lineWidth = 54;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.stroke();
        c.restore();
        c.save();
        c.beginPath();
        c.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            c.lineTo(points[i].x, points[i].y);
        }
        c.strokeStyle = "rgba(176, 118, 52, 0.42)";
        c.lineWidth = 54;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.stroke();
        c.restore();
        c.save();
        c.beginPath();
        c.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            c.lineTo(points[i].x, points[i].y);
        }
        c.strokeStyle = "rgba(176, 118, 52, 0.42)";
        c.lineWidth = 54;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.stroke();
        c.restore();
        c.save();
        c.beginPath();
        c.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            c.lineTo(points[i].x, points[i].y);
        }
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
            const dist = Math.hypot(dx, dy);
            const steps = Math.max(1, Math.floor(dist / spacing));
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const px = a.x + dx * t + (rng() - 0.5) * jitter;
                const py = a.y + dy * t + (rng() - 0.5) * jitter;
                const w = 22 + rng() * 14;
                const h = 15 + rng() * 10;
                const ang = (rng() - 0.5) * 0.4;
                drawFlagstone(c, px, py, w, h, ang, rng);
            }
            for (let i = 0; i < points.length - 1; i++) {
                const a = points[i];
                const b = points[i + 1];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const steps = Math.max(1, Math.floor(dist / spacing));
                for (let s = 0; s <= steps; s++) {
                    const t = s / steps;
                    const px = a.x + dx * t + (rng() - 0.5) * jitter;
                    const py = a.y + dy * t + (rng() - 0.5) * jitter;
                    const w = 22 + rng() * 14;
                    const h = 15 + rng() * 10;
                    const ang = (rng() - 0.5) * 0.4;
                    drawFlagstone(c, px, py, w, h, ang, rng);
                }
            }
            for (let i = 0; i < points.length - 1; i++) {
                const a = points[i];
                const b = points[i + 1];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const steps = Math.max(1, Math.floor(dist / spacing));
                for (let s = 0; s <= steps; s++) {
                    const t = s / steps;
                    const px = a.x + dx * t + (rng() - 0.5) * jitter;
                    const py = a.y + dy * t + (rng() - 0.5) * jitter;
                    const w = 22 + rng() * 14;
                    const h = 15 + rng() * 10;
                    const ang = (rng() - 0.5) * 0.4;
                    drawFlagstone(c, px, py, w, h, ang, rng);
                }
            }
            for (let i = 0; i < points.length - 1; i++) {
                const a = points[i];
                const b = points[i + 1];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const steps = Math.max(1, Math.floor(dist / spacing));
                for (let s = 0; s <= steps; s++) {
                    const t = s / steps;
                    const px = a.x + dx * t + (rng() - 0.5) * jitter;
                    const py = a.y + dy * t + (rng() - 0.5) * jitter;
                    const w = 22 + rng() * 14;
                    const h = 15 + rng() * 10;
                    const ang = (rng() - 0.5) * 0.4;
                    drawFlagstone(c, px, py, w, h, ang, rng);
                }
            }
        }

        function drawRockyPathway(c, rng) {
            // Main path from bottom entrance up to central plaza and Sun Temple
            drawStoneTrail(
                c,
                [
                    { x: 478, y: 542 },
                    { x: 478, y: 455 },
                    { x: 480, y: 316 },
                    { x: 480, y: 175 },
                ],
                rng,
                30,
                14
            );
            // Main path from southern entrance up to central plaza and Sun Temple
            drawStoneTrail(
                c,
                [
                    { x: 478, y: 542 },
                    { x: 478, y: 455 },
                    { x: 480, y: 316 },
                    { x: 480, y: 175 },
                ],
                rng,
                30,
                14
            );
            function drawRockyPathway(c, rng) {
                drawStoneTrail(
                    c,
                    [
                        { x: 478, y: 542 },
                        { x: 478, y: 455 },
                        { x: 480, y: 316 },
                        { x: 480, y: 175 },
                    ],
                    rng,
                    30,
                    14
                );
                function drawRockyPathway(c, rng) {
                    drawStoneTrail(
                        c,
                        [
                            { x: 478, y: 542 },
                            { x: 478, y: 455 },
                            { x: 480, y: 316 },
                            { x: 480, y: 175 },
                        ],
                        rng,
                        30,
                        14
                    );

                    // West path branching to the Ancient Obelisk Shrine
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 330, y: 326 },
                            { x: 205, y: 270 },
                            { x: 158, y: 205 },
                        ],
                        rng,
                        32,
                        14
                    );
                    // West path branching to the Ancient Obelisk Shrine
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 330, y: 326 },
                            { x: 205, y: 270 },
                            { x: 158, y: 205 },
                        ],
                        rng,
                        32,
                        14
                    );
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 330, y: 326 },
                            { x: 205, y: 270 },
                            { x: 158, y: 205 },
                        ],
                        rng,
                        32,
                        14
                    );
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 330, y: 326 },
                            { x: 205, y: 270 },
                            { x: 158, y: 205 },
                        ],
                        rng,
                        32,
                        14
                    );

                    // East path winding toward the Ruined Pillars & Oasis
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 635, y: 318 },
                            { x: 750, y: 365 },
                        ],
                        rng,
                        34,
                        14
                    );
                    // East path winding toward the Ruined Pillars & Oasis
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 635, y: 318 },
                            { x: 750, y: 365 },
                        ],
                        rng,
                        34,
                        14
                    );
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 635, y: 318 },
                            { x: 750, y: 365 },
                        ],
                        rng,
                        34,
                        14
                    );
                    drawStoneTrail(
                        c,
                        [
                            { x: 480, y: 316 },
                            { x: 635, y: 318 },
                            { x: 750, y: 365 },
                        ],
                        rng,
                        34,
                        14
                    );

                    // Upper diagonal spur from west ruins toward the main temple
                    drawStoneTrail(
                        c,
                        [
                            { x: 205, y: 230 },
                            { x: 335, y: 200 },
                            { x: 455, y: 192 },
                        ],
                        rng,
                        36,
                        10
                    );
                    // Upper diagonal spur from west ruins toward the main temple
                    drawStoneTrail(
                        c,
                        [
                            { x: 205, y: 230 },
                            { x: 335, y: 200 },
                            { x: 455, y: 192 },
                        ],
                        rng,
                        36,
                        10
                    );
                }
                drawStoneTrail(
                    c,
                    [
                        { x: 205, y: 230 },
                        { x: 335, y: 200 },
                        { x: 455, y: 192 },
                    ],
                    rng,
                    36,
                    10
                );
            }
            drawStoneTrail(
                c,
                [
                    { x: 205, y: 230 },
                    { x: 335, y: 200 },
                    { x: 455, y: 192 },
                ],
                rng,
                36,
                10
            );
        }

        function drawCentralCourtyard(c, cx, cy, rng) {
            c.save();
            c.translate(cx, cy);
            c.scale(1.25, 0.78);
            c.save();
            c.translate(cx, cy);
            c.scale(1.25, 0.78);
            function drawCentralCourtyard(c, cx, cy, rng) {
                c.save();
                c.translate(cx, cy);
                c.scale(1.25, 0.78);
                function drawCentralCourtyard(c, cx, cy, rng) {
                    c.save();
                    c.translate(cx, cy);
                    c.scale(1.25, 0.78);

                    // Outer sunken stone ring shadow
                    c.fillStyle = "rgba(96, 56, 22, 0.36)";
                    c.beginPath();
                    c.arc(2, 4, 86, 0, Math.PI * 2);
                    c.fill();
                    c.fillStyle = "rgba(96, 56, 22, 0.36)";
                    c.beginPath();
                    c.arc(2, 4, 86, 0, Math.PI * 2);
                    c.fill();
                    c.fillStyle = "rgba(96, 56, 22, 0.36)";
                    c.beginPath();
                    c.arc(2, 4, 86, 0, Math.PI * 2);
                    c.fill();
                    c.fillStyle = "rgba(96, 56, 22, 0.36)";
                    c.beginPath();
                    c.arc(2, 4, 86, 0, Math.PI * 2);
                    c.fill();

                    // Sandstone plaza floor
                    const plazaGrad = c.createRadialGradient(-18, -18, 10, 0, 0, 84);
                    plazaGrad.addColorStop(0, "#dfbe89");
                    plazaGrad.addColorStop(0.75, "#c9a06a");
                    plazaGrad.addColorStop(1, "#a77c48");
                    c.fillStyle = plazaGrad;
                    c.beginPath();
                    c.arc(0, 0, 82, 0, Math.PI * 2);
                    c.fill();
                    const plazaGrad = c.createRadialGradient(-18, -18, 10, 0, 0, 84);
                    plazaGrad.addColorStop(0, "#dfbe89");
                    plazaGrad.addColorStop(0.75, "#c9a06a");
                    plazaGrad.addColorStop(1, "#a77c48");
                    c.fillStyle = plazaGrad;
                    c.beginPath();
                    c.arc(0, 0, 82, 0, Math.PI * 2);
                    c.fill();
                    const plazaGrad = c.createRadialGradient(-18, -18, 10, 0, 0, 84);
                    plazaGrad.addColorStop(0, "#dfbe89");
                    plazaGrad.addColorStop(0.75, "#c9a06a");
                    plazaGrad.addColorStop(1, "#a77c48");
                    c.fillStyle = plazaGrad;
                    c.beginPath();
                    c.arc(0, 0, 82, 0, Math.PI * 2);
                    c.fill();
                    const plazaGrad = c.createRadialGradient(-18, -18, 10, 0, 0, 84);
                    plazaGrad.addColorStop(0, "#dfbe89");
                    plazaGrad.addColorStop(0.75, "#c9a06a");
                    plazaGrad.addColorStop(1, "#a77c48");
                    c.fillStyle = plazaGrad;
                    c.beginPath();
                    c.arc(0, 0, 82, 0, Math.PI * 2);
                    c.fill();

                    // Carved sun-ring mosaic bands
                    c.strokeStyle = "#8a5f32";
                    c.lineWidth = 3;
                    c.beginPath();
                    c.arc(0, 0, 74, 0, Math.PI * 2);
                    c.stroke();
                    c.strokeStyle = "#8a5f32";
                    c.lineWidth = 3;
                    c.beginPath();
                    c.arc(0, 0, 74, 0, Math.PI * 2);
                    c.stroke();
                    c.strokeStyle = "#8a5f32";
                    c.lineWidth = 3;
                    c.beginPath();
                    c.arc(0, 0, 74, 0, Math.PI * 2);
                    c.stroke();
                    c.strokeStyle = "#8a5f32";
                    c.lineWidth = 3;
                    c.beginPath();
                    c.arc(0, 0, 74, 0, Math.PI * 2);
                    c.stroke();

                    c.strokeStyle = "rgba(52, 178, 168, 0.55)";
                    c.lineWidth = 3.5;
                    c.strokeStyle = "rgba(52, 178, 168, 0.55)";
                    c.lineWidth = 3.5;
                    c.beginPath();
                    c.arc(0, 0, 52, 0, Math.PI * 2);
                    c.stroke();
                    c.strokeStyle = "rgba(52, 178, 168, 0.55)";
                    c.lineWidth = 3.5;
                    c.beginPath();
                    c.arc(0, 0, 52, 0, Math.PI * 2);
                    c.stroke();
                    c.strokeStyle = "rgba(52, 178, 168, 0.55)";
                    c.lineWidth = 3.5;
                    c.beginPath();
                    c.arc(0, 0, 52, 0, Math.PI * 2);
                    c.stroke();

                    for (let i = 0; i < 8; i++) {
                        const a = (i * Math.PI) / 4;
                        c.beginPath();
                        c.arc(0, 0, 52, 0, Math.PI * 2);
                        c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
                        c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
                        c.strokeStyle = i % 2 === 0 ? "rgba(116, 76, 36, 0.5)" : "rgba(116, 76, 36, 0.28)";
                        c.lineWidth = 2;
                        c.stroke();
                    }
                    for (let i = 0; i < 8; i++) {
                        const a = (i * Math.PI) / 4;
                        c.beginPath();
                        c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
                        c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
                        c.strokeStyle = i % 2 === 0 ? "rgba(116, 76, 36, 0.5)" : "rgba(116, 76, 36, 0.28)";
                        c.lineWidth = 2;
                        c.stroke();
                    }
                    for (let i = 0; i < 8; i++) {
                        const a = (i * Math.PI) / 4;
                        c.beginPath();
                        c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
                        c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
                        c.strokeStyle = i % 2 === 0 ? "rgba(116, 76, 36, 0.5)" : "rgba(116, 76, 36, 0.28)";
                        c.lineWidth = 2;
                        c.stroke();
                    }

                    // Eight compass / sun rays
                    for (let i = 0; i < 8; i++) {
                        const a = (i * Math.PI) / 4;
                        c.beginPath();
                        c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
                        c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72);
                        c.strokeStyle = i % 2 === 0 ? "rgba(116, 76, 36, 0.5)" : "rgba(116, 76, 36, 0.28)";
                        c.lineWidth = 2;
                        c.stroke();
                    }
                    c.fillStyle = "#d99f42";
                    c.beginPath();
                    c.arc(0, 0, 18, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = "#6f4920";
                    c.lineWidth = 2;
                    c.stroke();
                    c.fillStyle = "#d99f42";
                    c.beginPath();
                    c.arc(0, 0, 18, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = "#6f4920";
                    c.lineWidth = 2;
                    c.stroke();
                    c.fillStyle = "#d99f42";
                    c.beginPath();
                    c.arc(0, 0, 18, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = "#6f4920";
                    c.lineWidth = 2;
                    c.stroke();

                    // Central carved sun disc
                    c.fillStyle = "#d99f42";
                    for (let i = 0; i < 6; i++) {
                        const a = rng() * Math.PI * 2;
                        const dx = Math.cos(a) * 66;
                        const dy = Math.sin(a) * 66;
                        c.fillStyle = "rgba(232, 180, 96, 0.58)";
                        c.beginPath();
                        c.arc(0, 0, 18, 0, Math.PI * 2);
                        c.arc(dx, dy, 16 + rng() * 14, 0, Math.PI * 2);
                        c.fill();
                        c.strokeStyle = "#6f4920";
                        c.lineWidth = 2;
                        c.stroke();
                    }
                    for (let i = 0; i < 6; i++) {
                        const a = rng() * Math.PI * 2;
                        const dx = Math.cos(a) * 66;
                        const dy = Math.sin(a) * 66;
                        c.fillStyle = "rgba(232, 180, 96, 0.58)";
                        c.beginPath();
                        c.arc(dx, dy, 16 + rng() * 14, 0, Math.PI * 2);
                        c.fill();
                    }
                    for (let i = 0; i < 6; i++) {
                        const a = rng() * Math.PI * 2;
                        const dx = Math.cos(a) * 66;
                        const dy = Math.sin(a) * 66;
                        c.fillStyle = "rgba(232, 180, 96, 0.58)";
                        c.beginPath();
                        c.arc(dx, dy, 16 + rng() * 14, 0, Math.PI * 2);
                        c.fill();
                    }

                    // Weathered sand drift encroaching on the edges
                    for (let i = 0; i < 6; i++) {
                        const a = rng() * Math.PI * 2;
                        const dx = Math.cos(a) * 66;
                        const dy = Math.sin(a) * 66;
                        c.fillStyle = "rgba(232, 180, 96, 0.58)";
                        c.beginPath();
                        c.arc(dx, dy, 16 + rng() * 14, 0, Math.PI * 2);
                        c.fill();
                    }
                    c.restore();
                }
                c.restore();
            }

            c.restore();
            c.restore();
        }
        // ---------------------------------------------------------------------------
        // Architecture, Ruins, Plants & Rocks Builders
        // ---------------------------------------------------------------------------
        // ---------------------------------------------------------------------------
        // Architecture, Ruins, Plants & Rocks Builders
        // ---------------------------------------------------------------------------

        // ---------------------------------------------------------------------------
        // Architecture, Ruins, Plants & Rocks Builders
        // ---------------------------------------------------------------------------
        function addSolid(x, y, w, h) {
            solids.push({ x, y, w, h });
        }
        function addSolid(x, y, w, h, type = "obstacle") {
            solids.push({ x, y, w, h, type });
        }

        function addSolid(x, y, w, h) {
            solids.push({ x, y, w, h });
            solids.push({ x, y, w, h });
        }
        function addTemple() {
            const tx = 350;
            const ty = 16;
            const tw = 260;
            const th = 148;
            function addTemple() {
                const tx = 350;
                const ty = 16;
                const tw = 260;
                const th = 148;

                function addTemple() {
                    const tx = 350;
                    const ty = 16;
                    const tw = 260;
                    const th = 148;
                    const tx = 350;
                    const ty = 16;
                    const tw = 260;
                    const th = 148;
                    addSolid(tx + 12, ty + 20, tw - 24, th - 36);
                    addSolid(tx + 12, ty + 20, tw - 24, th - 36, "temple");

                    // Solid upper temple body (leaves entrance steps walkable)
                    addSolid(tx + 12, ty + 20, tw - 24, th - 36);
                    addSolid(tx + 12, ty + 20, tw - 24, th - 36);
                    braziers.push({ x: 432, y: 158 });
                    braziers.push({ x: 528, y: 158 });
                    braziers.push({ x: 432, y: 158 });
                    braziers.push({ x: 528, y: 158 });
                    addSolid(422, 148, 20, 14, "brazier");
                    addSolid(518, 148, 20, 14, "brazier");

                    // Two side braziers flanking the temple doorway
                    braziers.push({ x: 432, y: 158 });
                    braziers.push({ x: 528, y: 158 });
                    braziers.push({ x: 432, y: 158 });
                    braziers.push({ x: 528, y: 158 });
                    renderables.push({
                        sortY: ty + th - 6,
                        draw(c, time) {
                            c.fillStyle = "rgba(88, 48, 18, 0.38)";
                            roundRectPath(c, tx - 14, ty + 24, tw + 34, th + 4, 10);
                            c.fill();
                            renderables.push({
                                sortY: ty + th - 6,
                                draw(c, time) {
                                    c.fillStyle = "rgba(88, 48, 18, 0.38)";
                                    roundRectPath(c, tx - 14, ty + 24, tw + 34, th + 4, 10);
                                    c.fill();

                                    renderables.push({
                                        sortY: ty + th - 6,
                                        draw(c, time) {
                                            // Wide cast shadow
                                            c.fillStyle = "rgba(88, 48, 18, 0.38)";
                                            roundRectPath(c, tx - 14, ty + 24, tw + 34, th + 4, 10);
                                            c.fill();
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
                                                    c.fillStyle = "#b5854f";
                                                    roundRectPath(c, tx - 10, ty + 106, tw + 20, 44, 5);
                                                    c.fill();
                                                    c.strokeStyle = "#6e4924";
                                                    c.lineWidth = 2;
                                                    c.stroke();

                                                    // Stepped foundation terrace
                                                    c.fillStyle = "#b5854f";
                                                    roundRectPath(c, tx - 10, ty + 106, tw + 20, 44, 5);
                                                    c.fill();
                                                    c.strokeStyle = "#6e4924";
                                                    c.lineWidth = 2;
                                                    c.stroke();
                                                    c.fillStyle = "#b5854f";
                                                    roundRectPath(c, tx - 10, ty + 106, tw + 20, 44, 5);
                                                    c.fill();
                                                    c.strokeStyle = "#6e4924";
                                                    c.lineWidth = 2;
                                                    c.stroke();
                                                    for (let s = 0; s < 4; s++) {
                                                        c.fillStyle = s % 2 === 0 ? "#e2be86" : "#cfa366";
                                                        c.fillRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                                                        c.lineWidth = 1;
                                                        c.strokeRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                    }
                                                    for (let s = 0; s < 4; s++) {
                                                        c.fillStyle = s % 2 === 0 ? "#e2be86" : "#cfa366";
                                                        c.fillRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                                                        c.lineWidth = 1;
                                                        c.strokeRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                    }

                                                    // Staircase leading to mysterious doorway
                                                    for (let s = 0; s < 4; s++) {
                                                        c.fillStyle = s % 2 === 0 ? "#e2be86" : "#cfa366";
                                                        c.fillRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                                                        c.lineWidth = 1;
                                                        c.strokeRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                    }
                                                    for (let s = 0; s < 4; s++) {
                                                        c.fillStyle = s % 2 === 0 ? "#e2be86" : "#cfa366";
                                                        c.fillRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                                                        c.lineWidth = 1;
                                                        c.strokeRect(444 - s * 4, 118 + s * 9, 72 + s * 8, 9);
                                                    }
                                                    const wallGrad = c.createLinearGradient(tx, ty + 20, tx, ty + 122);
                                                    wallGrad.addColorStop(0, "#d7ab6e");
                                                    wallGrad.addColorStop(1, "#aa7842");
                                                    c.fillStyle = wallGrad;
                                                    roundRectPath(c, tx, ty + 26, tw, 96, 4);
                                                    c.fill();
                                                    c.strokeStyle = "#6c4622";
                                                    c.lineWidth = 2;
                                                    c.stroke();
                                                    const wallGrad = c.createLinearGradient(tx, ty + 20, tx, ty + 122);
                                                    wallGrad.addColorStop(0, "#d7ab6e");
                                                    wallGrad.addColorStop(1, "#aa7842");
                                                    c.fillStyle = wallGrad;
                                                    roundRectPath(c, tx, ty + 26, tw, 96, 4);
                                                    c.fill();
                                                    c.strokeStyle = "#6c4622";
                                                    c.lineWidth = 2;
                                                    c.stroke();

                                                    // Main sandstone temple wall
                                                    const wallGrad = c.createLinearGradient(tx, ty + 20, tx, ty + 122);
                                                    wallGrad.addColorStop(0, "#d7ab6e");
                                                    wallGrad.addColorStop(1, "#aa7842");
                                                    c.fillStyle = wallGrad;
                                                    roundRectPath(c, tx, ty + 26, tw, 96, 4);
                                                    c.fill();
                                                    c.strokeStyle = "#6c4622";
                                                    c.lineWidth = 2;
                                                    c.stroke();
                                                    const wallGrad = c.createLinearGradient(tx, ty + 20, tx, ty + 122);
                                                    wallGrad.addColorStop(0, "#d7ab6e");
                                                    wallGrad.addColorStop(1, "#aa7842");
                                                    c.fillStyle = wallGrad;
                                                    roundRectPath(c, tx, ty + 26, tw, 96, 4);
                                                    c.fill();
                                                    c.strokeStyle = "#6c4622";
                                                    c.lineWidth = 2;
                                                    c.stroke();
                                                    c.fillStyle = "#e6c289";
                                                    c.fillRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.strokeStyle = "#6f4922";
                                                    c.strokeRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.fillStyle = "#e6c289";
                                                    c.fillRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.strokeStyle = "#6f4922";
                                                    c.strokeRect(tx - 6, ty + 16, tw + 12, 20);

                                                    // Upper stepped pyramid roof tier 1
                                                    c.fillStyle = "#e6c289";
                                                    c.fillRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.strokeStyle = "#6f4922";
                                                    c.strokeRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.fillStyle = "#e6c289";
                                                    c.fillRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.strokeStyle = "#6f4922";
                                                    c.strokeRect(tx - 6, ty + 16, tw + 12, 20);
                                                    c.fillStyle = "#efd09b";
                                                    c.fillRect(tx + 28, ty, tw - 56, 20);
                                                    c.strokeRect(tx + 28, ty, tw - 56, 20);
                                                    c.fillStyle = "#efd09b";
                                                    c.fillRect(tx + 28, ty, tw - 56, 20);
                                                    c.strokeRect(tx + 28, ty, tw - 56, 20);

                                                    // Upper stepped roof tier 2
                                                    c.fillStyle = "#efd09b";
                                                    c.fillRect(tx + 28, ty, tw - 56, 20);
                                                    c.strokeRect(tx + 28, ty, tw - 56, 20);
                                                    c.fillStyle = "#efd09b";
                                                    c.fillRect(tx + 28, ty, tw - 56, 20);
                                                    c.strokeRect(tx + 28, ty, tw - 56, 20);
                                                    c.fillStyle = "#8a5a2c";
                                                    c.fillRect(tx + 6, ty + 40, tw - 12, 8);
                                                    c.fillStyle = "#3eb5aa";
                                                    for (let gx = tx + 16; gx < tx + tw - 16; gx += 22) {
                                                        c.fillRect(gx, ty + 42, 10, 4);
                                                    }
                                                    c.fillStyle = "#8a5a2c";
                                                    c.fillRect(tx + 6, ty + 40, tw - 12, 8);
                                                    c.fillStyle = "#3eb5aa";
                                                    for (let gx = tx + 16; gx < tx + tw - 16; gx += 22) {
                                                        c.fillRect(gx, ty + 42, 10, 4);
                                                    }

                                                    // Carved frieze geometric pattern
                                                    c.fillStyle = "#8a5a2c";
                                                    c.fillRect(tx + 6, ty + 40, tw - 12, 8);
                                                    c.fillStyle = "#3eb5aa";
                                                    for (let gx = tx + 16; gx < tx + tw - 16; gx += 22) {
                                                        c.fillRect(gx, ty + 42, 10, 4);
                                                    }
                                                    c.fillStyle = "#8a5a2c";
                                                    c.fillRect(tx + 6, ty + 40, tw - 12, 8);
                                                    c.fillStyle = "#3eb5aa";
                                                    for (let gx = tx + 16; gx < tx + tw - 16; gx += 22) {
                                                        c.fillRect(gx, ty + 42, 10, 4);
                                                    }
                                                    const colXs = [tx + 20, tx + 62, tx + tw - 82, tx + tw - 40];
                                                    for (const cx of colXs) {
                                                        const colGrad = c.createLinearGradient(cx, 0, cx + 20, 0);
                                                        colGrad.addColorStop(0, "#edd09a");
                                                        colGrad.addColorStop(0.6, "#c99a5e");
                                                        colGrad.addColorStop(1, "#9b6c39");
                                                        c.fillStyle = colGrad;
                                                        c.fillRect(cx, ty + 48, 20, 74);
                                                        c.strokeStyle = "#6d4622";
                                                        c.lineWidth = 1.5;
                                                        c.strokeRect(cx, ty + 48, 20, 74);
                                                        const colXs = [tx + 20, tx + 62, tx + tw - 82, tx + tw - 40];
                                                        for (const cx of colXs) {
                                                            const colGrad = c.createLinearGradient(cx, 0, cx + 20, 0);
                                                            colGrad.addColorStop(0, "#edd09a");
                                                            colGrad.addColorStop(0.6, "#c99a5e");
                                                            colGrad.addColorStop(1, "#9b6c39");
                                                            c.fillStyle = colGrad;
                                                            c.fillRect(cx, ty + 48, 20, 74);
                                                            c.strokeStyle = "#6d4622";
                                                            c.lineWidth = 1.5;
                                                            c.strokeRect(cx, ty + 48, 20, 74);

                                                            // Flanking massive temple columns
                                                            const colXs = [tx + 20, tx + 62, tx + tw - 82, tx + tw - 40];
                                                            for (const cx of colXs) {
                                                                const colGrad = c.createLinearGradient(cx, 0, cx + 20, 0);
                                                                colGrad.addColorStop(0, "#edd09a");
                                                                colGrad.addColorStop(0.6, "#c99a5e");
                                                                colGrad.addColorStop(1, "#9b6c39");
                                                                c.fillStyle = colGrad;
                                                                c.fillRect(cx, ty + 48, 20, 74);
                                                                c.strokeStyle = "#6d4622";
                                                                c.lineWidth = 1.5;
                                                                c.strokeRect(cx, ty + 48, 20, 74);
                                                                const colXs = [tx + 20, tx + 62, tx + tw - 82, tx + tw - 40];
                                                                for (const cx of colXs) {
                                                                    const colGrad = c.createLinearGradient(cx, 0, cx + 20, 0);
                                                                    colGrad.addColorStop(0, "#edd09a");
                                                                    colGrad.addColorStop(0.6, "#c99a5e");
                                                                    colGrad.addColorStop(1, "#9b6c39");
                                                                    c.fillStyle = colGrad;
                                                                    c.fillRect(cx, ty + 48, 20, 74);
                                                                    c.strokeStyle = "#6d4622";
                                                                    c.lineWidth = 1.5;
                                                                    c.strokeRect(cx, ty + 48, 20, 74);
                                                                    c.fillStyle = "#f2d6a3";
                                                                    c.fillRect(cx - 3, ty + 46, 26, 7);
                                                                    c.strokeRect(cx - 3, ty + 46, 26, 7);
                                                                }
                                                                c.fillStyle = "#f2d6a3";
                                                                c.fillRect(cx - 3, ty + 46, 26, 7);
                                                                c.strokeRect(cx - 3, ty + 46, 26, 7);
                                                            }

                                                            // Column capital
                                                            c.fillStyle = "#f2d6a3";
                                                            c.fillRect(cx - 3, ty + 46, 26, 7);
                                                            c.strokeRect(cx - 3, ty + 46, 26, 7);
                                                        }
                                                        c.fillStyle = "#f2d6a3";
                                                        c.fillRect(cx - 3, ty + 46, 26, 7);
                                                        c.strokeRect(cx - 3, ty + 46, 26, 7);
                                                    }
                                                    const doorX = 452;
                                                    const doorY = 66;
                                                    const doorW = 56;
                                                    const doorH = 56;
                                                    const pulse = 0.72 + Math.sin(time * 2.4) * 0.22;
                                                    const doorX = 452;
                                                    const doorY = 66;
                                                    const doorW = 56;
                                                    const doorH = 56;
                                                    const pulse = 0.72 + Math.sin(time * 2.4) * 0.22;

                                                    // Mysterious glowing portal doorway
                                                    const doorX = 452;
                                                    const doorY = 66;
                                                    const doorW = 56;
                                                    const doorH = 56;
                                                    const pulse = 0.72 + Math.sin(time * 2.4) * 0.22;
                                                    const doorX = 452;
                                                    const doorY = 66;
                                                    const doorW = 56;
                                                    const doorH = 56;
                                                    const pulse = 0.72 + Math.sin(time * 2.4) * 0.22;
                                                    c.fillStyle = "#6b4826";
                                                    c.fillRect(doorX - 8, doorY - 10, doorW + 16, doorH + 10);
                                                    c.fillStyle = "#6b4826";
                                                    c.fillRect(doorX - 8, doorY - 10, doorW + 16, doorH + 10);

                                                    // Dark stone lintel frame
                                                    c.fillStyle = "#6b4826";
                                                    c.fillRect(doorX - 8, doorY - 10, doorW + 16, doorH + 10);
                                                    c.fillStyle = "#6b4826";
                                                    c.fillRect(doorX - 8, doorY - 10, doorW + 16, doorH + 10);
                                                    c.fillStyle = "#f0c259";
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY - 6, 11, 0, Math.PI * 2);
                                                    c.fill();
                                                    c.strokeStyle = "#6b4826";
                                                    c.stroke();
                                                    c.fillStyle = "#f0c259";
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY - 6, 11, 0, Math.PI * 2);
                                                    c.fill();
                                                    c.strokeStyle = "#6b4826";
                                                    c.stroke();

                                                    // Carved golden sun crest above doorway
                                                    c.fillStyle = "#f0c259";
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY - 6, 11, 0, Math.PI * 2);
                                                    c.fill();
                                                    c.strokeStyle = "#6b4826";
                                                    c.stroke();
                                                    c.fillStyle = "#f0c259";
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY - 6, 11, 0, Math.PI * 2);
                                                    c.fill();
                                                    c.strokeStyle = "#6b4826";
                                                    c.stroke();
                                                    c.fillStyle = "#0e2226";
                                                    c.beginPath();
                                                    c.moveTo(doorX, doorY + doorH);
                                                    c.lineTo(doorX, doorY + 18);
                                                    c.arc(doorX + doorW / 2, doorY + 18, doorW / 2, Math.PI, 0);
                                                    c.lineTo(doorX + doorW, doorY + doorH);
                                                    c.closePath();
                                                    c.fill();
                                                    c.fillStyle = "#0e2226";
                                                    c.beginPath();
                                                    c.moveTo(doorX, doorY + doorH);
                                                    c.lineTo(doorX, doorY + 18);
                                                    c.arc(doorX + doorW / 2, doorY + 18, doorW / 2, Math.PI, 0);
                                                    c.lineTo(doorX + doorW, doorY + doorH);
                                                    c.closePath();
                                                    c.fill();

                                                    // Inner portal darkness + eerie turquoise glow
                                                    c.fillStyle = "#0e2226";
                                                    c.beginPath();
                                                    c.moveTo(doorX, doorY + doorH);
                                                    c.lineTo(doorX, doorY + 18);
                                                    c.arc(doorX + doorW / 2, doorY + 18, doorW / 2, Math.PI, 0);
                                                    c.lineTo(doorX + doorW, doorY + doorH);
                                                    c.closePath();
                                                    c.fill();
                                                    c.fillStyle = "#0e2226";
                                                    c.beginPath();
                                                    c.moveTo(doorX, doorY + doorH);
                                                    c.lineTo(doorX, doorY + 18);
                                                    c.arc(doorX + doorW / 2, doorY + 18, doorW / 2, Math.PI, 0);
                                                    c.lineTo(doorX + doorW, doorY + doorH);
                                                    c.closePath();
                                                    c.fill();
                                                    const portalGlow = c.createRadialGradient(
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 18,
                                                        4,
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 22,
                                                        40
                                                    );
                                                    portalGlow.addColorStop(0, `rgba(98, 240, 224, ${0.78 * pulse})`);
                                                    portalGlow.addColorStop(0.55, `rgba(42, 168, 160, ${0.42 * pulse})`);
                                                    portalGlow.addColorStop(1, "rgba(16, 48, 52, 0)");
                                                    c.fillStyle = portalGlow;
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY + doorH - 20, 42, 0, Math.PI * 2);
                                                    c.fill();
                                                    const portalGlow = c.createRadialGradient(
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 18,
                                                        4,
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 22,
                                                        40
                                                    );
                                                    portalGlow.addColorStop(0, `rgba(98, 240, 224, ${0.78 * pulse})`);
                                                    portalGlow.addColorStop(0.55, `rgba(42, 168, 160, ${0.42 * pulse})`);
                                                    portalGlow.addColorStop(1, "rgba(16, 48, 52, 0)");
                                                    c.fillStyle = portalGlow;
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY + doorH - 20, 42, 0, Math.PI * 2);
                                                    c.fill();

                                                    const portalGlow = c.createRadialGradient(
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 18,
                                                        4,
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 22,
                                                        40
                                                    );
                                                    portalGlow.addColorStop(0, `rgba(98, 240, 224, ${0.78 * pulse})`);
                                                    portalGlow.addColorStop(0.55, `rgba(42, 168, 160, ${0.42 * pulse})`);
                                                    portalGlow.addColorStop(1, "rgba(16, 48, 52, 0)");
                                                    c.fillStyle = portalGlow;
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY + doorH - 20, 42, 0, Math.PI * 2);
                                                    c.fill();
                                                    const portalGlow = c.createRadialGradient(
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 18,
                                                        4,
                                                        doorX + doorW / 2,
                                                        doorY + doorH - 22,
                                                        40
                                                    );
                                                    portalGlow.addColorStop(0, `rgba(98, 240, 224, ${0.78 * pulse})`);
                                                    portalGlow.addColorStop(0.55, `rgba(42, 168, 160, ${0.42 * pulse})`);
                                                    portalGlow.addColorStop(1, "rgba(16, 48, 52, 0)");
                                                    c.fillStyle = portalGlow;
                                                    c.beginPath();
                                                    c.arc(doorX + doorW / 2, doorY + doorH - 20, 42, 0, Math.PI * 2);
                                                    c.fill();
                                                    c.fillStyle = `rgba(110, 248, 232, ${0.65 * pulse})`;
                                                    c.fillRect(doorX - 5, doorY + 14, 3, 7);
                                                    c.fillRect(doorX - 5, doorY + 26, 3, 7);
                                                    c.fillRect(doorX + doorW + 2, doorY + 14, 3, 7);
                                                    c.fillRect(doorX + doorW + 2, doorY + 26, 3, 7);
                                                },
                                            });
                                        }
      c.fillStyle = `rgba(110, 248, 232, ${0.65 * pulse})`;
                                        c.fillRect(doorX - 5, doorY + 14, 3, 7);
                                        c.fillRect(doorX - 5, doorY + 26, 3, 7);
                                        c.fillRect(doorX + doorW + 2, doorY + 14, 3, 7);
                                        c.fillRect(doorX + doorW + 2, doorY + 26, 3, 7);
                                    },
  });
                        }

                        // Tiny glowing glyphs on lintel
                        c.fillStyle = `rgba(110, 248, 232, ${0.65 * pulse})`;
                        c.fillRect(doorX - 5, doorY + 14, 3, 7);
                        c.fillRect(doorX - 5, doorY + 26, 3, 7);
                        c.fillRect(doorX + doorW + 2, doorY + 14, 3, 7);
                        c.fillRect(doorX + doorW + 2, doorY + 26, 3, 7);
                    },
                });
                c.fillStyle = `rgba(110, 248, 232, ${0.65 * pulse})`;
                c.fillRect(doorX - 5, doorY + 14, 3, 7);
                c.fillRect(doorX - 5, doorY + 26, 3, 7);
                c.fillRect(doorX + doorW + 2, doorY + 14, 3, 7);
                c.fillRect(doorX + doorW + 2, doorY + 26, 3, 7);
            },
        });
    }
    function addObeliskShrine() {
        const ox = 152;
        const oy = 186;
        addSolid(ox - 24, oy - 14, 48, 26);
        const ox = 152;
        const oy = 186;
        addSolid(ox - 24, oy - 14, 48, 26, "shrine");

        function addObeliskShrine() {
            const ox = 152;
            const oy = 186;
            addSolid(ox - 24, oy - 14, 48, 26);
            const ox = 152;
            const oy = 186;
            addSolid(ox - 24, oy - 14, 48, 26);
            renderables.push({
                sortY: oy + 12,
                draw(c, time) {
                    const pulse = 0.65 + Math.sin(time * 2.1 + 1.1) * 0.3;
                    renderables.push({
                        sortY: oy + 12,
                        draw(c, time) {
                            const pulse = 0.65 + Math.sin(time * 2.1 + 1.1) * 0.3;

                            renderables.push({
                                sortY: oy + 12,
                                draw(c, time) {
                                    const pulse = 0.65 + Math.sin(time * 2.1 + 1.1) * 0.3;
                                    renderables.push({
                                        sortY: oy + 12,
                                        draw(c, time) {
                                            const pulse = 0.65 + Math.sin(time * 2.1 + 1.1) * 0.3;
                                            c.fillStyle = "rgba(88, 48, 18, 0.36)";
                                            c.beginPath();
                                            c.ellipse(ox + 16, oy + 6, 44, 18, 0.08, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "rgba(88, 48, 18, 0.36)";
                                            c.beginPath();
                                            c.ellipse(ox + 16, oy + 6, 44, 18, 0.08, 0, Math.PI * 2);
                                            c.fill();

                                            // Pedestal shadow
                                            c.fillStyle = "rgba(88, 48, 18, 0.36)";
                                            c.beginPath();
                                            c.ellipse(ox + 16, oy + 6, 44, 18, 0.08, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "rgba(88, 48, 18, 0.36)";
                                            c.beginPath();
                                            c.ellipse(ox + 16, oy + 6, 44, 18, 0.08, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "#b98a55";
                                            c.beginPath();
                                            c.ellipse(ox, oy, 38, 17, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.strokeStyle = "#6c4823";
                                            c.lineWidth = 1.5;
                                            c.stroke();
                                            c.fillStyle = "#b98a55";
                                            c.beginPath();
                                            c.ellipse(ox, oy, 38, 17, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.strokeStyle = "#6c4823";
                                            c.lineWidth = 1.5;
                                            c.stroke();

                                            // Stepped circular shrine base
                                            c.fillStyle = "#b98a55";
                                            c.beginPath();
                                            c.ellipse(ox, oy, 38, 17, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.strokeStyle = "#6c4823";
                                            c.lineWidth = 1.5;
                                            c.stroke();
                                            c.fillStyle = "#b98a55";
                                            c.beginPath();
                                            c.ellipse(ox, oy, 38, 17, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.strokeStyle = "#6c4823";
                                            c.lineWidth = 1.5;
                                            c.stroke();
                                            c.fillStyle = "#d9b37c";
                                            c.beginPath();
                                            c.ellipse(ox, oy - 6, 26, 12, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.stroke();
                                            c.fillStyle = "#d9b37c";
                                            c.beginPath();
                                            c.ellipse(ox, oy - 6, 26, 12, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.stroke();

                                            c.fillStyle = "#d9b37c";
                                            c.beginPath();
                                            c.ellipse(ox, oy - 6, 26, 12, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.stroke();
                                            c.fillStyle = "#d9b37c";
                                            c.beginPath();
                                            c.ellipse(ox, oy - 6, 26, 12, 0, 0, Math.PI * 2);
                                            c.fill();
                                            c.stroke();
                                            const obGrad = c.createLinearGradient(ox - 12, 0, ox + 12, 0);
                                            obGrad.addColorStop(0, "#ebd09c");
                                            obGrad.addColorStop(0.55, "#c59862");
                                            obGrad.addColorStop(1, "#8f6537");
                                            c.fillStyle = obGrad;
                                            c.beginPath();
                                            c.moveTo(ox - 13, oy - 6);
                                            c.lineTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.lineTo(ox + 13, oy - 6);
                                            c.closePath();
                                            c.fill();
                                            c.strokeStyle = "#6a4522";
                                            c.lineWidth = 1.6;
                                            c.stroke();
                                            const obGrad = c.createLinearGradient(ox - 12, 0, ox + 12, 0);
                                            obGrad.addColorStop(0, "#ebd09c");
                                            obGrad.addColorStop(0.55, "#c59862");
                                            obGrad.addColorStop(1, "#8f6537");
                                            c.fillStyle = obGrad;
                                            c.beginPath();
                                            c.moveTo(ox - 13, oy - 6);
                                            c.lineTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.lineTo(ox + 13, oy - 6);
                                            c.closePath();
                                            c.fill();
                                            c.strokeStyle = "#6a4522";
                                            c.lineWidth = 1.6;
                                            c.stroke();

                                            // Tall tapered sandstone obelisk
                                            const obGrad = c.createLinearGradient(ox - 12, 0, ox + 12, 0);
                                            obGrad.addColorStop(0, "#ebd09c");
                                            obGrad.addColorStop(0.55, "#c59862");
                                            obGrad.addColorStop(1, "#8f6537");
                                            c.fillStyle = obGrad;
                                            c.beginPath();
                                            c.moveTo(ox - 13, oy - 6);
                                            c.lineTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.lineTo(ox + 13, oy - 6);
                                            c.closePath();
                                            c.fill();
                                            c.strokeStyle = "#6a4522";
                                            c.lineWidth = 1.6;
                                            c.stroke();
                                            const obGrad = c.createLinearGradient(ox - 12, 0, ox + 12, 0);
                                            obGrad.addColorStop(0, "#ebd09c");
                                            obGrad.addColorStop(0.55, "#c59862");
                                            obGrad.addColorStop(1, "#8f6537");
                                            c.fillStyle = obGrad;
                                            c.beginPath();
                                            c.moveTo(ox - 13, oy - 6);
                                            c.lineTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.lineTo(ox + 13, oy - 6);
                                            c.closePath();
                                            c.fill();
                                            c.strokeStyle = "#6a4522";
                                            c.lineWidth = 1.6;
                                            c.stroke();
                                            c.fillStyle = "#f2c65e";
                                            c.beginPath();
                                            c.moveTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                            c.fillStyle = "#f2c65e";
                                            c.beginPath();
                                            c.moveTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();

                                            // Pyramidion gold tip highlight
                                            c.fillStyle = "#f2c65e";
                                            c.beginPath();
                                            c.moveTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                            c.fillStyle = "#f2c65e";
                                            c.beginPath();
                                            c.moveTo(ox - 9, oy - 86);
                                            c.lineTo(ox, oy - 104);
                                            c.lineTo(ox + 9, oy - 86);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                            c.strokeStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                                            c.lineWidth = 2;
                                            c.beginPath();
                                            c.moveTo(ox, oy - 74);
                                            c.lineTo(ox, oy - 56);
                                            c.moveTo(ox - 4, oy - 65);
                                            c.lineTo(ox + 4, oy - 65);
                                            c.stroke();
                                            c.strokeStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                                            c.lineWidth = 2;
                                            c.beginPath();
                                            c.moveTo(ox, oy - 74);
                                            c.lineTo(ox, oy - 56);
                                            c.moveTo(ox - 4, oy - 65);
                                            c.lineTo(ox + 4, oy - 65);
                                            c.stroke();

                                            // Mysterious glowing rune carvings
                                            c.strokeStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                                            c.lineWidth = 2;
                                            c.beginPath();
                                            c.moveTo(ox, oy - 74);
                                            c.lineTo(ox, oy - 56);
                                            c.moveTo(ox - 4, oy - 65);
                                            c.lineTo(ox + 4, oy - 65);
                                            c.stroke();
                                            c.strokeStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                                            c.lineWidth = 2;
                                            c.beginPath();
                                            c.moveTo(ox, oy - 74);
                                            c.lineTo(ox, oy - 56);
                                            c.moveTo(ox - 4, oy - 65);
                                            c.lineTo(ox + 4, oy - 65);
                                            c.stroke();
                                            c.fillStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                                            c.fillRect(ox - 3, oy - 48, 6, 4);
                                            c.fillRect(ox - 2, oy - 38, 4, 8);
                                            c.fillRect(ox - 4, oy - 24, 8, 3);
                                        },
                                    });
                                }
      c.fillStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                                c.fillRect(ox - 3, oy - 48, 6, 4);
                                c.fillRect(ox - 2, oy - 38, 4, 8);
                                c.fillRect(ox - 4, oy - 24, 8, 3);
                            },
  });
                }

                        c.fillStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
                c.fillRect(ox - 3, oy - 48, 6, 4);
                c.fillRect(ox - 2, oy - 38, 4, 8);
                c.fillRect(ox - 4, oy - 24, 8, 3);
            },
                });
        c.fillStyle = `rgba(92, 240, 224, ${0.85 * pulse})`;
        c.fillRect(ox - 3, oy - 48, 6, 4);
        c.fillRect(ox - 2, oy - 38, 4, 8);
        c.fillRect(ox - 4, oy - 24, 8, 3);
    },
});
    }
function addPillar(x, y, height = 58, broken = false) {
    addSolid(x - 13, y - 9, 26, 18);
    addSolid(x - 13, y - 9, 26, 18, "pillar");

    function addPillar(x, y, height = 58, broken = false) {
        addSolid(x - 13, y - 9, 26, 18);
        addSolid(x - 13, y - 9, 26, 18);
        renderables.push({
            sortY: y + 8,
            draw(c) {
                c.fillStyle = "rgba(92, 52, 20, 0.34)";
                c.beginPath();
                c.moveTo(x - 10, y);
                c.lineTo(x + height * 0.72, y + height * 0.2);
                c.lineTo(x + height * 0.72 + 12, y + height * 0.2 + 10);
                c.lineTo(x + 10, y + 8);
                c.closePath();
                c.fill();
                renderables.push({
                    sortY: y + 8,
                    draw(c) {
                        c.fillStyle = "rgba(92, 52, 20, 0.34)";
                        c.beginPath();
                        c.moveTo(x - 10, y);
                        c.lineTo(x + height * 0.72, y + height * 0.2);
                        c.lineTo(x + height * 0.72 + 12, y + height * 0.2 + 10);
                        c.lineTo(x + 10, y + 8);
                        c.closePath();
                        c.fill();

                        renderables.push({
                            sortY: y + 8,
                            draw(c) {
                                // Long warm desert cast shadow
                                c.fillStyle = "rgba(92, 52, 20, 0.34)";
                                c.beginPath();
                                c.moveTo(x - 10, y);
                                c.lineTo(x + height * 0.72, y + height * 0.2);
                                c.lineTo(x + height * 0.72 + 12, y + height * 0.2 + 10);
                                c.lineTo(x + 10, y + 8);
                                c.closePath();
                                c.fill();
                                renderables.push({
                                    sortY: y + 8,
                                    draw(c) {
                                        c.fillStyle = "rgba(92, 52, 20, 0.34)";
                                        c.beginPath();
                                        c.moveTo(x - 10, y);
                                        c.lineTo(x + height * 0.72, y + height * 0.2);
                                        c.lineTo(x + height * 0.72 + 12, y + height * 0.2 + 10);
                                        c.lineTo(x + 10, y + 8);
                                        c.closePath();
                                        c.fill();
                                        c.fillStyle = "#b88954";
                                        c.fillRect(x - 14, y - 8, 28, 15);
                                        c.strokeStyle = "#6e4924";
                                        c.lineWidth = 1.5;
                                        c.strokeRect(x - 14, y - 8, 28, 15);
                                        c.fillStyle = "#b88954";
                                        c.fillRect(x - 14, y - 8, 28, 15);
                                        c.strokeStyle = "#6e4924";
                                        c.lineWidth = 1.5;
                                        c.strokeRect(x - 14, y - 8, 28, 15);

                                        // Plinth base
                                        c.fillStyle = "#b88954";
                                        c.fillRect(x - 14, y - 8, 28, 15);
                                        c.strokeStyle = "#6e4924";
                                        c.lineWidth = 1.5;
                                        c.strokeRect(x - 14, y - 8, 28, 15);
                                        c.fillStyle = "#b88954";
                                        c.fillRect(x - 14, y - 8, 28, 15);
                                        c.strokeStyle = "#6e4924";
                                        c.lineWidth = 1.5;
                                        c.strokeRect(x - 14, y - 8, 28, 15);
                                        const grad = c.createLinearGradient(x - 10, 0, x + 10, 0);
                                        grad.addColorStop(0, "#f0d4a0");
                                        grad.addColorStop(0.6, "#cda064");
                                        grad.addColorStop(1, "#9a6b38");
                                        c.fillStyle = grad;
                                        const grad = c.createLinearGradient(x - 10, 0, x + 10, 0);
                                        grad.addColorStop(0, "#f0d4a0");
                                        grad.addColorStop(0.6, "#cda064");
                                        grad.addColorStop(1, "#9a6b38");
                                        c.fillStyle = grad;

                                        // Column shaft
                                        const grad = c.createLinearGradient(x - 10, 0, x + 10, 0);
                                        grad.addColorStop(0, "#f0d4a0");
                                        grad.addColorStop(0.6, "#cda064");
                                        grad.addColorStop(1, "#9a6b38");
                                        c.fillStyle = grad;
                                        const grad = c.createLinearGradient(x - 10, 0, x + 10, 0);
                                        grad.addColorStop(0, "#f0d4a0");
                                        grad.addColorStop(0.6, "#cda064");
                                        grad.addColorStop(1, "#9a6b38");
                                        c.fillStyle = grad;
                                        if (broken) {
                                            c.beginPath();
                                            c.moveTo(x - 10, y - 6);
                                            c.lineTo(x - 10, y - height);
                                            c.lineTo(x - 2, y - height - 6);
                                            c.lineTo(x + 4, y - height + 4);
                                            c.lineTo(x + 10, y - height - 2);
                                            c.lineTo(x + 10, y - 6);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                        } else {
                                            c.fillRect(x - 10, y - height, 20, height - 6);
                                            c.strokeRect(x - 10, y - height, 20, height - 6);
                                            c.fillStyle = "#f2d8a6";
                                            c.fillRect(x - 13, y - height - 7, 26, 8);
                                            c.strokeRect(x - 13, y - height - 7, 26, 8);
                                        }

                                        if (broken) {
                                            c.beginPath();
                                            c.moveTo(x - 10, y - 6);
                                            c.lineTo(x - 10, y - height);
                                            c.lineTo(x - 2, y - height - 6);
                                            c.lineTo(x + 4, y - height + 4);
                                            c.lineTo(x + 10, y - height - 2);
                                            c.lineTo(x + 10, y - 6);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                        } else {
                                            c.fillRect(x - 10, y - height, 20, height - 6);
                                            c.strokeRect(x - 10, y - height, 20, height - 6);
                                            // Capital
                                            c.fillStyle = "#f2d8a6";
                                            c.fillRect(x - 13, y - height - 7, 26, 8);
                                            c.strokeRect(x - 13, y - height - 7, 26, 8);
                                        }
                                        if (broken) {
                                            c.beginPath();
                                            c.moveTo(x - 10, y - 6);
                                            c.lineTo(x - 10, y - height);
                                            c.lineTo(x - 2, y - height - 6);
                                            c.lineTo(x + 4, y - height + 4);
                                            c.lineTo(x + 10, y - height - 2);
                                            c.lineTo(x + 10, y - 6);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                        } else {
                                            c.fillRect(x - 10, y - height, 20, height - 6);
                                            c.strokeRect(x - 10, y - height, 20, height - 6);
                                            c.fillStyle = "#f2d8a6";
                                            c.fillRect(x - 13, y - height - 7, 26, 8);
                                            c.strokeRect(x - 13, y - height - 7, 26, 8);
                                        }
                                        c.strokeStyle = "rgba(105, 68, 32, 0.35)";
                                        c.lineWidth = 1;
                                        c.beginPath();
                                        c.moveTo(x - 4, y - height + 4);
                                        c.lineTo(x - 4, y - 8);
                                        c.moveTo(x + 4, y - height + 4);
                                        c.lineTo(x + 4, y - 8);
                                        c.stroke();
                                    },
                                });
                            }

                        // Vertical fluting lines
                        c.strokeStyle = "rgba(105, 68, 32, 0.35)";
                            c.lineWidth = 1;
                            c.beginPath();
                            c.moveTo(x - 4, y - height + 4);
                            c.lineTo(x - 4, y - 8);
                            c.moveTo(x + 4, y - height + 4);
                            c.lineTo(x + 4, y - 8);
                            c.stroke();
                        },
                });
                c.strokeStyle = "rgba(105, 68, 32, 0.35)";
                c.lineWidth = 1;
                if (broken) {
                    c.beginPath();
                    c.moveTo(x - 4, y - height + 4);
                    c.lineTo(x - 4, y - 8);
                    c.moveTo(x + 4, y - height + 4);
                    c.lineTo(x + 4, y - 8);
                    c.moveTo(x - 10, y - 6);
                    c.lineTo(x - 10, y - height);
                    c.lineTo(x - 2, y - height - 6);
                    c.lineTo(x + 4, y - height + 4);
                    c.lineTo(x + 10, y - height - 2);
                    c.lineTo(x + 10, y - 6);
                    c.closePath();
                    c.fill();
                    c.stroke();
                } else {
                    c.fillRect(x - 10, y - height, 20, height - 6);
                    c.strokeRect(x - 10, y - height, 20, height - 6);
                    c.fillStyle = "#f2d8a6";
                    c.fillRect(x - 13, y - height - 7, 26, 8);
                    c.strokeRect(x - 13, y - height - 7, 26, 8);
                }

                c.strokeStyle = "rgba(105, 68, 32, 0.35)";
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(x - 4, y - height + 4);
                c.lineTo(x - 4, y - 8);
                c.moveTo(x + 4, y - height + 4);
                c.lineTo(x + 4, y - 8);
                c.stroke();
            },
        });
    }
});
}

function addFallenColumn(x, y, angle = 0.25) {
    addSolid(x - 22, y - 8, 44, 16);
    addSolid(x - 22, y - 8, 44, 16, "pillar");

    function addFallenColumn(x, y, angle = 0.25) {
        addSolid(x - 22, y - 8, 44, 16);
        addSolid(x - 22, y - 8, 44, 16);
        renderables.push({
            sortY: y + 8,
            draw(c) {
                c.save();
                c.translate(x, y);
                c.rotate(angle);
                renderables.push({
                    sortY: y + 8,
                    draw(c) {
                        c.save();
                        c.translate(x, y);
                        c.rotate(angle);

                        renderables.push({
                            sortY: y + 8,
                            draw(c) {
                                c.save();
                                c.translate(x, y);
                                c.rotate(angle);
                                renderables.push({
                                    sortY: y + 8,
                                    draw(c) {
                                        c.save();
                                        c.translate(x, y);
                                        c.rotate(angle);
                                        c.fillStyle = "rgba(92, 52, 20, 0.35)";
                                        roundRectPath(c, -22, -6, 48, 18, 6);
                                        c.fill();
                                        c.fillStyle = "rgba(92, 52, 20, 0.35)";
                                        roundRectPath(c, -22, -6, 48, 18, 6);
                                        c.fill();

                                        // Shadow
                                        c.fillStyle = "rgba(92, 52, 20, 0.35)";
                                        roundRectPath(c, -22, -6, 48, 18, 6);
                                        c.fill();
                                        c.fillStyle = "rgba(92, 52, 20, 0.35)";
                                        roundRectPath(c, -22, -6, 48, 18, 6);
                                        c.fill();
                                        const grad = c.createLinearGradient(0, -10, 0, 10);
                                        grad.addColorStop(0, "#efd39f");
                                        grad.addColorStop(0.55, "#c99a5d");
                                        grad.addColorStop(1, "#946636");
                                        c.fillStyle = grad;
                                        roundRectPath(c, -24, -10, 48, 18, 6);
                                        c.fill();
                                        c.strokeStyle = "#6c4622";
                                        c.lineWidth = 1.4;
                                        c.stroke();
                                        const grad = c.createLinearGradient(0, -10, 0, 10);
                                        grad.addColorStop(0, "#efd39f");
                                        grad.addColorStop(0.55, "#c99a5d");
                                        grad.addColorStop(1, "#946636");
                                        c.fillStyle = grad;
                                        roundRectPath(c, -24, -10, 48, 18, 6);
                                        c.fill();
                                        c.strokeStyle = "#6c4622";
                                        c.lineWidth = 1.4;
                                        c.stroke();

                                        // Half-buried column drum
                                        const grad = c.createLinearGradient(0, -10, 0, 10);
                                        grad.addColorStop(0, "#efd39f");
                                        grad.addColorStop(0.55, "#c99a5d");
                                        grad.addColorStop(1, "#946636");
                                        c.fillStyle = grad;
                                        roundRectPath(c, -24, -10, 48, 18, 6);
                                        c.fill();
                                        c.strokeStyle = "#6c4622";
                                        c.lineWidth = 1.4;
                                        c.stroke();
                                        const grad = c.createLinearGradient(0, -10, 0, 10);
                                        grad.addColorStop(0, "#efd39f");
                                        grad.addColorStop(0.55, "#c99a5d");
                                        grad.addColorStop(1, "#946636");
                                        c.fillStyle = grad;
                                        roundRectPath(c, -24, -10, 48, 18, 6);
                                        c.fill();
                                        c.strokeStyle = "#6c4622";
                                        c.lineWidth = 1.4;
                                        c.stroke();
                                        c.fillStyle = "#e1bc83";
                                        c.beginPath();
                                        c.ellipse(22, -1, 5, 9, 0, 0, Math.PI * 2);
                                        c.fill();
                                        c.stroke();
                                        c.fillStyle = "#e1bc83";
                                        c.beginPath();
                                        c.ellipse(22, -1, 5, 9, 0, 0, Math.PI * 2);
                                        c.fill();
                                        c.stroke();

                                        // End face
                                        c.fillStyle = "#e1bc83";
                                        c.beginPath();
                                        c.ellipse(22, -1, 5, 9, 0, 0, Math.PI * 2);
                                        c.fill();
                                        c.stroke();
                                        c.fillStyle = "#e1bc83";
                                        c.beginPath();
                                        c.ellipse(22, -1, 5, 9, 0, 0, Math.PI * 2);
                                        c.fill();
                                        c.stroke();
                                        c.fillStyle = "rgba(232, 182, 98, 0.85)";
                                        c.beginPath();
                                        c.ellipse(-6, 9, 20, 5, 0, 0, Math.PI * 2);
                                        c.fill();
                                        c.restore();
                                    },
                                });
                            }
      c.fillStyle = "rgba(232, 182, 98, 0.85)";
                            c.beginPath();
                            c.ellipse(-6, 9, 20, 5, 0, 0, Math.PI * 2);
                            c.fill();
                            c.restore();
                        },
  });
            }

                        // Sand drift overlapping base
                        c.fillStyle = "rgba(232, 182, 98, 0.85)";
            c.beginPath();
            c.ellipse(-6, 9, 20, 5, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
        },
                });
    c.fillStyle = "rgba(232, 182, 98, 0.85)";
    c.beginPath();
    c.ellipse(-6, 9, 20, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
},
});
    }
function addRuinWall(x, y, w, h) {
    addSolid(x, y + h - 22, w, 22);
    addSolid(x, y + h - 22, w, 22, "wall");

    function addRuinWall(x, y, w, h) {
        addSolid(x, y + h - 22, w, 22);
        addSolid(x, y + h - 22, w, 22);
        renderables.push({
            sortY: y + h,
            draw(c) {
                c.fillStyle = "rgba(88, 48, 18, 0.34)";
                roundRectPath(c, x + 6, y + 10, w + 4, h, 4);
                c.fill();
                renderables.push({
                    sortY: y + h,
                    draw(c) {
                        c.fillStyle = "rgba(88, 48, 18, 0.34)";
                        roundRectPath(c, x + 6, y + 10, w + 4, h, 4);
                        c.fill();

                        renderables.push({
                            sortY: y + h,
                            draw(c) {
                                // Cast shadow
                                c.fillStyle = "rgba(88, 48, 18, 0.34)";
                                roundRectPath(c, x + 6, y + 10, w + 4, h, 4);
                                c.fill();
                                renderables.push({
                                    sortY: y + h,
                                    draw(c) {
                                        c.fillStyle = "rgba(88, 48, 18, 0.34)";
                                        roundRectPath(c, x + 6, y + 10, w + 4, h, 4);
                                        c.fill();
                                        const wallGrad = c.createLinearGradient(x, y, x, y + h);
                                        wallGrad.addColorStop(0, "#e5c38b");
                                        wallGrad.addColorStop(1, "#a67540");
                                        c.fillStyle = wallGrad;
                                        roundRectPath(c, x, y, w, h, 3);
                                        c.fill();
                                        c.strokeStyle = "#6b4520";
                                        c.lineWidth = 1.6;
                                        c.stroke();
                                        const wallGrad = c.createLinearGradient(x, y, x, y + h);
                                        wallGrad.addColorStop(0, "#e5c38b");
                                        wallGrad.addColorStop(1, "#a67540");
                                        c.fillStyle = wallGrad;
                                        roundRectPath(c, x, y, w, h, 3);
                                        c.fill();
                                        c.strokeStyle = "#6b4520";
                                        c.lineWidth = 1.6;
                                        c.stroke();

                                        // Weathered wall blocks
                                        const wallGrad = c.createLinearGradient(x, y, x, y + h);
                                        wallGrad.addColorStop(0, "#e5c38b");
                                        wallGrad.addColorStop(1, "#a67540");
                                        c.fillStyle = wallGrad;
                                        roundRectPath(c, x, y, w, h, 3);
                                        c.fill();
                                        c.strokeStyle = "#6b4520";
                                        c.lineWidth = 1.6;
                                        c.stroke();
                                        const wallGrad = c.createLinearGradient(x, y, x, y + h);
                                        wallGrad.addColorStop(0, "#e5c38b");
                                        wallGrad.addColorStop(1, "#a67540");
                                        c.fillStyle = wallGrad;
                                        roundRectPath(c, x, y, w, h, 3);
                                        c.fill();
                                        c.strokeStyle = "#6b4520";
                                        c.lineWidth = 1.6;
                                        c.stroke();
                                        c.fillStyle = "#f2d6a4";
                                        c.fillRect(x, y, w, 8);
                                        c.strokeStyle = "#7a5127";
                                        c.strokeRect(x, y, w, 8);
                                        c.fillStyle = "#f2d6a4";
                                        c.fillRect(x, y, w, 8);
                                        c.strokeStyle = "#7a5127";
                                        c.strokeRect(x, y, w, 8);

                                        // Top sandstone ledge
                                        c.fillStyle = "#f2d6a4";
                                        c.fillRect(x, y, w, 8);
                                        c.strokeStyle = "#7a5127";
                                        c.strokeRect(x, y, w, 8);
                                        c.fillStyle = "#f2d6a4";
                                        c.fillRect(x, y, w, 8);
                                        c.strokeStyle = "#7a5127";
                                        c.strokeRect(x, y, w, 8);
                                        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                                        c.lineWidth = 1;
                                        for (let bx = x + 22; bx < x + w - 8; bx += 22) {
                                            c.beginPath();
                                            c.moveTo(bx, y + 8);
                                            c.lineTo(bx, y + h);
                                            c.stroke();
                                        }
                                        c.beginPath();
                                        c.moveTo(x, y + h * 0.55);
                                        c.lineTo(x + w, y + h * 0.55);
                                        c.stroke();
                                    },
                                });
                            }

                        // Masonry lines
                        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                            c.lineWidth = 1;
                            for(let bx = x + 22; bx<x + w - 8; bx += 22) {
                    c.beginPath();
                    c.moveTo(bx, y + 8);
                    c.lineTo(bx, y + h);
                    c.stroke();
                }
                c.strokeStyle = "rgba(96, 62, 28, 0.45)";
                c.lineWidth = 1;
                for (let bx = x + 22; bx < x + w - 8; bx += 22) {
                    c.beginPath();
                    c.moveTo(x, y + h * 0.55);
                    c.lineTo(x + w, y + h * 0.55);
                    c.moveTo(bx, y + 8);
                    c.lineTo(bx, y + h);
                    c.stroke();
                }
                c.beginPath();
                c.moveTo(x, y + h * 0.55);
                c.lineTo(x + w, y + h * 0.55);
                c.stroke();
            },
        });
        c.strokeStyle = "rgba(96, 62, 28, 0.45)";
        c.lineWidth = 1;
        for (let bx = x + 22; bx < x + w - 8; bx += 22) {
            c.beginPath();
            c.moveTo(bx, y + 8);
            c.lineTo(bx, y + h);
            c.stroke();
        });
    }
    c.beginPath();
    c.moveTo(x, y + h * 0.55);
    c.lineTo(x + w, y + h * 0.55);
    c.stroke();
},
        });
    }

function addBoulder(x, y, scale = 1) {
    const rx = 20 * scale;
    const ry = 12 * scale;
    addSolid(x - rx * 0.78, y - ry * 0.65, rx * 1.56, ry * 1.3);
    const rx = 20 * scale;
    const ry = 12 * scale;
    addSolid(x - rx * 0.78, y - ry * 0.65, rx * 1.56, ry * 1.3, "rock");

    function addBoulder(x, y, scale = 1) {
        const rx = 20 * scale;
        const ry = 12 * scale;
        addSolid(x - rx * 0.78, y - ry * 0.65, rx * 1.56, ry * 1.3);
        const rx = 20 * scale;
        const ry = 12 * scale;
        addSolid(x - rx * 0.78, y - ry * 0.65, rx * 1.56, ry * 1.3);
        renderables.push({
            sortY: y + ry * 0.5,
            draw(c) {
                c.save();
                c.translate(x, y);
                c.scale(scale, scale);
                renderables.push({
                    sortY: y + ry * 0.5,
                    draw(c) {
                        c.save();
                        c.translate(x, y);
                        c.scale(scale, scale);

                        renderables.push({
                            sortY: y + ry * 0.5,
                            draw(c) {
                                c.save();
                                c.translate(x, y);
                                c.scale(scale, scale);
                                renderables.push({
                                    sortY: y + ry * 0.5,
                                    draw(c) {
                                        c.save();
                                        c.translate(x, y);
                                        c.scale(scale, scale);
                                        c.fillStyle = "rgba(88, 48, 18, 0.35)";
                                        c.beginPath();
                                        c.ellipse(5, 6, 22, 12, 0.08, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "rgba(88, 48, 18, 0.35)";
                                        c.beginPath();
                                        c.ellipse(5, 6, 22, 12, 0.08, 0, Math.PI * 2);
                                        c.fill();

                                        // Shadow
                                        c.fillStyle = "rgba(88, 48, 18, 0.35)";
                                        c.beginPath();
                                        c.ellipse(5, 6, 22, 12, 0.08, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "rgba(88, 48, 18, 0.35)";
                                        c.beginPath();
                                        c.ellipse(5, 6, 22, 12, 0.08, 0, Math.PI * 2);
                                        c.fill();
                                        const rockGrad = c.createLinearGradient(-16, -20, 16, 12);
                                        rockGrad.addColorStop(0, "#d9b079");
                                        rockGrad.addColorStop(0.55, "#b3804e");
                                        rockGrad.addColorStop(1, "#7d532d");
                                        c.fillStyle = rockGrad;
                                        c.beginPath();
                                        c.moveTo(-20, 4);
                                        c.lineTo(-16, -12);
                                        c.lineTo(-2, -19);
                                        c.lineTo(14, -13);
                                        c.lineTo(20, 2);
                                        c.lineTo(12, 10);
                                        c.lineTo(-12, 10);
                                        c.closePath();
                                        c.fill();
                                        c.strokeStyle = "#613e1e";
                                        c.lineWidth = 1.5;
                                        c.stroke();
                                        const rockGrad = c.createLinearGradient(-16, -20, 16, 12);
                                        rockGrad.addColorStop(0, "#d9b079");
                                        rockGrad.addColorStop(0.55, "#b3804e");
                                        rockGrad.addColorStop(1, "#7d532d");
                                        c.fillStyle = rockGrad;
                                        c.beginPath();
                                        c.moveTo(-20, 4);
                                        c.lineTo(-16, -12);
                                        c.lineTo(-2, -19);
                                        c.lineTo(14, -13);
                                        c.lineTo(20, 2);
                                        c.lineTo(12, 10);
                                        c.lineTo(-12, 10);
                                        c.closePath();
                                        c.fill();
                                        c.strokeStyle = "#613e1e";
                                        c.lineWidth = 1.5;
                                        c.stroke();

                                        // Rock body
                                        const rockGrad = c.createLinearGradient(-16, -20, 16, 12);
                                        rockGrad.addColorStop(0, "#d9b079");
                                        rockGrad.addColorStop(0.55, "#b3804e");
                                        rockGrad.addColorStop(1, "#7d532d");
                                        c.fillStyle = rockGrad;
                                        c.beginPath();
                                        c.moveTo(-20, 4);
                                        c.lineTo(-16, -12);
                                        c.lineTo(-2, -19);
                                        c.lineTo(14, -13);
                                        c.lineTo(20, 2);
                                        c.lineTo(12, 10);
                                        c.lineTo(-12, 10);
                                        c.closePath();
                                        c.fill();
                                        c.strokeStyle = "#613e1e";
                                        c.lineWidth = 1.5;
                                        c.stroke();
                                        const rockGrad = c.createLinearGradient(-16, -20, 16, 12);
                                        rockGrad.addColorStop(0, "#d9b079");
                                        rockGrad.addColorStop(0.55, "#b3804e");
                                        rockGrad.addColorStop(1, "#7d532d");
                                        c.fillStyle = rockGrad;
                                        c.beginPath();
                                        c.moveTo(-20, 4);
                                        c.lineTo(-16, -12);
                                        c.lineTo(-2, -19);
                                        c.lineTo(14, -13);
                                        c.lineTo(20, 2);
                                        c.lineTo(12, 10);
                                        c.lineTo(-12, 10);
                                        c.closePath();
                                        c.fill();
                                        c.strokeStyle = "#613e1e";
                                        c.lineWidth = 1.5;
                                        c.stroke();
                                        c.fillStyle = "rgba(255, 232, 186, 0.36)";
                                        c.beginPath();
                                        c.moveTo(-14, -11);
                                        c.lineTo(-2, -18);
                                        c.lineTo(6, -8);
                                        c.lineTo(-8, -4);
                                        c.closePath();
                                        c.fill();
                                        c.fillStyle = "rgba(255, 232, 186, 0.36)";
                                        c.beginPath();
                                        c.moveTo(-14, -11);
                                        c.lineTo(-2, -18);
                                        c.lineTo(6, -8);
                                        c.lineTo(-8, -4);
                                        c.closePath();
                                        c.fill();

                                        // Facet highlight
                                        c.fillStyle = "rgba(255, 232, 186, 0.36)";
                                        c.beginPath();
                                        c.moveTo(-14, -11);
                                        c.lineTo(-2, -18);
                                        c.lineTo(6, -8);
                                        c.lineTo(-8, -4);
                                        c.closePath();
                                        c.fill();
                                        c.fillStyle = "rgba(255, 232, 186, 0.36)";
                                        c.beginPath();
                                        c.moveTo(-14, -11);
                                        c.lineTo(-2, -18);
                                        c.lineTo(6, -8);
                                        c.lineTo(-8, -4);
                                        c.closePath();
                                        c.fill();
                                        c.restore();
                                    },
                                });
                            }
      c.restore();
                        },
  });
            }

                        c.restore();
        },
                });
    c.restore();
},
});
    }
function addCactus(x, y, scale = 1, hasFlower = false) {
    addSolid(x - 7 * scale, y - 5 * scale, 14 * scale, 10 * scale);
    addSolid(x - 7 * scale, y - 5 * scale, 14 * scale, 10 * scale, "cactus");

    function addCactus(x, y, scale = 1, hasFlower = false) {
        addSolid(x - 7 * scale, y - 5 * scale, 14 * scale, 10 * scale);
        addSolid(x - 7 * scale, y - 5 * scale, 14 * scale, 10 * scale);
        renderables.push({
            sortY: y + 4 * scale,
            draw(c) {
                c.save();
                c.translate(x, y);
                c.scale(scale, scale);
                renderables.push({
                    sortY: y + 4 * scale,
                    draw(c) {
                        c.save();
                        c.translate(x, y);
                        c.scale(scale, scale);

                        renderables.push({
                            sortY: y + 4 * scale,
                            draw(c) {
                                c.save();
                                c.translate(x, y);
                                c.scale(scale, scale);
                                renderables.push({
                                    sortY: y + 4 * scale,
                                    draw(c) {
                                        c.save();
                                        c.translate(x, y);
                                        c.scale(scale, scale);
                                        c.fillStyle = "rgba(88, 48, 18, 0.32)";
                                        c.beginPath();
                                        c.ellipse(10, 4, 18, 6, 0.1, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "rgba(88, 48, 18, 0.32)";
                                        c.beginPath();
                                        c.ellipse(10, 4, 18, 6, 0.1, 0, Math.PI * 2);
                                        c.fill();

                                        // Soft shadow
                                        c.fillStyle = "rgba(88, 48, 18, 0.32)";
                                        c.beginPath();
                                        c.ellipse(10, 4, 18, 6, 0.1, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "rgba(88, 48, 18, 0.32)";
                                        c.beginPath();
                                        c.ellipse(10, 4, 18, 6, 0.1, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "#4d8a4b";
                                        c.strokeStyle = "#2b542a";
                                        c.lineWidth = 1.5;
                                        c.fillStyle = "#4d8a4b";
                                        c.strokeStyle = "#2b542a";
                                        c.lineWidth = 1.5;

                                        // Main trunk
                                        c.fillStyle = "#4d8a4b";
                                        c.strokeStyle = "#2b542a";
                                        c.lineWidth = 1.5;
                                        c.fillStyle = "#4d8a4b";
                                        c.strokeStyle = "#2b542a";
                                        c.lineWidth = 1.5;
                                        roundRectPath(c, -18, -32, 9, 20, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -18, -20, 14, 8, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -18, -32, 9, 20, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -18, -20, 14, 8, 4);
                                        c.fill();
                                        c.stroke();

                                        // Left arm
                                        roundRectPath(c, -18, -32, 9, 20, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -18, -20, 14, 8, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -18, -32, 9, 20, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -18, -20, 14, 8, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 9, -40, 9, 24, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 4, -24, 14, 8, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 9, -40, 9, 24, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 4, -24, 14, 8, 4);
                                        c.fill();
                                        c.stroke();

                                        // Right arm
                                        roundRectPath(c, 9, -40, 9, 24, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 4, -24, 14, 8, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 9, -40, 9, 24, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, 4, -24, 14, 8, 4);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -7, -50, 14, 52, 7);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -7, -50, 14, 52, 7);
                                        c.fill();
                                        c.stroke();

                                        // Center stem
                                        roundRectPath(c, -7, -50, 14, 52, 7);
                                        c.fill();
                                        c.stroke();
                                        roundRectPath(c, -7, -50, 14, 52, 7);
                                        c.fill();
                                        c.stroke();
                                        c.strokeStyle = "rgba(154, 214, 134, 0.65)";
                                        c.lineWidth = 1.5;
                                        c.beginPath();
                                        c.moveTo(-2, -46);
                                        c.lineTo(-2, -4);
                                        c.stroke();
                                        c.strokeStyle = "rgba(154, 214, 134, 0.65)";
                                        c.lineWidth = 1.5;
                                        c.beginPath();
                                        c.moveTo(-2, -46);
                                        c.lineTo(-2, -4);
                                        c.stroke();

                                        // Sunlit vertical ribs
                                        c.strokeStyle = "rgba(154, 214, 134, 0.65)";
                                        c.lineWidth = 1.5;
                                        c.beginPath();
                                        c.moveTo(-2, -46);
                                        c.lineTo(-2, -4);
                                        c.stroke();
                                        c.strokeStyle = "rgba(154, 214, 134, 0.65)";
                                        c.lineWidth = 1.5;
                                        c.beginPath();
                                        c.moveTo(-2, -46);
                                        c.lineTo(-2, -4);
                                        c.stroke();
                                        if (hasFlower) {
                                            c.fillStyle = "#ff7c8a";
                                            c.beginPath();
                                            c.arc(0, -52, 4, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "#ffe680";
                                            c.beginPath();
                                            c.arc(0, -52, 1.8, 0, Math.PI * 2);
                                            c.fill();
                                        }
                                        if (hasFlower) {
                                            c.fillStyle = "#ff7c8a";
                                            c.beginPath();
                                            c.arc(0, -52, 4, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "#ffe680";
                                            c.beginPath();
                                            c.arc(0, -52, 1.8, 0, Math.PI * 2);
                                            c.fill();
                                        }

                                        if (hasFlower) {
                                            c.fillStyle = "#ff7c8a";
                                            c.beginPath();
                                            c.arc(0, -52, 4, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "#ffe680";
                                            c.beginPath();
                                            c.arc(0, -52, 1.8, 0, Math.PI * 2);
                                            c.fill();
                                        }
                                        if (hasFlower) {
                                            c.fillStyle = "#ff7c8a";
                                            c.beginPath();
                                            c.arc(0, -52, 4, 0, Math.PI * 2);
                                            c.fill();
                                            c.fillStyle = "#ffe680";
                                            c.beginPath();
                                            c.arc(0, -52, 1.8, 0, Math.PI * 2);
                                            c.fill();
                                        }
                                        c.restore();
                                    },
                                });
                            }
      c.restore();
                        },
  });
            }

                        c.restore();
        },
                });
    c.restore();
},
});
    }
function addPalmTree(x, y, scale = 1) {
    addSolid(x - 8 * scale, y - 6 * scale, 16 * scale, 12 * scale);
    addSolid(x - 8 * scale, y - 6 * scale, 16 * scale, 12 * scale, "palm");

    function addPalmTree(x, y, scale = 1) {
        addSolid(x - 8 * scale, y - 6 * scale, 16 * scale, 12 * scale);
        addSolid(x - 8 * scale, y - 6 * scale, 16 * scale, 12 * scale);
        renderables.push({
            sortY: y + 6 * scale,
            draw(c, time) {
                const sway = Math.sin(time * 1.4 + x * 0.02) * 3.5;
                renderables.push({
                    sortY: y + 6 * scale,
                    draw(c, time) {
                        const sway = Math.sin(time * 1.4 + x * 0.02) * 3.5;

                        renderables.push({
                            sortY: y + 6 * scale,
                            draw(c, time) {
                                const sway = Math.sin(time * 1.4 + x * 0.02) * 3.5;
                                renderables.push({
                                    sortY: y + 6 * scale,
                                    draw(c, time) {
                                        const sway = Math.sin(time * 1.4 + x * 0.02) * 3.5;
                                        c.save();
                                        c.translate(x, y);
                                        c.scale(scale, scale);
                                        c.save();
                                        c.translate(x, y);
                                        c.scale(scale, scale);

                                        c.save();
                                        c.translate(x, y);
                                        c.scale(scale, scale);
                                        c.save();
                                        c.translate(x, y);
                                        c.scale(scale, scale);
                                        c.fillStyle = "rgba(88, 48, 18, 0.28)";
                                        c.beginPath();
                                        c.ellipse(24, 6, 36, 15, 0.1, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "rgba(88, 48, 18, 0.28)";
                                        c.beginPath();
                                        c.ellipse(24, 6, 36, 15, 0.1, 0, Math.PI * 2);
                                        c.fill();

                                        // Canopy shadow
                                        c.fillStyle = "rgba(88, 48, 18, 0.28)";
                                        c.beginPath();
                                        c.ellipse(24, 6, 36, 15, 0.1, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "rgba(88, 48, 18, 0.28)";
                                        c.beginPath();
                                        c.ellipse(24, 6, 36, 15, 0.1, 0, Math.PI * 2);
                                        c.fill();
                                        c.strokeStyle = "#8a5a32";
                                        c.lineWidth = 10;
                                        c.lineCap = "round";
                                        c.beginPath();
                                        c.moveTo(0, 0);
                                        c.quadraticCurveTo(8, -42, 4 + sway * 0.35, -84);
                                        c.stroke();
                                        c.strokeStyle = "#8a5a32";
                                        c.lineWidth = 10;
                                        c.lineCap = "round";
                                        c.beginPath();
                                        c.moveTo(0, 0);
                                        c.quadraticCurveTo(8, -42, 4 + sway * 0.35, -84);
                                        c.stroke();

                                        // Curved segmented trunk
                                        c.strokeStyle = "#8a5a32";
                                        c.lineWidth = 10;
                                        c.lineCap = "round";
                                        c.beginPath();
                                        c.moveTo(0, 0);
                                        c.quadraticCurveTo(8, -42, 4 + sway * 0.35, -84);
                                        c.stroke();
                                        c.strokeStyle = "#8a5a32";
                                        c.lineWidth = 10;
                                        c.lineCap = "round";
                                        c.beginPath();
                                        c.moveTo(0, 0);
                                        c.quadraticCurveTo(8, -42, 4 + sway * 0.35, -84);
                                        c.stroke();
                                        c.strokeStyle = "#b57d4a";
                                        c.lineWidth = 6;
                                        c.beginPath();
                                        c.moveTo(-1, -2);
                                        c.quadraticCurveTo(7, -42, 3 + sway * 0.35, -84);
                                        c.stroke();
                                        c.strokeStyle = "#b57d4a";
                                        c.lineWidth = 6;
                                        c.beginPath();
                                        c.moveTo(-1, -2);
                                        c.quadraticCurveTo(7, -42, 3 + sway * 0.35, -84);
                                        c.stroke();

                                        c.strokeStyle = "#b57d4a";
                                        c.lineWidth = 6;
                                        c.beginPath();
                                        c.moveTo(-1, -2);
                                        c.quadraticCurveTo(7, -42, 3 + sway * 0.35, -84);
                                        c.stroke();
                                        c.strokeStyle = "#b57d4a";
                                        c.lineWidth = 6;
                                        c.beginPath();
                                        c.moveTo(-1, -2);
                                        c.quadraticCurveTo(7, -42, 3 + sway * 0.35, -84);
                                        c.stroke();
                                        const crownX = 4 + sway * 0.35;
                                        const crownY = -84;
                                        const frondAngles = [-2.6, -2.0, -1.2, -0.45, 0.2, 0.85, 2.3];
                                        const crownX = 4 + sway * 0.35;
                                        const crownY = -84;
                                        const frondAngles = [-2.6, -2.0, -1.2, -0.45, 0.2, 0.85, 2.3];

                                        // Swaying palm fronds
                                        const crownX = 4 + sway * 0.35;
                                        const crownY = -84;
                                        const frondAngles = [-2.6, -2.0, -1.2, -0.45, 0.2, 0.85, 2.3];
                                        const crownX = 4 + sway * 0.35;
                                        const crownY = -84;
                                        const frondAngles = [-2.6, -2.0, -1.2, -0.45, 0.2, 0.85, 2.3];
                                        for (let i = 0; i < frondAngles.length; i++) {
                                            const a = frondAngles[i] + Math.sin(time * 1.6 + i) * 0.04;
                                            const fx = crownX + Math.cos(a) * 42;
                                            const fy = crownY + Math.sin(a) * 26 + 10;
                                            const mx = crownX + Math.cos(a) * 22;
                                            const my = crownY + Math.sin(a) * 16 - 10;
                                            for (let i = 0; i < frondAngles.length; i++) {
                                                const a = frondAngles[i] + Math.sin(time * 1.6 + i) * 0.04;
                                                const fx = crownX + Math.cos(a) * 42;
                                                const fy = crownY + Math.sin(a) * 26 + 10;
                                                const mx = crownX + Math.cos(a) * 22;
                                                const my = crownY + Math.sin(a) * 16 - 10;

                                                for (let i = 0; i < frondAngles.length; i++) {
                                                    const a = frondAngles[i] + Math.sin(time * 1.6 + i) * 0.04;
                                                    const fx = crownX + Math.cos(a) * 42;
                                                    const fy = crownY + Math.sin(a) * 26 + 10;
                                                    const mx = crownX + Math.cos(a) * 22;
                                                    const my = crownY + Math.sin(a) * 16 - 10;
                                                    for (let i = 0; i < frondAngles.length; i++) {
                                                        const a = frondAngles[i] + Math.sin(time * 1.6 + i) * 0.04;
                                                        const fx = crownX + Math.cos(a) * 42;
                                                        const fy = crownY + Math.sin(a) * 26 + 10;
                                                        const mx = crownX + Math.cos(a) * 22;
                                                        const my = crownY + Math.sin(a) * 16 - 10;
                                                        c.beginPath();
                                                        c.moveTo(crownX, crownY);
                                                        c.quadraticCurveTo(mx, my, fx, fy);
                                                        c.quadraticCurveTo(mx, my + 12, crownX, crownY);
                                                        c.fillStyle = i % 2 === 0 ? "#4f8f47" : "#3a7036";
                                                        c.fill();
                                                        c.strokeStyle = "#264a24";
                                                        c.lineWidth = 1;
                                                        c.stroke();
                                                    }
                                                    c.beginPath();
                                                    c.moveTo(crownX, crownY);
                                                    c.quadraticCurveTo(mx, my, fx, fy);
                                                    c.quadraticCurveTo(mx, my + 12, crownX, crownY);
                                                    c.fillStyle = i % 2 === 0 ? "#4f8f47" : "#3a7036";
                                                    c.fill();
                                                    c.strokeStyle = "#264a24";
                                                    c.lineWidth = 1;
                                                    c.stroke();
                                                }

                                                c.beginPath();
                                                c.moveTo(crownX, crownY);
                                                c.quadraticCurveTo(mx, my, fx, fy);
                                                c.quadraticCurveTo(mx, my + 12, crownX, crownY);
                                                c.fillStyle = i % 2 === 0 ? "#4f8f47" : "#3a7036";
                                                c.fill();
                                                c.strokeStyle = "#264a24";
                                                c.lineWidth = 1;
                                                c.stroke();
                                            }
                                            c.beginPath();
                                            c.moveTo(crownX, crownY);
                                            c.quadraticCurveTo(mx, my, fx, fy);
                                            c.quadraticCurveTo(mx, my + 12, crownX, crownY);
                                            c.fillStyle = i % 2 === 0 ? "#4f8f47" : "#3a7036";
                                            c.fill();
                                            c.strokeStyle = "#264a24";
                                            c.lineWidth = 1;
                                            c.stroke();
                                        }
                                        c.fillStyle = "#c9832f";
                                        c.beginPath();
                                        c.arc(crownX - 4, crownY + 5, 3.2, 0, Math.PI * 2);
                                        c.arc(crownX + 3, crownY + 6, 3.2, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "#c9832f";
                                        c.beginPath();
                                        c.arc(crownX - 4, crownY + 5, 3.2, 0, Math.PI * 2);
                                        c.arc(crownX + 3, crownY + 6, 3.2, 0, Math.PI * 2);
                                        c.fill();

                                        // Small cluster of golden dates
                                        c.fillStyle = "#c9832f";
                                        c.beginPath();
                                        c.arc(crownX - 4, crownY + 5, 3.2, 0, Math.PI * 2);
                                        c.arc(crownX + 3, crownY + 6, 3.2, 0, Math.PI * 2);
                                        c.fill();
                                        c.fillStyle = "#c9832f";
                                        c.beginPath();
                                        c.arc(crownX - 4, crownY + 5, 3.2, 0, Math.PI * 2);
                                        c.arc(crownX + 3, crownY + 6, 3.2, 0, Math.PI * 2);
                                        c.fill();
                                        c.restore();
                                    },
                                });
                            }

                        c.restore();
                        },
                });
                c.restore();
                c.restore();
            },
        });
    }
    function addDesertScrub(x, y, size = 1) {
        windTufts.push({ x, y, size, phase: x * 0.05 + y * 0.03 });
    });
}

function addDesertScrub(x, y, size = 1) {
    windTufts.push({ x, y, size, phase: x * 0.05 + y * 0.03 });
    windTufts.push({ x, y, size, phase: x * 0.05 + y * 0.03 });
    windTufts.push({ x, y, size, phase: x * 0.05 + y * 0.03 });
}

function populateDesertScene() {
    addTemple();
    addObeliskShrine();
    addTemple();
    addObeliskShrine();

    function populateDesertScene() {
        // Mysterious Grand Sun Temple (top center)
        addTemple();
        addTemple();
        addObeliskShrine();
        addRuinWall(64, 96, 120, 42);
        addPillar(244, 152, 62, false);
        addPillar(296, 200, 38, true);
        addFallenColumn(260, 260, 0.22);
        addRuinWall(64, 96, 120, 42);
        addPillar(244, 152, 62, false);
        addPillar(296, 200, 38, true);
        addFallenColumn(260, 260, 0.22);

        // Ancient Obelisk Sanctuary (upper west)
        addObeliskShrine();
        addRuinWall(64, 96, 120, 42);
        addPillar(244, 152, 62, false);
        addPillar(296, 200, 38, true);
        addFallenColumn(260, 260, 0.22);
        addPillar(672, 162, 66, false);
        addPillar(736, 186, 44, true);
        addRuinWall(774, 118, 126, 40);
        addFallenColumn(712, 232, -0.32);
        addPillar(672, 162, 66, false);
        addPillar(736, 186, 44, true);
        addRuinWall(774, 118, 126, 40);
        addFallenColumn(712, 232, -0.32);

        // Ancient Ruins: standing columns, broken pillars, fallen drums, low crumbling walls
        addRuinWall(64, 96, 120, 42);
        addPillar(244, 152, 62, false);
        addPillar(296, 200, 38, true);
        addFallenColumn(260, 260, 0.22);
        addPillar(672, 162, 66, false);
        addPillar(736, 186, 44, true);
        addRuinWall(774, 118, 126, 40);
        addFallenColumn(712, 232, -0.32);
        addPillar(378, 286, 52, true);
        addPillar(582, 286, 58, false);
        addPillar(376, 366, 34, true);
        addPillar(584, 366, 40, true);
        addPillar(378, 286, 52, true);
        addPillar(582, 286, 58, false);
        addPillar(376, 366, 34, true);
        addPillar(584, 366, 40, true);

        addPillar(672, 162, 66, false);
        addPillar(736, 186, 44, true);
        addRuinWall(774, 118, 126, 40);
        addFallenColumn(712, 232, -0.32);
        addPillar(378, 286, 52, true);
        addPillar(582, 286, 58, false);
        addPillar(376, 366, 34, true);
        addPillar(584, 366, 40, true);
        addRuinWall(102, 412, 92, 34);
        addFallenColumn(228, 446, 0.14);
        addRuinWall(102, 412, 92, 34);
        addFallenColumn(228, 446, 0.14);

        // Flanking courtyard pillars
        addPillar(378, 286, 52, true);
        addPillar(582, 286, 58, false);
        addPillar(376, 366, 34, true);
        addPillar(584, 366, 40, true);
        addRuinWall(102, 412, 92, 34);
        addFallenColumn(228, 446, 0.14);
        addBoulder(86, 272, 1.15);
        addBoulder(118, 306, 0.72);
        addBoulder(872, 250, 1.2);
        addBoulder(840, 284, 0.78);
        addBoulder(334, 122, 0.9);
        addBoulder(638, 118, 0.85);
        addBoulder(292, 488, 1.05);
        addBoulder(642, 470, 0.92);
        addBoulder(746, 400, 0.7);
        addBoulder(86, 272, 1.15);
        addBoulder(118, 306, 0.72);
        addBoulder(872, 250, 1.2);
        addBoulder(840, 284, 0.78);
        addBoulder(334, 122, 0.9);
        addBoulder(638, 118, 0.85);
        addBoulder(292, 488, 1.05);
        addBoulder(642, 470, 0.92);
        addBoulder(746, 400, 0.7);

        // South-west ruined corner
        addRuinWall(102, 412, 92, 34);
        addFallenColumn(228, 446, 0.14);
        addBoulder(86, 272, 1.15);
        addBoulder(118, 306, 0.72);
        addBoulder(872, 250, 1.2);
        addBoulder(840, 284, 0.78);
        addBoulder(334, 122, 0.9);
        addBoulder(638, 118, 0.85);
        addBoulder(292, 488, 1.05);
        addBoulder(642, 470, 0.92);
        addBoulder(746, 400, 0.7);
        addCactus(64, 186, 0.9, true);
        addCactus(186, 346, 1.0, false);
        addCactus(310, 378, 0.82, true);
        addCactus(662, 286, 0.88, false);
        addCactus(894, 198, 0.95, true);
        addCactus(68, 478, 1.05, false);
        addCactus(586, 488, 0.78, true);
        addCactus(64, 186, 0.9, true);
        addCactus(186, 346, 1.0, false);
        addCactus(310, 378, 0.82, true);
        addCactus(662, 286, 0.88, false);
        addCactus(894, 198, 0.95, true);
        addCactus(68, 478, 1.05, false);
        addCactus(586, 488, 0.78, true);

        // Sandstone boulders framing the dunes & pathways
        addBoulder(86, 272, 1.15);
        addBoulder(118, 306, 0.72);
        addBoulder(872, 250, 1.2);
        addBoulder(840, 284, 0.78);
        addBoulder(334, 122, 0.9);
        addBoulder(638, 118, 0.85);
        addBoulder(292, 488, 1.05);
        addBoulder(642, 470, 0.92);
        addBoulder(746, 400, 0.7);
        addCactus(64, 186, 0.9, true);
        addCactus(186, 346, 1.0, false);
        addCactus(310, 378, 0.82, true);
        addCactus(662, 286, 0.88, false);
        addCactus(894, 198, 0.95, true);
        addCactus(68, 478, 1.05, false);
        addCactus(586, 488, 0.78, true);
        addPalmTree(884, 392, 1.0);
        addPalmTree(774, 486, 0.86);
        addPalmTree(884, 392, 1.0);
        addPalmTree(774, 486, 0.86);

        // Desert plants: saguaro cacti
        addCactus(64, 186, 0.9, true);
        addCactus(186, 346, 1.0, false);
        addCactus(310, 378, 0.82, true);
        addCactus(662, 286, 0.88, false);
        addCactus(894, 198, 0.95, true);
        addCactus(68, 478, 1.05, false);
        addCactus(586, 488, 0.78, true);
        addPalmTree(884, 392, 1.0);
        addPalmTree(774, 486, 0.86);
        const scrubSpots = [
            [138, 224, 1],
            [224, 194, 0.9],
            [328, 254, 1.1],
            [408, 206, 0.85],
            [556, 208, 0.95],
            [624, 240, 1],
            [776, 326, 1.15],
            [852, 342, 1],
            [728, 444, 1.2],
            [354, 442, 0.9],
            [422, 486, 1.0],
            [540, 446, 0.95],
            [156, 466, 1.1],
            [244, 320, 0.85],
            [814, 186, 0.9],
            [56, 342, 1.0],
        ];
        for (const [x, y, s] of scrubSpots) {
            addDesertScrub(x, y, s);
        }
    }
    // Oasis water pool collider (keeps explorer on the sandy shore)
    addSolid(766, 404, 104, 58, "water");

    // Deeper ruins: narrow pathways & additional obstacles
    addRuinWall(250, 355, 86, 28);
    addRuinWall(610, 355, 86, 28);
    addPillar(430, 240, 48, true);
    addPillar(530, 240, 48, true);
    addBoulder(412, 396, 0.85);
    addBoulder(546, 396, 0.85);
    addCactus(228, 224, 0.85, true);
    addCactus(726, 266, 0.85, false);

    // Oasis date palms (lower right)
    addPalmTree(884, 392, 1.0);
    addPalmTree(774, 486, 0.86);
    const scrubSpots = [
        [138, 224, 1],
        [224, 194, 0.9],
        [328, 254, 1.1],
        [408, 206, 0.85],
        [556, 208, 0.95],
        [624, 240, 1],
        [776, 326, 1.15],
        [852, 342, 1],
        [728, 444, 1.2],
        [354, 442, 0.9],
        [422, 486, 1.0],
        [540, 446, 0.95],
        [156, 466, 1.1],
        [244, 320, 0.85],
        [814, 186, 0.9],
        [56, 342, 1.0],
    ];
    for (const [x, y, s] of scrubSpots) {
        addDesertScrub(x, y, s);
    }
}

// Oasis water pool collider (keeps explorer on the sandy shore)
addSolid(766, 404, 104, 58);
// ---------------------------------------------------------------------------
// Update & Collision
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Update & Collision
// ---------------------------------------------------------------------------

// Swaying desert grass / scrub tufts
const scrubSpots = [
    [138, 224, 1],
    [224, 194, 0.9],
    [328, 254, 1.1],
    [408, 206, 0.85],
    [556, 208, 0.95],
    [624, 240, 1],
    [776, 326, 1.15],
    [852, 342, 1],
    [728, 444, 1.2],
    [354, 442, 0.9],
    [422, 486, 1.0],
    [540, 446, 0.95],
    [156, 466, 1.1],
    [244, 320, 0.85],
    [814, 186, 0.9],
    [56, 342, 1.0],
];
for (const [x, y, s] of scrubSpots) {
    addDesertScrub(x, y, s);
}
const scrubSpots = [
    [138, 224, 1],
    [224, 194, 0.9],
    [328, 254, 1.1],
    [408, 206, 0.85],
    [556, 208, 0.95],
    [624, 240, 1],
    [776, 326, 1.15],
    [852, 342, 1],
    [728, 444, 1.2],
    [354, 442, 0.9],
    [422, 486, 1.0],
    [540, 446, 0.95],
    [156, 466, 1.1],
    [244, 320, 0.85],
    [814, 186, 0.9],
    [56, 342, 1.0],
];
for (const [x, y, s] of scrubSpots) {
    addDesertScrub(x, y, s);
}
}
function rectsOverlap(ax, ay, aw, ah, b) {
    return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
    return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

// ---------------------------------------------------------------------------
// Update & Collision
// ---------------------------------------------------------------------------
function collidesAt(px, py) {
    return (
        solids.some((s) => rectsOverlap(px, py, player.width, player.height, s)) ||
        shiftingSandPaths.some((s) => s.level > 0.55 && rectsOverlap(px, py, player.width, player.height, s))
        shiftingSandPaths.some((s) => s.level > 0.55 && rectsOverlap(px, py, player.width, player.height, s)) ||
        mechanismCollides(px, py)
    );
}

function update(dt) {
    gameState.time += dt;
    gameState.time += dt;
    updateShiftingSand(dt);
    if (timeRemaining > 0) {
        timeRemaining = Math.max(0, timeRemaining - dt);
    }
    if (!gameEnded) {
        // Award points when discovering ancient clues for the first time
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        for (const ins of ancientInscriptions) {
            if (!ins.discovered && Math.hypot(px - ins.x, py - ins.y) < 58) {
                ins.discovered = true;
                cluesDiscoveredCount += 1;
                gameState.score += 50;
            }
        }

        const allWaystones = routeWaystones.every((w) => w.discovered);
        if (allWaystones && hiddenRelic.collected) {
            showEndScreen(true);
        } else if (timeRemaining <= 0 || gameState.hp <= 0) {
            showEndScreen(false);
        }
    }
    updateHud();
    updateHiddenPassage(dt);
    updateMechanisms(dt);
    updateWaystones(dt);
    updateHiddenRelic(dt);

    function rectsOverlap(ax, ay, aw, ah, b) {
        return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
        return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
        // Read directional input from WASD and Arrow keys
        let inputX = 0;
        let inputY = 0;
        // Read directional input from WASD and Arrow keys
        let inputX = 0;
        let inputY = 0;

        if (keys.has("w") || keys.has("arrowup")) inputY -= 1;
        if (keys.has("s") || keys.has("arrowdown")) inputY += 1;
        if (keys.has("a") || keys.has("arrowleft")) inputX -= 1;
        if (keys.has("d") || keys.has("arrowright")) inputX += 1;
        if (keys.has("w") || keys.has("arrowup")) inputY -= 1;
        if (keys.has("s") || keys.has("arrowdown")) inputY += 1;
        if (keys.has("a") || keys.has("arrowleft")) inputX -= 1;
        if (keys.has("d") || keys.has("arrowright")) inputX += 1;

        // Normalize diagonal input so speed is consistent in every direction
        if (inputX !== 0 || inputY !== 0) {
            const length = Math.hypot(inputX, inputY);
            inputX /= length;
            inputY /= length;
            // Normalize diagonal input so speed is consistent in every direction
            if (inputX !== 0 || inputY !== 0) {
                const length = Math.hypot(inputX, inputY);
                inputX /= length;
                inputY /= length;

                if (Math.abs(inputX) > Math.abs(inputY)) {
                    player.facing = inputX > 0 ? "right" : "left";
                } else {
                    player.facing = inputY > 0 ? "down" : "up";
                }
            }
            if (Math.abs(inputX) > Math.abs(inputY)) {
                player.facing = inputX > 0 ? "right" : "left";
            } else {
                player.facing = inputY > 0 ? "down" : "up";
            }
        }

        function update(dt) {
            gameState.time += dt;
            gameState.time += dt;
            // Smooth acceleration when pressing keys, smooth deceleration when releasing
            const targetVx = inputX * player.speed;
            const targetVy = inputY * player.speed;
            const rateX = inputX !== 0 ? player.accel : player.friction;
            const rateY = inputY !== 0 ? player.accel : player.friction;
            // Smooth acceleration when pressing keys, smooth deceleration when releasing
            const targetVx = inputX * player.speed;
            const targetVy = inputY * player.speed;
            const rateX = inputX !== 0 ? player.accel : player.friction;
            const rateY = inputY !== 0 ? player.accel : player.friction;

            let moveX = 0;
            let moveY = 0;
            let moveX = 0;
            let moveY = 0;
            player.vx = moveToward(player.vx, targetVx, rateX * dt);
            player.vy = moveToward(player.vy, targetVy, rateY * dt);
            player.vx = moveToward(player.vx, targetVx, rateX * dt);
            player.vy = moveToward(player.vy, targetVy, rateY * dt);

            if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
            if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
            if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
            if (keys.has("d") || keys.has("arrowright")) moveX += 1;
            if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
            if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
            if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
            if (keys.has("d") || keys.has("arrowright")) moveX += 1;
            // Move along X axis with arena bounds & obstacle sliding
            const minX = ARENA_BOUNDS.left;
            const maxX = ARENA_BOUNDS.right - player.width;
            const rawNextX = player.x + player.vx * dt;
            const clampedX = Math.max(minX, Math.min(maxX, rawNextX));
            // Move along X axis with arena bounds & obstacle sliding
            const minX = ARENA_BOUNDS.left;
            const maxX = ARENA_BOUNDS.right - player.width;
            const rawNextX = player.x + player.vx * dt;
            const clampedX = Math.max(minX, Math.min(maxX, rawNextX));

            // Normalize diagonal movement so speed stays consistent
            if (moveX !== 0 && moveY !== 0) {
                if (moveX !== 0 || moveY !== 0) {
                    const length = Math.hypot(moveX, moveY);
                    moveX /= length;
                    moveY /= length;
                    player.walkPhase += dt * 11;
                    if (moveX !== 0 || moveY !== 0) {
                        const length = Math.hypot(moveX, moveY);
                        moveX /= length;
                        moveY /= length;
                        player.isMoving = true;
                        player.state = "walk";
                        player.walkPhase += dt * 11;
                        if (clampedX !== rawNextX) {
                            player.vx = 0;
                        }
                        if (!solids.some((s) => rectsOverlap(clampedX, player.y, player.width, player.height, s))) {
                            player.x = clampedX;
                        } else {
                            player.vx = 0;
                        }
                        if (clampedX !== rawNextX) {
                            player.vx = 0;
                        }
                        if (!collidesAt(clampedX, player.y)) {
                            player.x = clampedX;
                        } else {
                            player.vx = 0;
                        }

                        if (Math.abs(moveX) > Math.abs(moveY)) {
                            player.facing = moveX > 0 ? "right" : "left";
                        } else {
                            player.facing = moveY > 0 ? "down" : "up";
                        }
                    } else {
                        player.walkPhase = 0;
                    }
                    if (Math.abs(moveX) > Math.abs(moveY)) {
                        player.facing = moveX > 0 ? "right" : "left";
                    } else {
                        player.facing = moveY > 0 ? "down" : "up";
                    }
                    // Move along Y axis with arena bounds & obstacle sliding
                    const minY = ARENA_BOUNDS.top;
                    const maxY = ARENA_BOUNDS.bottom - player.height;
                    const rawNextY = player.y + player.vy * dt;
                    const clampedY = Math.max(minY, Math.min(maxY, rawNextY));
                    // Move along Y axis with arena bounds & obstacle sliding
                    const minY = ARENA_BOUNDS.top;
                    const maxY = ARENA_BOUNDS.bottom - player.height;
                    const rawNextY = player.y + player.vy * dt;
                    const clampedY = Math.max(minY, Math.min(maxY, rawNextY));

                    player.x += moveX * player.speed * dt;
                    player.y += moveY * player.speed * dt;
                    // Axis-separated collision for smooth sliding along temple & ruin walls
                    const nextX = Math.max(
                        8,
                        Math.min(GAME_WIDTH - player.width - 8, player.x + moveX * player.speed * dt)
                    );
                    if (!solids.some((s) => rectsOverlap(nextX, player.y, player.width, player.height, s))) {
                        player.x = nextX;
                    }
                    // Spawn subtle sand dust puffs at the explorer's feet while walking
                    player.stepTimer -= dt;
                    if (player.stepTimer <= 0) {
                        player.stepTimer = 0.16;
                        const strideSide = Math.sin(player.walkPhase) >= 0 ? -5 : 5;
                        footDust.push({
                            x: player.x + player.width / 2 + strideSide - moveX * 6,
                            y: player.y + player.height - 2 - moveY * 4,
                            vx: -moveX * 14 + (Math.random() - 0.5) * 16,
                            vy: -moveY * 10 - Math.random() * 10,
                            r: 2.5 + Math.random() * 2,
                            life: 0.42,
                            maxLife: 0.42,
                        });
                    }
                } else {
                    player.isMoving = false;
                    player.state = "idle";
                    player.walkPhase = 0;
                    player.idlePhase += dt * 2.6;
                    player.stepTimer = 0;
                }
                if (clampedY !== rawNextY) {
                    player.vy = 0;
                }
                if (!solids.some((s) => rectsOverlap(player.x, clampedY, player.width, player.height, s))) {
                    player.y = clampedY;
                } else {
                    player.vy = 0;
                }
                if (clampedY !== rawNextY) {
                    player.vy = 0;
                }
                if (!collidesAt(player.x, clampedY)) {
                    player.y = clampedY;
                } else {
                    player.vy = 0;
                }

                // Keep player inside the single-screen bounds
                player.x = Math.max(0, Math.min(GAME_WIDTH - player.width, player.x));
                player.y = Math.max(0, Math.min(GAME_HEIGHT - player.height, player.y));
                const nextY = Math.max(
                    8,
                    Math.min(GAME_HEIGHT - player.height - 8, player.y + moveY * player.speed * dt)
                );
                if (!solids.some((s) => rectsOverlap(player.x, nextY, player.width, player.height, s))) {
                    player.y = nextY;
                }
                // Natural eye blink timer
                player.blinkTimer -= dt;
                if (player.isBlinking && player.blinkTimer <= 0) {
                    player.isBlinking = false;
                    player.blinkTimer = 2.6 + Math.random() * 2.4;
                } else if (!player.isBlinking && player.blinkTimer <= 0) {
                    player.isBlinking = true;
                    player.blinkTimer = 0.13;
                }
                // Update animation state based on actual current velocity
                const currentSpeed = Math.hypot(player.vx, player.vy);
                const speedRatio = Math.min(1, currentSpeed / player.speed);
                // Update animation state based on actual current velocity
                const currentSpeed = Math.hypot(player.vx, player.vy);
                const speedRatio = Math.min(1, currentSpeed / player.speed);

                // Update drifting wind-blown sand motes
                for (const m of dustMotes) {
                    m.x += m.vx * dt;
                    m.y += (m.vy + Math.sin(gameState.time * 1.8 + m.phase) * 5) * dt;
                    if (m.x > GAME_WIDTH + 10) m.x = -10;
                    if (m.y > GAME_HEIGHT + 10) m.y = -10;
                }
                // Axis-separated collision for smooth sliding along temple & ruin walls
                const nextX = Math.max(
                    8,
                    Math.min(GAME_WIDTH - player.width - 8, player.x + moveX * player.speed * dt)
                );
                if (!solids.some((s) => rectsOverlap(nextX, player.y, player.width, player.height, s))) {
                    player.x = nextX;
                }
                if (currentSpeed > 12) {
                    player.isMoving = true;
                    player.state = "walk";
                    player.walkPhase += dt * (4 + 7.5 * speedRatio);
                    if (currentSpeed > 12) {
                        player.isMoving = true;
                        player.state = "walk";
                        player.walkPhase += dt * (4 + 7.5 * speedRatio);

                        const nextY = Math.max(
                            8,
                            Math.min(GAME_HEIGHT - player.height - 8, player.y + moveY * player.speed * dt)
                        );
                        if (!solids.some((s) => rectsOverlap(player.x, nextY, player.width, player.height, s))) {
                            player.y = nextY;
                        }
                        // Spawn subtle sand dust puffs scaled by movement speed
                        player.stepTimer -= dt * speedRatio;
                        if (player.stepTimer <= 0) {
                            player.stepTimer = 0.16;
                            const dirX = player.vx / (currentSpeed || 1);
                            const dirY = player.vy / (currentSpeed || 1);
                            const strideSide = Math.sin(player.walkPhase) >= 0 ? -5 : 5;
                            footDust.push({
                                x: player.x + player.width / 2 + strideSide - dirX * 6,
                                y: player.y + player.height - 2 - dirY * 4,
                                vx: -dirX * 14 + (Math.random() - 0.5) * 16,
                                vy: -dirY * 10 - Math.random() * 10,
                                r: 2.5 + Math.random() * 2,
                                life: 0.42,
                                maxLife: 0.42,
                            });
                        }
                    } else {
                        player.isMoving = false;
                        player.state = "idle";
                        player.walkPhase = 0;
                        player.idlePhase += dt * 2.6;
                        player.stepTimer = 0;
                    }
                    player.stepTimer -= dt * speedRatio;
                    if (player.stepTimer <= 0) {
                        player.stepTimer = 0.16;
                        const dirX = player.vx / (currentSpeed || 1);
                        const dirY = player.vy / (currentSpeed || 1);
                        const strideSide = Math.sin(player.walkPhase) >= 0 ? -5 : 5;
                        footDust.push({
                            x: player.x + player.width / 2 + strideSide - dirX * 6,
                            y: player.y + player.height - 2 - dirY * 4,
                            vx: -dirX * 14 + (Math.random() - 0.5) * 16,
                            vy: -dirY * 10 - Math.random() * 10,
                            r: 2.5 + Math.random() * 2,
                            life: 0.42,
                            maxLife: 0.42,
                        });
                    }
                } else {
                    player.isMoving = false;
                    player.state = "idle";
                    player.walkPhase = 0;
                    player.idlePhase += dt * 2.6;
                    player.stepTimer = 0;
                }

                // Update footstep sand puffs
                for (let i = footDust.length - 1; i >= 0; i--) {
                    const p = footDust[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.r += dt * 5;
                    p.life -= dt;
                    if (p.life <= 0) {
                        footDust.splice(i, 1);
                    }
                }
                // Natural eye blink timer
                player.blinkTimer -= dt;
                if (player.isBlinking && player.blinkTimer <= 0) {
                    player.isBlinking = false;
                    player.blinkTimer = 2.6 + Math.random() * 2.4;
                } else if (!player.isBlinking && player.blinkTimer <= 0) {
                    player.isBlinking = true;
                    player.blinkTimer = 0.13;
                }
                // Natural eye blink timer
                player.blinkTimer -= dt;
                if (player.isBlinking && player.blinkTimer <= 0) {
                    player.isBlinking = false;
                    player.blinkTimer = 2.6 + Math.random() * 2.4;
                } else if (!player.isBlinking && player.blinkTimer <= 0) {
                    player.isBlinking = true;
                    player.blinkTimer = 0.13;
                }

                // Draw background grid
                function drawBackground() {
                    ctx.fillStyle = "#1f2a38";
                    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
                    // ---------------------------------------------------------------------------
                    // Dynamic Rendering
                    // ---------------------------------------------------------------------------
                    // Update drifting wind-blown sand motes
                    for (const m of dustMotes) {
                        m.x += m.vx * dt;
                        m.y += (m.vy + Math.sin(gameState.time * 1.8 + m.phase) * 5) * dt;
                        if (m.x > GAME_WIDTH + 10) m.x = -10;
                        if (m.y > GAME_HEIGHT + 10) m.y = -10;
                    }
                }
                // Update footstep sand puffs
                for (let i = footDust.length - 1; i >= 0; i--) {
                    const p = footDust[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.r += dt * 5;
                    p.life -= dt;
                    if (p.life <= 0) {
                        footDust.splice(i, 1);
                    }
                }
                // Update footstep sand puffs
                for (let i = footDust.length - 1; i >= 0; i--) {
                    const p = footDust[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.r += dt * 5;
                    p.life -= dt;
                    if (p.life <= 0) {
                        footDust.splice(i, 1);
                    }
                }

                ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
                ctx.lineWidth = 1;
                function drawWindTufts(time) {
                    for (const t of windTufts) {
                        const sway = Math.sin(time * 2.2 + t.phase) * 3 * t.size;
                        ctx.save();
                        ctx.translate(t.x, t.y);
                        ctx.strokeStyle = "#5c7d3c";
                        ctx.lineWidth = 2;
                        ctx.lineCap = "round";
                        // ---------------------------------------------------------------------------
                        // Dynamic Rendering
                        // ---------------------------------------------------------------------------
                        // Update drifting wind-blown sand motes
                        for (const m of dustMotes) {
                            m.x += m.vx * dt;
                            m.y += (m.vy + Math.sin(gameState.time * 1.8 + m.phase) * 5) * dt;
                            if (m.x > GAME_WIDTH + 10) m.x = -10;
                            if (m.y > GAME_HEIGHT + 10) m.y = -10;
                        }
                    }
                    // Update drifting wind-blown sand motes
                    for (const m of dustMotes) {
                        m.x += m.vx * dt;
                        m.y += (m.vy + Math.sin(gameState.time * 1.8 + m.phase) * 5) * dt;
                        if (m.x > GAME_WIDTH + 10) m.x = -10;
                        if (m.y > GAME_HEIGHT + 10) m.y = -10;
                    }
                }

                for (let x = 0; x <= GAME_WIDTH; x += TILE_SIZE) {
                    ctx.beginPath();
                    ctx.moveTo(x, 0);
                    ctx.lineTo(x, GAME_HEIGHT);
                    ctx.stroke();
                    for (const dx of [-5, 0, 5]) {
                        ctx.beginPath();
                        ctx.moveTo(dx * t.size, 0);
                        ctx.quadraticCurveTo(
                            dx * t.size + sway * 0.6,
                            -7 * t.size,
                            dx * 1.4 * t.size + sway,
                            -12 * t.size
                        );
                        ctx.stroke();
                    }
                    ctx.restore();
                }
            }
            function drawWindTufts(time) {
                for (const t of windTufts) {
                    const sway = Math.sin(time * 2.2 + t.phase) * 3 * t.size;
                    ctx.save();
                    ctx.translate(t.x, t.y);
                    ctx.strokeStyle = "#5c7d3c";
                    ctx.lineWidth = 2;
                    ctx.lineCap = "round";
                    // ---------------------------------------------------------------------------
                    // Dynamic Rendering
                    // ---------------------------------------------------------------------------
                    // ---------------------------------------------------------------------------
                    // Dynamic Rendering
                    // ---------------------------------------------------------------------------

                    for (let y = 0; y <= GAME_HEIGHT; y += TILE_SIZE) {
                        function drawBraziers(time) {
                            for (const b of braziers) {
                                const flicker = Math.sin(time * 12 + b.x) * 2;
                                const glowR = 34 + flicker * 2;
                                for (const dx of [-5, 0, 5]) {
                                    ctx.beginPath();
                                    ctx.moveTo(dx * t.size, 0);
                                    ctx.quadraticCurveTo(
                                        dx * t.size + sway * 0.6,
                                        -7 * t.size,
                                        dx * 1.4 * t.size + sway,
                                        -12 * t.size
                                    );
                                    ctx.stroke();
                                }
                                ctx.restore();
                            }
                        }
                        function drawWindTufts(time) {
                            for (const t of windTufts) {
                                const sway = Math.sin(time * 2.2 + t.phase) * 3 * t.size;
                                ctx.save();
                                ctx.translate(t.x, t.y);
                                ctx.strokeStyle = "#5c7d3c";
                                ctx.lineWidth = 2;
                                ctx.lineCap = "round";
                                function drawShiftingSandPaths(time) {
                                    for (const s of shiftingSandPaths) {
                                        const cx = s.x + s.w / 2;
                                        const cy = s.y + s.h / 2;
                                        const lvl = s.level;

                                        // Warm firelight glow halo
                                        const glow = ctx.createRadialGradient(b.x, b.y - 12, 2, b.x, b.y - 12, glowR);
                                        glow.addColorStop(0, "rgba(255, 210, 96, 0.55)");
                                        glow.addColorStop(0.5, "rgba(255, 130, 36, 0.2)");
                                        glow.addColorStop(1, "rgba(255, 130, 36, 0)");
                                        ctx.fillStyle = glow;
                                        ctx.beginPath();
                                        ctx.moveTo(0, y);
                                        ctx.lineTo(GAME_WIDTH, y);
                                        ctx.stroke();
                                        ctx.arc(b.x, b.y - 12, glowR, 0, Math.PI * 2);
                                        ctx.fill();
                                        function drawBraziers(time) {
                                            for (const b of braziers) {
                                                const flicker = Math.sin(time * 12 + b.x) * 2;
                                                const glowR = 34 + flicker * 2;
                                                for (const dx of [-5, 0, 5]) {
                                                    ctx.beginPath();
                                                    ctx.moveTo(dx * t.size, 0);
                                                    ctx.quadraticCurveTo(
                                                        dx * t.size + sway * 0.6,
                                                        -7 * t.size,
                                                        dx * 1.4 * t.size + sway,
                                                        -12 * t.size
                                                    );
                                                    ctx.stroke();
                                                }
                                                ctx.restore();
                                            }
                                        }
                                        ctx.save();
                                        // Faint sunken sand-marker outline when route is open
                                        if (lvl < 0.2) {
                                            ctx.strokeStyle = "rgba(255, 232, 175, 0.25)";
                                            ctx.lineWidth = 1.5;
                                            ctx.setLineDash([5, 5]);
                                            roundRectPath(ctx, s.x + 4, s.y + 4, s.w - 8, s.h - 8, 12);
                                            ctx.stroke();
                                            ctx.setLineDash([]);
                                        }

                                        // Stone pedestal bowl
                                        ctx.fillStyle = "#6d4826";
                                        ctx.fillRect(b.x - 8, b.y - 10, 16, 12);
                                        ctx.fillStyle = "#916337";
                                        ctx.fillRect(b.x - 11, b.y - 14, 22, 6);
                                        const glow = ctx.createRadialGradient(b.x, b.y - 12, 2, b.x, b.y - 12, glowR);
                                        glow.addColorStop(0, "rgba(255, 210, 96, 0.55)");
                                        glow.addColorStop(0.5, "rgba(255, 130, 36, 0.2)");
                                        glow.addColorStop(1, "rgba(255, 130, 36, 0)");
                                        ctx.fillStyle = glow;
                                        ctx.beginPath();
                                        ctx.arc(b.x, b.y - 12, glowR, 0, Math.PI * 2);
                                        ctx.fill();
                                        function drawBraziers(time) {
                                            for (const b of braziers) {
                                                const flicker = Math.sin(time * 12 + b.x) * 2;
                                                const glowR = 34 + flicker * 2;
                                                if (lvl > 0.02) {
                                                    const rx = (s.w / 2) * (0.85 + lvl * 0.18);
                                                    const ry = (s.h / 2) * (0.75 + lvl * 0.28);

                                                    // Animated flame
                                                    ctx.fillStyle = "#ff8524";
                                                    ctx.beginPath();
                                                    ctx.moveTo(b.x - 7, b.y - 14);
                                                    ctx.quadraticCurveTo(b.x - 2, b.y - 30 - flicker, b.x + flicker * 0.5, b.y - 32 - flicker);
                                                    ctx.quadraticCurveTo(b.x + 5, b.y - 26, b.x + 7, b.y - 14);
                                                    ctx.closePath();
                                                    ctx.fill();
                                                    ctx.fillStyle = "#6d4826";
                                                    ctx.fillRect(b.x - 8, b.y - 10, 16, 12);
                                                    ctx.fillStyle = "#916337";
                                                    ctx.fillRect(b.x - 11, b.y - 14, 22, 6);
                                                    const glow = ctx.createRadialGradient(b.x, b.y - 12, 2, b.x, b.y - 12, glowR);
                                                    glow.addColorStop(0, "rgba(255, 210, 96, 0.55)");
                                                    glow.addColorStop(0.5, "rgba(255, 130, 36, 0.2)");
                                                    glow.addColorStop(1, "rgba(255, 130, 36, 0)");
                                                    ctx.fillStyle = glow;
                                                    ctx.beginPath();
                                                    ctx.arc(b.x, b.y - 12, glowR, 0, Math.PI * 2);
                                                    ctx.fill();
                                                    // Leeward dune shadow
                                                    ctx.fillStyle = `rgba(128, 72, 22, ${0.38 * lvl})`;
                                                    ctx.beginPath();
                                                    ctx.ellipse(cx + 4, cy + 5, rx, ry, 0, 0, Math.PI * 2);
                                                    ctx.fill();

                                                    ctx.fillStyle = "#ffe57a";
                                                    ctx.beginPath();
                                                    ctx.moveTo(b.x - 3.5, b.y - 14);
                                                    ctx.quadraticCurveTo(b.x, b.y - 25 - flicker * 0.6, b.x + 3.5, b.y - 14);
                                                    ctx.closePath();
                                                    ctx.fill();
                                                }
                                            }
                                            ctx.fillStyle = "#ff8524";
                                            ctx.beginPath();
                                            ctx.moveTo(b.x - 7, b.y - 14);
                                            ctx.quadraticCurveTo(b.x - 2, b.y - 30 - flicker, b.x + flicker * 0.5, b.y - 32 - flicker);
                                            ctx.quadraticCurveTo(b.x + 5, b.y - 26, b.x + 7, b.y - 14);
                                            ctx.closePath();
                                            ctx.fill();
                                            ctx.fillStyle = "#6d4826";
                                            ctx.fillRect(b.x - 8, b.y - 10, 16, 12);
                                            ctx.fillStyle = "#916337";
                                            ctx.fillRect(b.x - 11, b.y - 14, 22, 6);
                                            // Sculpted golden sandbank mound
                                            const grad = ctx.createRadialGradient(cx - 6, cy - 8, 4, cx, cy, rx);
                                            grad.addColorStop(0, `rgba(250, 214, 134, ${0.96 * lvl})`);
                                            grad.addColorStop(0.65, `rgba(222, 164, 78, ${0.94 * lvl})`);
                                            grad.addColorStop(1, `rgba(178, 114, 42, ${0.88 * lvl})`);
                                            ctx.fillStyle = grad;
                                            ctx.beginPath();
                                            ctx.ellipse(cx, cy - lvl * 4, rx, ry, 0, 0, Math.PI * 2);
                                            ctx.fill();

                                            // Draw player placeholder
                                            function drawPlayer() {
                                                ctx.fillStyle = player.color;
                                                ctx.fillRect(player.x, player.y, player.width, player.height);
                                                const cx = player.x + player.width / 2;
                                                const baseY = player.y + player.height;
                                                const bob = Math.abs(Math.sin(player.walkPhase)) * 3;
                                                ctx.fillStyle = "#ffe57a";
                                                ctx.beginPath();
                                                ctx.moveTo(b.x - 3.5, b.y - 14);
                                                ctx.quadraticCurveTo(b.x, b.y - 25 - flicker * 0.6, b.x + 3.5, b.y - 14);
                                                ctx.closePath();
                                                ctx.fill();
                                            }
                                        }
                                        ctx.fillStyle = "#ff8524";
                                        ctx.beginPath();
                                        ctx.moveTo(b.x - 7, b.y - 14);
                                        ctx.quadraticCurveTo(b.x - 2, b.y - 30 - flicker, b.x + flicker * 0.5, b.y - 32 - flicker);
                                        ctx.quadraticCurveTo(b.x + 5, b.y - 26, b.x + 7, b.y - 14);
                                        ctx.closePath();
                                        ctx.fill();
                                        // Sunlit crest ridge
                                        ctx.strokeStyle = `rgba(255, 242, 198, ${0.65 * lvl})`;
                                        ctx.lineWidth = 2.5;
                                        ctx.beginPath();
                                        ctx.arc(cx, cy - lvl * 4, rx * 0.72, Math.PI * 1.15, Math.PI * 1.85);
                                        ctx.stroke();

                                        ctx.strokeStyle = "#d2e8ff";
                                        ctx.lineWidth = 2;
                                        ctx.strokeRect(player.x, player.y, player.width, player.height);
                                        // Ground shadow
                                        ctx.fillStyle = "rgba(82, 46, 18, 0.38)";
                                        ctx.beginPath();
                                        ctx.ellipse(cx, baseY - 2, 13, 6, 0, 0, Math.PI * 2);
                                        ctx.fill();
                                        function drawFootDust() {
                                            for (const p of footDust) {
                                                const alpha = Math.max(0, (p.life / p.maxLife) * 0.48);
                                                ctx.fillStyle = `rgba(244, 214, 152, ${alpha})`;
                                                ctx.beginPath();
                                                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                                                ctx.fill();
                                            }
                                        }
                                        ctx.fillStyle = "#ffe57a";
                                        ctx.beginPath();
                                        ctx.moveTo(b.x - 3.5, b.y - 14);
                                        ctx.quadraticCurveTo(b.x, b.y - 25 - flicker * 0.6, b.x + 3.5, b.y - 14);
                                        ctx.closePath();
                                        ctx.fill();
                                    }
                                }
                                // Swirling wind-ripple lines
                                const rippleOffset = Math.sin(time * 4 + s.x) * 4;
                                ctx.strokeStyle = `rgba(255, 236, 180, ${0.42 * lvl})`;
                                ctx.lineWidth = 1.2;
                                ctx.beginPath();
                                ctx.moveTo(cx - rx * 0.45, cy - lvl * 2 + rippleOffset * 0.3);
                                ctx.quadraticCurveTo(cx, cy - lvl * 6, cx + rx * 0.45, cy - lvl * 2 - rippleOffset * 0.3);
                                ctx.stroke();
                            }
                            ctx.restore();
                        }
                    }

                    // Desert explorer cloak
                    ctx.fillStyle = "#1d8a86";
                    roundRectPath(ctx, cx - 10, baseY - 26 - bob, 20, 22, 6);
                    ctx.fill();
                    ctx.strokeStyle = "#114d4c";
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    function drawPlayer(c = ctx, time = gameState.time) {
                        const cx = player.x + player.width / 2;
                        const baseY = player.y + player.height;
                        const isWalk = player.isMoving;
                        const facing = player.facing;
                        const isSide = facing === "left" || facing === "right";
                        const dirX = facing === "left" ? -1 : 1;
                        function drawFootDust() {
                            for (const p of footDust) {
                                const alpha = Math.max(0, (p.life / p.maxLife) * 0.48);
                                ctx.fillStyle = `rgba(244, 214, 152, ${alpha})`;
                                ctx.beginPath();
                                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        }
                        function drawWindTufts(time) {
                            for (const t of windTufts) {
                                const sway = Math.sin(time * 2.2 + t.phase) * 3 * t.size;
                                ctx.save();
                                ctx.translate(t.x, t.y);
                                ctx.strokeStyle = "#5c7d3c";
                                ctx.lineWidth = 2;
                                ctx.lineCap = "round";

                                // Golden sash/scarf
                                ctx.fillStyle = "#f2c15a";
                                ctx.fillRect(cx - 10, baseY - 19 - bob, 20, 4);
                                // Idle breathing vs walking stride animation values
                                const breath = isWalk ? 0 : Math.sin(player.idlePhase) * 1.1;
                                const stride = isWalk ? Math.sin(player.walkPhase) : 0;
                                const bob = isWalk ? Math.abs(Math.sin(player.walkPhase)) * 3.4 : breath * 0.7;
                                const scarfWave = Math.sin(time * (isWalk ? 11 : 3.2)) * (isWalk ? 3.5 : 2.2);
                                function drawPlayer(c = ctx, time = gameState.time) {
                                    const cx = player.x + player.width / 2;
                                    const baseY = player.y + player.height;
                                    const isWalk = player.isMoving;
                                    const facing = player.facing;
                                    const isSide = facing === "left" || facing === "right";
                                    const dirX = facing === "left" ? -1 : 1;
                                    for (const dx of [-5, 0, 5]) {
                                        ctx.beginPath();
                                        ctx.moveTo(dx * t.size, 0);
                                        ctx.quadraticCurveTo(
                                            dx * t.size + sway * 0.6,
                                            -7 * t.size,
                                            dx * 1.4 * t.size + sway,
                                            -12 * t.size
                                        );
                                        ctx.stroke();
                                    }
                                    ctx.restore();
                                }
                            }

                            // Head
                            ctx.fillStyle = "#e8be92";
                            ctx.beginPath();
                            ctx.arc(cx, baseY - 30 - bob, 8.5, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.strokeStyle = "#6c4828";
                            ctx.lineWidth = 1.2;
                            ctx.stroke();
                            // Ground shadow (subtly shrinks when bouncing upward)
                            const shadowScale = 1 - Math.min(bob, 3.4) * 0.04;
                            c.fillStyle = "rgba(82, 46, 18, 0.42)";
                            c.beginPath();
                            c.ellipse(cx, baseY - 1, 13.5 * shadowScale, 5.8 * shadowScale, 0, 0, Math.PI * 2);
                            c.fill();
                            const breath = isWalk ? 0 : Math.sin(player.idlePhase) * 1.1;
                            const stride = isWalk ? Math.sin(player.walkPhase) : 0;
                            const bob = isWalk ? Math.abs(Math.sin(player.walkPhase)) * 3.4 : breath * 0.7;
                            const scarfWave = Math.sin(time * (isWalk ? 11 : 3.2)) * (isWalk ? 3.5 : 2.2);
                            function drawBraziers(time) {
                                for (const b of braziers) {
                                    const flicker = Math.sin(time * 12 + b.x) * 2;
                                    const glowR = 34 + flicker * 2;

                                    // Desert explorer hood/hat brim
                                    ctx.fillStyle = "#f2ead7";
                                    ctx.beginPath();
                                    ctx.arc(cx, baseY - 32 - bob, 9.5, Math.PI, 0);
                                    ctx.closePath();
                                    ctx.fill();
                                    ctx.strokeStyle = "#8a6d4b";
                                    ctx.stroke();
                                    c.save();
                                    c.translate(cx, baseY - bob);
                                    const shadowScale = 1 - Math.min(bob, 3.4) * 0.04;
                                    c.fillStyle = "rgba(82, 46, 18, 0.42)";
                                    c.beginPath();
                                    c.ellipse(cx, baseY - 1, 13.5 * shadowScale, 5.8 * shadowScale, 0, 0, Math.PI * 2);
                                    c.fill();
                                    const glow = ctx.createRadialGradient(b.x, b.y - 12, 2, b.x, b.y - 12, glowR);
                                    glow.addColorStop(0, "rgba(255, 210, 96, 0.55)");
                                    glow.addColorStop(0.5, "rgba(255, 130, 36, 0.2)");
                                    glow.addColorStop(1, "rgba(255, 130, 36, 0)");
                                    ctx.fillStyle = glow;
                                    ctx.beginPath();
                                    ctx.arc(b.x, b.y - 12, glowR, 0, Math.PI * 2);
                                    ctx.fill();

                                    // Subtle direction eyes when facing down/side
                                    if (player.facing !== "up") {
                                        const ox = player.facing === "left" ? -3 : player.facing === "right" ? 3 : 0;
                                        ctx.fillStyle = "#2b1d12";
                                        ctx.beginPath();
                                        ctx.arc(cx - 2.5 + ox * 0.6, baseY - 29 - bob, 1.3, 0, Math.PI * 2);
                                        ctx.arc(cx + 2.5 + ox * 0.6, baseY - 29 - bob, 1.3, 0, Math.PI * 2);
                                        ctx.fill();
                                    }
                                }
                                // Leather explorer boots with stride
                                function drawBoots() {
                                    c.fillStyle = "#5c361e";
                                    c.strokeStyle = "#2f1a0d";
                                    c.lineWidth = 1.2;
                                    c.save();
                                    c.translate(cx, baseY - bob);
                                    ctx.fillStyle = "#6d4826";
                                    ctx.fillRect(b.x - 8, b.y - 10, 16, 12);
                                    ctx.fillStyle = "#916337";
                                    ctx.fillRect(b.x - 11, b.y - 14, 22, 6);

                                    // Render frame
                                    function drawDustMotes() {
                                        for (const m of dustMotes) {
                                            ctx.fillStyle = `rgba(255, 236, 184, ${m.alpha})`;
                                            ctx.beginPath();
                                            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                                            ctx.fill();
                                        }
                                    }
                                    if (isSide) {
                                        const frontX = dirX * stride * 5.5;
                                        const backX = -dirX * stride * 5.5;
                                        const frontLift = Math.max(0, stride) * 2.5;
                                        const backLift = Math.max(0, -stride) * 2.5;
                                        function drawBoots() {
                                            c.fillStyle = "#5c361e";
                                            c.strokeStyle = "#2f1a0d";
                                            c.lineWidth = 1.2;
                                            ctx.fillStyle = "#ff8524";
                                            ctx.beginPath();
                                            ctx.moveTo(b.x - 7, b.y - 14);
                                            ctx.quadraticCurveTo(b.x - 2, b.y - 30 - flicker, b.x + flicker * 0.5, b.y - 32 - flicker);
                                            ctx.quadraticCurveTo(b.x + 5, b.y - 26, b.x + 7, b.y - 14);
                                            ctx.closePath();
                                            ctx.fill();

                                            function render() {
                                                ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
                                                drawBackground();
                                                drawPlayer();
                                                // Draw cached desert terrain
                                                ctx.drawImage(bgCanvas, 0, 0);
                                                roundRectPath(c, backX - 4, -7 - backLift, 8, 7, 2.5);
                                                c.fill();
                                                c.stroke();
                                                if (isSide) {
                                                    const frontX = dirX * stride * 5.5;
                                                    const backX = -dirX * stride * 5.5;
                                                    const frontLift = Math.max(0, stride) * 2.5;
                                                    const backLift = Math.max(0, -stride) * 2.5;
                                                    ctx.fillStyle = "#ffe57a";
                                                    ctx.beginPath();
                                                    ctx.moveTo(b.x - 3.5, b.y - 14);
                                                    ctx.quadraticCurveTo(b.x, b.y - 25 - flicker * 0.6, b.x + 3.5, b.y - 14);
                                                    ctx.closePath();
                                                    ctx.fill();
                                                }
                                            }

                                            // Swaying ground-level grass & scrub
                                            drawWindTufts(gameState.time);
                                            drawMechanisms();
                                            roundRectPath(c, frontX - 4, -7 - frontLift, 8, 7, 2.5);
                                            c.fill();
                                            c.stroke();
                                        } else {
                                            const leftY = -7 - Math.max(0, stride) * 3.2;
                                            const rightY = -7 - Math.max(0, -stride) * 3.2;
                                            roundRectPath(c, backX - 4, -7 - backLift, 8, 7, 2.5);
                                            c.fill();
                                            c.stroke();
                                            function drawFootDust() {
                                                for (const p of footDust) {
                                                    const alpha = Math.max(0, (p.life / p.maxLife) * 0.48);
                                                    ctx.fillStyle = `rgba(244, 214, 152, ${alpha})`;
                                                    ctx.beginPath();
                                                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                                                    ctx.fill();
                                                }
                                            }

                                            // Depth-sort world structures, plants, rocks & player
                                            const drawList = [
                                                ...renderables,
                                                {
                                                    sortY: player.y + player.height,
                                                    draw: drawPlayer,
                                                },
                                            ];
                                            drawList.sort((a, b) => a.sortY - b.sortY);
                                            roundRectPath(c, -8.5, leftY, 7, 7, 2.5);
                                            c.fill();
                                            c.stroke();
                                            roundRectPath(c, frontX - 4, -7 - frontLift, 8, 7, 2.5);
                                            c.fill();
                                            c.stroke();
                                        } else {
                                            const leftY = -7 - Math.max(0, stride) * 3.2;
                                            const rightY = -7 - Math.max(0, -stride) * 3.2;
                                            function drawPlayer(c = ctx, time = gameState.time) {
                                                const cx = player.x + player.width / 2;
                                                const baseY = player.y + player.height;
                                                const isWalk = player.isMoving;
                                                const facing = player.facing;
                                                const isSide = facing === "left" || facing === "right";
                                                const dirX = facing === "left" ? -1 : 1;

                                                for (const item of drawList) {
                                                    item.draw(ctx, gameState.time);
                                                }
                                                roundRectPath(c, 1.5, rightY, 7, 7, 2.5);
                                                c.fill();
                                                c.stroke();
                                            }
                                        }
                                        roundRectPath(c, -8.5, leftY, 7, 7, 2.5);
                                        c.fill();
                                        c.stroke();
                                        const breath = isWalk ? 0 : Math.sin(player.idlePhase) * 1.1;
                                        const stride = isWalk ? Math.sin(player.walkPhase) : 0;
                                        const bob = isWalk ? Math.abs(Math.sin(player.walkPhase)) * 3.4 : breath * 0.7;
                                        const scarfWave = Math.sin(time * (isWalk ? 11 : 3.2)) * (isWalk ? 3.5 : 2.2);

                                        // Animated temple braziers on top of steps
                                        drawBraziers(gameState.time);
                                        // Billowing golden-amber scarf tail
                                        function drawScarfTail(anchorX, anchorY, trailX) {
                                            c.fillStyle = "#e8a838";
                                            c.strokeStyle = "#7a4a16";
                                            c.lineWidth = 1.1;
                                            c.beginPath();
                                            c.moveTo(anchorX, anchorY - 2);
                                            c.quadraticCurveTo(
                                                anchorX + trailX * 0.65,
                                                anchorY + 1 + scarfWave * 0.5,
                                                anchorX + trailX,
                                                anchorY + 7 + scarfWave
                                            );
                                            c.lineTo(anchorX + trailX - Math.sign(trailX || 1) * 5, anchorY + 10 + scarfWave * 0.8);
                                            c.quadraticCurveTo(anchorX + trailX * 0.45, anchorY + 5, anchorX, anchorY + 3);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                        }
                                        roundRectPath(c, 1.5, rightY, 7, 7, 2.5);
                                        c.fill();
                                        c.stroke();
                                    }
                                }
                                const shadowScale = 1 - Math.min(bob, 3.4) * 0.04;
                                c.fillStyle = "rgba(82, 46, 18, 0.42)";
                                c.beginPath();
                                c.ellipse(cx, baseY - 1, 13.5 * shadowScale, 5.8 * shadowScale, 0, 0, Math.PI * 2);
                                c.fill();

                                // Drifting golden sand particles
                                drawDustMotes();
                                drawInscriptionHint();

                                // Level 1 completion banner when all 4 relics (3 waystones + hidden relic) are collected
                                if (gameState.score >= 4) {
                                    ctx.save();
                                    ctx.fillStyle = "rgba(34, 22, 13, 0.86)";
                                    roundRectPath(ctx, GAME_WIDTH / 2 - 175, 14, 350, 32, 12);
                                    ctx.fill();
                                    ctx.strokeStyle = "#f4c96b";
                                    ctx.lineWidth = 1.6;
                                    ctx.stroke();
                                    ctx.fillStyle = "#62e0d2";
                                    ctx.font = "700 14px system-ui, sans-serif";
                                    ctx.textAlign = "center";
                                    ctx.textBaseline = "middle";
                                    ctx.fillText("Level 1 Complete — All 4 Relics Found!", GAME_WIDTH / 2, 30);
                                    ctx.restore();
                                }
                                // Explorer backpack with rolled canvas bedroll
                                function drawBackpack() {
                                    if (facing === "up") {
                                        c.fillStyle = "#8a562e";
                                        c.strokeStyle = "#472914";
                                        c.lineWidth = 1.3;
                                        roundRectPath(c, -9, -24 + breath * 0.25, 18, 16, 4);
                                        c.fill();
                                        c.stroke();
                                        function drawScarfTail(anchorX, anchorY, trailX) {
                                            c.fillStyle = "#e8a838";
                                            c.strokeStyle = "#7a4a16";
                                            c.lineWidth = 1.1;
                                            c.beginPath();
                                            c.moveTo(anchorX, anchorY - 2);
                                            c.quadraticCurveTo(
                                                anchorX + trailX * 0.65,
                                                anchorY + 1 + scarfWave * 0.5,
                                                anchorX + trailX,
                                                anchorY + 7 + scarfWave
                                            );
                                            c.lineTo(anchorX + trailX - Math.sign(trailX || 1) * 5, anchorY + 10 + scarfWave * 0.8);
                                            c.quadraticCurveTo(anchorX + trailX * 0.45, anchorY + 5, anchorX, anchorY + 3);
                                            c.closePath();
                                            c.fill();
                                            c.stroke();
                                        }
                                        c.save();
                                        c.translate(cx, baseY - bob);

                                        // Sync HUD values
                                        hpElement.textContent = gameState.hp;
                                        scoreElement.textContent = gameState.score;
                                    }
                                    c.fillStyle = "#d9c29c";
                                    roundRectPath(c, -10, -27 + breath * 0.25, 20, 6, 3);
                                    c.fill();
                                    c.stroke();
                                    function drawBackpack() {
                                        if (facing === "up") {
                                            c.fillStyle = "#8a562e";
                                            c.strokeStyle = "#472914";
                                            c.lineWidth = 1.3;
                                            roundRectPath(c, -9, -24 + breath * 0.25, 18, 16, 4);
                                            c.fill();
                                            c.stroke();
                                            function drawBoots() {
                                                c.fillStyle = "#5c361e";
                                                c.strokeStyle = "#2f1a0d";
                                                c.lineWidth = 1.2;

                                                // Initialize desert environment
                                                buildDesertBackground();
                                                populateDesertScene();
                                                c.fillStyle = "#f2c15a";
                                                c.fillRect(-5, -18 + breath * 0.25, 3, 3);
                                                c.fillRect(2, -18 + breath * 0.25, 3, 3);
                                            } else if (isSide) {
                                                const packX = -dirX * 10;
                                                c.fillStyle = "#8a562e";
                                                c.strokeStyle = "#472914";
                                                c.lineWidth = 1.2;
                                                roundRectPath(c, packX - 4, -24 + breath * 0.25, 8, 15, 3);
                                                c.fill();
                                                c.stroke();
                                                c.fillStyle = "#d9c29c";
                                                roundRectPath(c, -10, -27 + breath * 0.25, 20, 6, 3);
                                                c.fill();
                                                c.stroke();
                                                if (isSide) {
                                                    const frontX = dirX * stride * 5.5;
                                                    const backX = -dirX * stride * 5.5;
                                                    const frontLift = Math.max(0, stride) * 2.5;
                                                    const backLift = Math.max(0, -stride) * 2.5;

                                                    // Main game loop using delta time
                                                    let lastTime = 0;
                                                    c.fillStyle = "#d9c29c";
                                                    c.beginPath();
                                                    c.arc(packX, -25 + breath * 0.25, 4, 0, Math.PI * 2);
                                                    c.fill();
                                                    c.stroke();
                                                }
                                            }
                                            c.fillStyle = "#f2c15a";
                                            c.fillRect(-5, -18 + breath * 0.25, 3, 3);
                                            c.fillRect(2, -18 + breath * 0.25, 3, 3);
                                        } else if (isSide) {
                                            const packX = -dirX * 10;
                                            c.fillStyle = "#8a562e";
                                            c.strokeStyle = "#472914";
                                            c.lineWidth = 1.2;
                                            roundRectPath(c, packX - 4, -24 + breath * 0.25, 8, 15, 3);
                                            c.fill();
                                            c.stroke();
                                            roundRectPath(c, backX - 4, -7 - backLift, 8, 7, 2.5);
                                            c.fill();
                                            c.stroke();

                                            function gameLoop(timestamp) {
                                                if (!lastTime) lastTime = timestamp;
                                                const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
                                                lastTime = timestamp;
                                                // 1. Boots
                                                drawBoots();
                                                c.fillStyle = "#d9c29c";
                                                c.beginPath();
                                                c.arc(packX, -25 + breath * 0.25, 4, 0, Math.PI * 2);
                                                c.fill();
                                                c.stroke();
                                            }
                                        }
                                        roundRectPath(c, frontX - 4, -7 - frontLift, 8, 7, 2.5);
                                        c.fill();
                                        c.stroke();
                                    } else {
                                        const leftY = -7 - Math.max(0, stride) * 3.2;
                                        const rightY = -7 - Math.max(0, -stride) * 3.2;

                                        if (gameState.isRunning) {
                                            update(dt);
                                        }
                                        render();
                                        // 2. Behind-body scarf tail & backpack when facing down/side
                                        if (facing === "down") {
                                            drawScarfTail(4, -21, 12 + (isWalk ? 4 : 0));
                                        } else if (isSide) {
                                            drawBackpack();
                                            drawScarfTail(-dirX * 4, -21, -dirX * (12 + (isWalk ? 5 : 0)));
                                        }
                                        drawBoots();
                                        roundRectPath(c, -8.5, leftY, 7, 7, 2.5);
                                        c.fill();
                                        c.stroke();

                                        requestAnimationFrame(gameLoop);
                                    }
                                    // 3. Arms swinging with stride (front/back views)
                                    const armSwing = stride * 4.5;
                                    if (!isSide) {
                                        c.fillStyle = "#156d6a";
                                        c.strokeStyle = "#0e4342";
                                        c.lineWidth = 1.2;
                                        if (facing === "down") {
                                            drawScarfTail(4, -21, 12 + (isWalk ? 4 : 0));
                                        } else if (isSide) {
                                            drawBackpack();
                                            drawScarfTail(-dirX * 4, -21, -dirX * (12 + (isWalk ? 5 : 0)));
                                        }
                                        roundRectPath(c, 1.5, rightY, 7, 7, 2.5);
                                        c.fill();
                                        c.stroke();
                                    }
                                }

                                requestAnimationFrame(gameLoop);
                                roundRectPath(c, -13, -23 + armSwing * 0.45, 5, 11, 2.5);
                                c.fill();
                                c.stroke();
                                const armSwing = stride * 4.5;
                                if (!isSide) {
                                    c.fillStyle = "#156d6a";
                                    c.strokeStyle = "#0e4342";
                                    c.lineWidth = 1.2;
                                    function drawScarfTail(anchorX, anchorY, trailX) {
                                        c.fillStyle = "#e8a838";
                                        c.strokeStyle = "#7a4a16";
                                        c.lineWidth = 1.1;
                                        c.beginPath();
                                        c.moveTo(anchorX, anchorY - 2);
                                        c.quadraticCurveTo(
                                            anchorX + trailX * 0.65,
                                            anchorY + 1 + scarfWave * 0.5,
                                            anchorX + trailX,
                                            anchorY + 7 + scarfWave
                                        );
                                        c.lineTo(anchorX + trailX - Math.sign(trailX || 1) * 5, anchorY + 10 + scarfWave * 0.8);
                                        c.quadraticCurveTo(anchorX + trailX * 0.45, anchorY + 5, anchorX, anchorY + 3);
                                        c.closePath();
                                        c.fill();
                                        c.stroke();
                                    }

                                    roundRectPath(c, 8, -23 - armSwing * 0.45, 5, 11, 2.5);
                                    c.fill();
                                    c.stroke();
                                    roundRectPath(c, -13, -23 + armSwing * 0.45, 5, 11, 2.5);
                                    c.fill();
                                    c.stroke();
                                    function drawBackpack() {
                                        if (facing === "up") {
                                            c.fillStyle = "#8a562e";
                                            c.strokeStyle = "#472914";
                                            c.lineWidth = 1.3;
                                            roundRectPath(c, -9, -24 + breath * 0.25, 18, 16, 4);
                                            c.fill();
                                            c.stroke();

                                            c.fillStyle = "#e8be92";
                                            c.beginPath();
                                            c.arc(-10.5, -12 + armSwing * 0.45, 2.3, 0, Math.PI * 2);
                                            c.arc(10.5, -12 - armSwing * 0.45, 2.3, 0, Math.PI * 2);
                                            c.fill();
                                        }
                                        roundRectPath(c, 8, -23 - armSwing * 0.45, 5, 11, 2.5);
                                        c.fill();
                                        c.stroke();
                                        c.fillStyle = "#d9c29c";
                                        roundRectPath(c, -10, -27 + breath * 0.25, 20, 6, 3);
                                        c.fill();
                                        c.stroke();

                                        // 4. Explorer cloak / tunic torso
                                        const torsoW = isSide ? 16 : 20;
                                        const torsoGrad = c.createLinearGradient(-torsoW / 2, -26, torsoW / 2, -6);
                                        torsoGrad.addColorStop(0, "#24a09b");
                                        torsoGrad.addColorStop(1, "#146e6b");
                                        c.fillStyle = torsoGrad;
                                        roundRectPath(c, -torsoW / 2, -25, torsoW, 19, 5);
                                        c.fill();
                                        c.strokeStyle = "#0f4241";
                                        c.lineWidth = 1.4;
                                        c.stroke();
                                        c.fillStyle = "#e8be92";
                                        c.beginPath();
                                        c.arc(-10.5, -12 + armSwing * 0.45, 2.3, 0, Math.PI * 2);
                                        c.arc(10.5, -12 - armSwing * 0.45, 2.3, 0, Math.PI * 2);
                                        c.fill();
                                    }
                                    c.fillStyle = "#f2c15a";
                                    c.fillRect(-5, -18 + breath * 0.25, 3, 3);
                                    c.fillRect(2, -18 + breath * 0.25, 3, 3);
                                } else if (isSide) {
                                    const packX = -dirX * 10;
                                    c.fillStyle = "#8a562e";
                                    c.strokeStyle = "#472914";
                                    c.lineWidth = 1.2;
                                    roundRectPath(c, packX - 4, -24 + breath * 0.25, 8, 15, 3);
                                    c.fill();
                                    c.stroke();

                                    // Leather belt & golden buckle
                                    c.fillStyle = "#5c361e";
                                    c.fillRect(-torsoW / 2 + 1, -13, torsoW - 2, 3.5);
                                    if (facing === "down") {
                                        c.fillStyle = "#f2c65e";
                                        c.fillRect(-2.5, -13.5, 5, 4.5);
                                    }
                                    const torsoW = isSide ? 16 : 20;
                                    const torsoGrad = c.createLinearGradient(-torsoW / 2, -26, torsoW / 2, -6);
                                    torsoGrad.addColorStop(0, "#24a09b");
                                    torsoGrad.addColorStop(1, "#146e6b");
                                    c.fillStyle = torsoGrad;
                                    roundRectPath(c, -torsoW / 2, -25, torsoW, 19, 5);
                                    c.fill();
                                    c.strokeStyle = "#0f4241";
                                    c.lineWidth = 1.4;
                                    c.stroke();
                                    c.fillStyle = "#d9c29c";
                                    c.beginPath();
                                    c.arc(packX, -25 + breath * 0.25, 4, 0, Math.PI * 2);
                                    c.fill();
                                    c.stroke();
                                }
                            }

                            // Front arm in side view
                            if (isSide) {
                                const swingX = dirX * stride * 4.5;
                                c.fillStyle = "#1c8783";
                                c.strokeStyle = "#0f4241";
                                c.lineWidth = 1.2;
                                roundRectPath(c, swingX - 2.5, -22, 5, 11, 2.5);
                                c.fill();
                                c.stroke();
                                c.fillStyle = "#e8be92";
                                c.beginPath();
                                c.arc(swingX, -11, 2.3, 0, Math.PI * 2);
                                c.fill();
                            }
                            c.fillStyle = "#5c361e";
                            c.fillRect(-torsoW / 2 + 1, -13, torsoW - 2, 3.5);
                            if (facing === "down") {
                                c.fillStyle = "#f2c65e";
                                c.fillRect(-2.5, -13.5, 5, 4.5);
                            }
                            drawBoots();

                            // Backpack drawn on top of cloak when facing up
                            if (facing === "up") {
                                drawBackpack();
                            }
                            if (isSide) {
                                const swingX = dirX * stride * 4.5;
                                c.fillStyle = "#1c8783";
                                c.strokeStyle = "#0f4241";
                                c.lineWidth = 1.2;
                                roundRectPath(c, swingX - 2.5, -22, 5, 11, 2.5);
                                c.fill();
                                c.stroke();
                                c.fillStyle = "#e8be92";
                                c.beginPath();
                                c.arc(swingX, -11, 2.3, 0, Math.PI * 2);
                                c.fill();
                            }
                            if (facing === "down") {
                                drawScarfTail(4, -21, 12 + (isWalk ? 4 : 0));
                            } else if (isSide) {
                                drawBackpack();
                                drawScarfTail(-dirX * 4, -21, -dirX * (12 + (isWalk ? 5 : 0)));
                            }

                            // Golden scarf wrap around neck
                            c.fillStyle = "#f2c15a";
                            c.strokeStyle = "#8a5a1e";
                            c.lineWidth = 1;
                            roundRectPath(c, -torsoW / 2 - 1, -26, torsoW + 2, 5.5, 2.5);
                            c.fill();
                            c.stroke();
                            if (facing === "up") {
                                drawBackpack();
                            }
                            const armSwing = stride * 4.5;
                            if (!isSide) {
                                c.fillStyle = "#156d6a";
                                c.strokeStyle = "#0e4342";
                                c.lineWidth = 1.2;

                                if (facing === "up") {
                                    drawScarfTail(0, -22, 10 + (isWalk ? 4 : 0));
                                }
                                c.fillStyle = "#f2c15a";
                                c.strokeStyle = "#8a5a1e";
                                c.lineWidth = 1;
                                roundRectPath(c, -torsoW / 2 - 1, -26, torsoW + 2, 5.5, 2.5);
                                c.fill();
                                c.stroke();
                                roundRectPath(c, -13, -23 + armSwing * 0.45, 5, 11, 2.5);
                                c.fill();
                                c.stroke();

                                // 5. Head
                                const headY = -32 - breath * 0.25;
                                c.fillStyle = "#e8be92";
                                c.beginPath();
                                c.arc(0, headY, 8.8, 0, Math.PI * 2);
                                c.fill();
                                c.strokeStyle = "#6c4828";
                                c.lineWidth = 1.2;
                                c.stroke();
                                if (facing === "up") {
                                    drawScarfTail(0, -22, 10 + (isWalk ? 4 : 0));
                                }
                                roundRectPath(c, 8, -23 - armSwing * 0.45, 5, 11, 2.5);
                                c.fill();
                                c.stroke();

                                // Eyes (with natural blinking) when facing down or side
                                if (facing !== "up") {
                                    const eyeY = headY + 1;
                                    c.fillStyle = "#2b1d12";
                                    if (isSide) {
                                        const ex = dirX * 4.2;
                                        if (player.isBlinking) {
                                            c.fillRect(ex - 1.8, eyeY, 3.6, 1.1);
                                        } else {
                                            c.beginPath();
                                            c.arc(ex, eyeY, 1.45, 0, Math.PI * 2);
                                            c.fill();
                                        }
                                    } else {
                                        if (player.isBlinking) {
                                            c.fillRect(-4.6, eyeY, 3.2, 1.1);
                                            c.fillRect(1.4, eyeY, 3.2, 1.1);
                                        } else {
                                            c.beginPath();
                                            c.arc(-3, eyeY, 1.45, 0, Math.PI * 2);
                                            c.arc(3, eyeY, 1.45, 0, Math.PI * 2);
                                            c.fill();
                                        }
                                    }
                                }
                                const headY = -32 - breath * 0.25;
                                c.fillStyle = "#e8be92";
                                c.beginPath();
                                c.arc(0, headY, 8.8, 0, Math.PI * 2);
                                c.fill();
                                c.strokeStyle = "#6c4828";
                                c.lineWidth = 1.2;
                                c.stroke();
                                c.fillStyle = "#e8be92";
                                c.beginPath();
                                c.arc(-10.5, -12 + armSwing * 0.45, 2.3, 0, Math.PI * 2);
                                c.arc(10.5, -12 - armSwing * 0.45, 2.3, 0, Math.PI * 2);
                                c.fill();
                            }

                            // 6. Desert explorer sun-hat
                            c.fillStyle = "#f2e6cf";
                            c.strokeStyle = "#7d5f3c";
                            c.lineWidth = 1.3;
                            c.beginPath();
                            c.ellipse(0, headY - 4.5, 12.2, 3.6, 0, 0, Math.PI * 2);
                            c.fill();
                            c.stroke();
                            if (facing !== "up") {
                                const eyeY = headY + 1;
                                c.fillStyle = "#2b1d12";
                                if (isSide) {
                                    const ex = dirX * 4.2;
                                    if (player.isBlinking) {
                                        c.fillRect(ex - 1.8, eyeY, 3.6, 1.1);
                                    } else {
                                        c.beginPath();
                                        c.arc(ex, eyeY, 1.45, 0, Math.PI * 2);
                                        c.fill();
                                    }
                                } else {
                                    if (player.isBlinking) {
                                        c.fillRect(-4.6, eyeY, 3.2, 1.1);
                                        c.fillRect(1.4, eyeY, 3.2, 1.1);
                                    } else {
                                        c.beginPath();
                                        c.arc(-3, eyeY, 1.45, 0, Math.PI * 2);
                                        c.arc(3, eyeY, 1.45, 0, Math.PI * 2);
                                        c.fill();
                                    }
                                }
                            }
                            const torsoW = isSide ? 16 : 20;
                            const torsoGrad = c.createLinearGradient(-torsoW / 2, -26, torsoW / 2, -6);
                            torsoGrad.addColorStop(0, "#24a09b");
                            torsoGrad.addColorStop(1, "#146e6b");
                            c.fillStyle = torsoGrad;
                            roundRectPath(c, -torsoW / 2, -25, torsoW, 19, 5);
                            c.fill();
                            c.strokeStyle = "#0f4241";
                            c.lineWidth = 1.4;
                            c.stroke();

                            c.beginPath();
                            c.arc(0, headY - 4.5, 8.8, Math.PI, 0);
                            c.closePath();
                            c.fill();
                            c.stroke();
                            c.fillStyle = "#f2e6cf";
                            c.strokeStyle = "#7d5f3c";
                            c.lineWidth = 1.3;
                            c.beginPath();
                            c.ellipse(0, headY - 4.5, 12.2, 3.6, 0, 0, Math.PI * 2);
                            c.fill();
                            c.stroke();
                            c.fillStyle = "#5c361e";
                            c.fillRect(-torsoW / 2 + 1, -13, torsoW - 2, 3.5);
                            if (facing === "down") {
                                c.fillStyle = "#f2c65e";
                                c.fillRect(-2.5, -13.5, 5, 4.5);
                            }

                            // Teal explorer hat band
                            c.fillStyle = "#1d8a86";
                            c.fillRect(-8.3, headY - 7, 16.6, 2.8);
                            c.beginPath();
                            c.arc(0, headY - 4.5, 8.8, Math.PI, 0);
                            c.closePath();
                            c.fill();
                            c.stroke();
                            if (isSide) {
                                const swingX = dirX * stride * 4.5;
                                c.fillStyle = "#1c8783";
                                c.strokeStyle = "#0f4241";
                                c.lineWidth = 1.2;
                                roundRectPath(c, swingX - 2.5, -22, 5, 11, 2.5);
                                c.fill();
                                c.stroke();
                                c.fillStyle = "#e8be92";
                                c.beginPath();
                                c.arc(swingX, -11, 2.3, 0, Math.PI * 2);
                                c.fill();
                            }

                            c.restore();
                        }
                        c.fillStyle = "#1d8a86";
                        c.fillRect(-8.3, headY - 7, 16.6, 2.8);
                        if (facing === "up") {
                            drawBackpack();
                        }

                        function drawDustMotes() {
                            for (const m of dustMotes) {
                                ctx.fillStyle = `rgba(255, 236, 184, ${m.alpha})`;
                                ctx.beginPath();
                                ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        }
                        c.restore();
                    }
                    c.fillStyle = "#f2c15a";
                    c.strokeStyle = "#8a5a1e";
                    c.lineWidth = 1;
                    roundRectPath(c, -torsoW / 2 - 1, -26, torsoW + 2, 5.5, 2.5);
                    c.fill();
                    c.stroke();

                    function render() {
                        ctx.drawImage(bgCanvas, 0, 0);
                        function drawDustMotes() {
                            for (const m of dustMotes) {
                                ctx.fillStyle = `rgba(255, 236, 184, ${m.alpha})`;
                                ctx.beginPath();
                                ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        }
                        if (facing === "up") {
                            drawScarfTail(0, -22, 10 + (isWalk ? 4 : 0));
                        }

                        drawWindTufts(gameState.time);
                        drawMechanisms();
                        drawFootDust();
                        function render() {
                            ctx.drawImage(bgCanvas, 0, 0);
                            const headY = -32 - breath * 0.25;
                            c.fillStyle = "#e8be92";
                            c.beginPath();
                            c.arc(0, headY, 8.8, 0, Math.PI * 2);
                            c.fill();
                            c.strokeStyle = "#6c4828";
                            c.lineWidth = 1.2;
                            c.stroke();

                            const drawList = [
                                ...renderables,
                                {
                                    sortY: player.y + player.height,
                                    draw: (c, t) => drawPlayer(c, t),
                                },
                            ];
                            drawList.sort((a, b) => a.sortY - b.sortY);
                            drawWindTufts(gameState.time);
                            drawMechanisms();
                            drawFootDust();
                            if (facing !== "up") {
                                const eyeY = headY + 1;
                                c.fillStyle = "#2b1d12";
                                if (isSide) {
                                    const ex = dirX * 4.2;
                                    if (player.isBlinking) {
                                        c.fillRect(ex - 1.8, eyeY, 3.6, 1.1);
                                    } else {
                                        c.beginPath();
                                        c.arc(ex, eyeY, 1.45, 0, Math.PI * 2);
                                        c.fill();
                                    }
                                } else {
                                    if (player.isBlinking) {
                                        c.fillRect(-4.6, eyeY, 3.2, 1.1);
                                        c.fillRect(1.4, eyeY, 3.2, 1.1);
                                    } else {
                                        c.beginPath();
                                        c.arc(-3, eyeY, 1.45, 0, Math.PI * 2);
                                        c.arc(3, eyeY, 1.45, 0, Math.PI * 2);
                                        c.fill();
                                    }
                                }
                            }

                            for (const item of drawList) {
                                item.draw(ctx, gameState.time);
                            }
                            const drawList = [
                                ...renderables,
                                {
                                    sortY: player.y + player.height,
                                    draw: (c, t) => drawPlayer(c, t),
                                },
                            ];
                            drawList.sort((a, b) => a.sortY - b.sortY);
                            c.fillStyle = "#f2e6cf";
                            c.strokeStyle = "#7d5f3c";
                            c.lineWidth = 1.3;
                            c.beginPath();
                            c.ellipse(0, headY - 4.5, 12.2, 3.6, 0, 0, Math.PI * 2);
                            c.fill();
                            c.stroke();

                            drawBraziers(gameState.time);
                            drawDustMotes();
                            drawInscriptionHint();

                            // Level 1 completion banner when all 4 relics (3 waystones + hidden relic) are collected
                            if (gameState.score >= 4) {
                                ctx.save();
                                ctx.fillStyle = "rgba(34, 22, 13, 0.86)";
                                roundRectPath(ctx, GAME_WIDTH / 2 - 175, 14, 350, 32, 12);
                                ctx.fill();
                                ctx.strokeStyle = "#f4c96b";
                                ctx.lineWidth = 1.6;
                                ctx.stroke();
                                ctx.fillStyle = "#62e0d2";
                                ctx.font = "700 14px system-ui, sans-serif";
                                ctx.textAlign = "center";
                                ctx.textBaseline = "middle";
                                ctx.fillText("Level 1 Complete — All 4 Relics Found!", GAME_WIDTH / 2, 30);
                                ctx.restore();
                            }
                            for (const item of drawList) {
                                item.draw(ctx, gameState.time);
                            }
                            c.beginPath();
                            c.arc(0, headY - 4.5, 8.8, Math.PI, 0);
                            c.closePath();
                            c.fill();
                            c.stroke();

                            hpElement.textContent = gameState.hp;
                            scoreElement.textContent = gameState.score;
                        }
                        drawBraziers(gameState.time);
                        drawDustMotes();
                        drawInscriptionHint();

                        // Level 1 completion banner when all 4 relics (3 waystones + hidden relic) are collected
                        if (gameState.score >= 4) {
                            ctx.save();
                            ctx.fillStyle = "rgba(34, 22, 13, 0.86)";
                            roundRectPath(ctx, GAME_WIDTH / 2 - 175, 14, 350, 32, 12);
                            ctx.fill();
                            ctx.strokeStyle = "#f4c96b";
                            ctx.lineWidth = 1.6;
                            ctx.stroke();
                            ctx.fillStyle = "#62e0d2";
                            ctx.font = "700 14px system-ui, sans-serif";
                            ctx.textAlign = "center";
                            ctx.textBaseline = "middle";
                            ctx.fillText("Level 1 Complete — All 4 Relics Found!", GAME_WIDTH / 2, 30);
                            ctx.restore();
                        }
                        c.fillStyle = "#1d8a86";
                        c.fillRect(-8.3, headY - 7, 16.6, 2.8);

                        // Initialize desert environment & place explorer at starting position
                        buildDesertBackground();
                        populateDesertScene();
                        resetPlayerToStart();
                        hpElement.textContent = gameState.hp;
                        scoreElement.textContent = gameState.score;
                    }
                    c.restore();
                }

                // Main game loop using delta time
                let lastTime = 0;
                // Initialize desert environment & place explorer at starting position
                buildDesertBackground();
                populateDesertScene();
                resetPlayerToStart();
                function drawDustMotes() {
                    for (const m of dustMotes) {
                        ctx.fillStyle = `rgba(255, 236, 184, ${m.alpha})`;
                        ctx.beginPath();
                        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                function gameLoop(timestamp) {
                    if (!lastTime) lastTime = timestamp;
                    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
                    lastTime = timestamp;
                    // Main game loop using delta time
                    let lastTime = 0;
                    function render() {
                        ctx.drawImage(bgCanvas, 0, 0);

                        if (gameState.isRunning) {
                            update(dt);
                        }
                        render();
                        function gameLoop(timestamp) {
                            if (!lastTime) lastTime = timestamp;
                            const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
                            lastTime = timestamp;
                            drawShiftingSandPaths(gameState.time);
                            drawAncientMarkings(gameState.time);
                            drawWaystones();
                            drawHiddenRelic(gameState.time);
                            drawWindTufts(gameState.time);
                            drawMechanisms();
                            drawFootDust();

                            requestAnimationFrame(gameLoop);
                        }
                        if (gameState.isRunning) {
                            update(dt);
                        }
                        render();
                        const drawList = [
                            ...renderables,
                            {
                                sortY: player.y + player.height,
                                draw: (c, t) => drawPlayer(c, t),
                            },
                        ];
                        drawList.sort((a, b) => a.sortY - b.sortY);

                        requestAnimationFrame(gameLoop);
                        requestAnimationFrame(gameLoop);
                    }
                    for (const item of drawList) {
                        item.draw(ctx, gameState.time);
                    }

                    requestAnimationFrame(gameLoop);
                    drawBraziers(gameState.time);
                    drawDustMotes();
                    drawInscriptionHint();

                    // Level 1 completion banner when all 4 relics (3 waystones + hidden relic) are collected
                    if (gameState.score >= 4) {
                        ctx.save();
                        ctx.fillStyle = "rgba(34, 22, 13, 0.86)";
                        roundRectPath(ctx, GAME_WIDTH / 2 - 175, 14, 350, 32, 12);
                        ctx.fill();
                        ctx.strokeStyle = "#f4c96b";
                        ctx.lineWidth = 1.6;
                        ctx.stroke();
                        ctx.fillStyle = "#62e0d2";
                        ctx.font = "700 14px system-ui, sans-serif";
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillText("Level 1 Complete — All 4 Relics Found!", GAME_WIDTH / 2, 30);
                        ctx.restore();
                    }

                    hpElement.textContent = gameState.hp;
                    scoreElement.textContent = gameState.score;
                }

                // Initialize desert environment & place explorer at starting position
                buildDesertBackground();
                populateDesertScene();
                resetPlayerToStart();

                // Main game loop using delta time
                let lastTime = 0;

                function gameLoop(timestamp) {
                    if (!lastTime) lastTime = timestamp;
                    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
                    lastTime = timestamp;

                    if (gameState.isRunning) {
                        update(dt);
                    }
                    render();

                    requestAnimationFrame(gameLoop);
                }

                requestAnimationFrame(gameLoop);
