/* ═══════════════════════════════════════════
   SNAKE GAME — script.js
   ═══════════════════════════════════════════ */

/* ── DOM refs ── */
const boardEl    = document.getElementById('board');
const boardWrap  = document.getElementById('board-wrap');
const scoreEl    = document.getElementById('score');
const highEl     = document.getElementById('high-score');
const timerEl    = document.getElementById('timer');
const pauseEl    = document.getElementById('pause-banner');

const startModal  = document.getElementById('start-modal');
const endModal    = document.getElementById('end-modal');
const startBtn    = document.getElementById('start-btn');
const restartBtn  = document.getElementById('restart-btn');
const finalScore  = document.getElementById('final-score');
const finalBest   = document.getElementById('final-best');
const endIcon     = document.getElementById('end-icon');
const endTitle    = document.getElementById('end-title');
const endSub      = document.getElementById('end-sub');

/* ── Game state ── */
let cols, rows, blocks;
let snake, food, direction, nextDirection;
let score     = 0;
let highScore = 0;
let seconds   = 0;
let speed     = 150;   // ms per tick — overridden by difficulty picker
let paused    = false;
let running   = false;
let gameInterval  = null;
let timerInterval = null;

/* ── Direction maps ── */
const OPP_DIR = { up: 'down', down: 'up', left: 'right', right: 'left' };
const KEY_MAP  = {
    ArrowUp:    'up',
    ArrowDown:  'down',
    ArrowLeft:  'left',
    ArrowRight: 'right',
    w: 'up',
    s: 'down',
    a: 'left',
    d: 'right'
};

/* ── Game over messages ── */
const DEATH_MSGS = [
    ['💀', 'GAME OVER',   'YOUR SNAKE HAS PERISHED'],
    ['💥', 'COLLISION',   'CONTACT DETECTED — FATAL'],
    ['☠️', 'TERMINATED',  'SIGNAL LOST'],
];

/* ─────────────────────────────
   Helpers
───────────────────────────── */

/** Zero-pad to 3 digits, e.g. 7 → "007" */
function pad3(n) {
    return String(n).padStart(3, '0');
}

/** Format seconds → "MM:SS" */
function fmtTime(s) {
    const m   = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
}

/** Remove all state classes from a cell */
function clearBlock(r, c) {
    const el = blocks[`${r},${c}`];
    if (el) el.classList.remove('fill', 'fill-head', 'food');
}

/* ─────────────────────────────
   Board construction
───────────────────────────── */

function buildBoard() {
    boardEl.innerHTML = '';

    const CELL = 14; // px per grid cell
    const W    = boardWrap.clientWidth;
    const H    = boardWrap.clientHeight;

    cols = Math.floor(W / CELL);
    rows = Math.floor(H / CELL);

    /* Size the grid exactly to fit whole cells, centred in the wrapper */
    boardEl.style.gridTemplateColumns = `repeat(${cols}, ${CELL}px)`;
    boardEl.style.gridTemplateRows    = `repeat(${rows}, ${CELL}px)`;
    boardEl.style.width               = `${cols * CELL}px`;
    boardEl.style.height              = `${rows * CELL}px`;
    boardEl.style.position            = 'absolute';
    boardEl.style.top                 = '50%';
    boardEl.style.left                = '50%';
    boardEl.style.transform           = 'translate(-50%, -50%)';

    /* Create cell elements */
    blocks = {};
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const div = document.createElement('div');
            div.classList.add('block');
            boardEl.appendChild(div);
            blocks[`${r},${c}`] = div;
        }
    }
}

/* ─────────────────────────────
   Snake initialisation
───────────────────────────── */

function initSnake() {
    const midR = Math.floor(rows / 2);
    const midC = Math.floor(cols / 2);

    snake = [
        { r: midR, c: midC + 2 },   // head
        { r: midR, c: midC + 1 },
        { r: midR, c: midC     },
    ];

    direction     = 'right';
    nextDirection = 'right';
    food          = null;
    score         = 0;
    seconds       = 0;

    scoreEl.textContent = pad3(0);
    timerEl.textContent = '00:00';

    renderAll();
    placeFood();
}

/* ─────────────────────────────
   Rendering
───────────────────────────── */

function renderAll() {
    snake.forEach((seg, i) => {
        const el = blocks[`${seg.r},${seg.c}`];
        if (!el) return;
        el.classList.remove('fill', 'fill-head');
        el.classList.add(i === 0 ? 'fill-head' : 'fill');
    });
}

function placeFood() {
    if (food) return;

    let r, c;
    /* Pick a cell not occupied by the snake */
    do {
        r = Math.floor(Math.random() * rows);
        c = Math.floor(Math.random() * cols);
    } while (snake.some(s => s.r === r && s.c === c));

    food = { r, c };
    const el = blocks[`${r},${c}`];
    if (el) el.classList.add('food');
}

/* ─────────────────────────────
   Game loop tick
───────────────────────────── */

function step() {
    /* Commit the buffered direction */
    direction = nextDirection;

    const head = snake[0];
    let nr = head.r;
    let nc = head.c;

    if (direction === 'right') nc++;
    else if (direction === 'left')  nc--;
    else if (direction === 'down')  nr++;
    else if (direction === 'up')    nr--;

    /* Collision: wall */
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
        endGame();
        return;
    }

    /* Collision: self */
    if (snake.some(s => s.r === nr && s.c === nc)) {
        endGame();
        return;
    }

    const tail    = snake[snake.length - 1];
    const ateFood = food && nr === food.r && nc === food.c;

    if (!ateFood) {
        /* Normal move — remove tail */
        clearBlock(tail.r, tail.c);
        snake.pop();
    } else {
        /* Eating — grow (tail stays) */
        score++;
        scoreEl.textContent = pad3(score);

        if (score > highScore) {
            highScore = score;
            highEl.textContent = pad3(highScore);
        }

        food = null;

        /* Brief board flash */
        boardWrap.classList.remove('flash');
        void boardWrap.offsetWidth; // reflow to retrigger animation
        boardWrap.classList.add('flash');
    }

    /* Downgrade old head to body */
    const oldHeadEl = blocks[`${head.r},${head.c}`];
    if (oldHeadEl) {
        oldHeadEl.classList.remove('fill-head');
        oldHeadEl.classList.add('fill');
    }

    /* Place new head */
    snake.unshift({ r: nr, c: nc });
    const newHeadEl = blocks[`${nr},${nc}`];
    if (newHeadEl) {
        newHeadEl.classList.remove('fill', 'food');
        newHeadEl.classList.add('fill-head');
    }

    if (ateFood) placeFood();
}

/* ─────────────────────────────
   Game lifecycle
───────────────────────────── */

function startGame() {
    buildBoard();
    initSnake();

    running = true;
    paused  = false;
    pauseEl.classList.remove('visible');

    clearInterval(gameInterval);
    clearInterval(timerInterval);

    gameInterval  = setInterval(() => { if (!paused) step(); }, speed);
    timerInterval = setInterval(() => {
        if (!paused) {
            seconds++;
            timerEl.textContent = fmtTime(seconds);
        }
    }, 1000);
}

function endGame() {
    running = false;
    clearInterval(gameInterval);
    clearInterval(timerInterval);

    finalScore.textContent = score;
    finalBest.textContent  = highScore;

    /* Random death message */
    const msg = DEATH_MSGS[Math.floor(Math.random() * DEATH_MSGS.length)];
    endIcon.textContent  = msg[0];
    endTitle.textContent = msg[1];
    endSub.textContent   = msg[2];

    setTimeout(() => endModal.classList.remove('hidden'), 300);
}

function resetBoard() {
    Object.values(blocks).forEach(el =>
        el.classList.remove('fill', 'fill-head', 'food')
    );
}

/* ─────────────────────────────
   Modal button handlers
───────────────────────────── */

startBtn.addEventListener('click', () => {
    startModal.classList.add('hidden');
    startGame();
});

restartBtn.addEventListener('click', () => {
    endModal.classList.add('hidden');
    resetBoard();
    startGame();
});

/* ─────────────────────────────
   Difficulty picker
───────────────────────────── */

document.querySelectorAll('.level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        speed = parseInt(btn.dataset.speed, 10);
    });
});

/* ─────────────────────────────
   Keyboard input
───────────────────────────── */

document.addEventListener('keydown', e => {
    /* Pause toggle */
    if (e.key === 'p' || e.key === 'P') {
        if (!running) return;
        paused = !paused;
        pauseEl.classList.toggle('visible', paused);
        return;
    }

    const dir = KEY_MAP[e.key];
    if (dir && OPP_DIR[direction] !== dir) {
        nextDirection = dir;
        e.preventDefault(); // stop page scroll on arrow keys
    }
});

/* ─────────────────────────────
   Mobile d-pad
───────────────────────────── */

document.querySelectorAll('.dpad-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const dir = btn.dataset.dir;
        if (dir && OPP_DIR[direction] !== dir) nextDirection = dir;
    });
});

/* ─────────────────────────────
   Touch swipe on the board
───────────────────────────── */

let touchStartX = 0;
let touchStartY = 0;

boardWrap.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });

boardWrap.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;

    /* Ignore tiny taps */
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;

    const dir = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down'  : 'up');

    if (OPP_DIR[direction] !== dir) nextDirection = dir;
}, { passive: true });