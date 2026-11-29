const char = document.querySelector('.char');
const sprite = document.querySelector('.spritesheet');
const dragon = document.querySelector('.spritesheetD');
const field = document.querySelector('.game-field');
const scoreText = document.querySelector('#score');
const overlay = document.querySelector('#game-over');
const restart = document.querySelector('#restart');
const keys = new Set();
let running, jumping, score, obstacles, projectiles, lastTime, spawn, position, hazardCount, facing = 1, lastShot = 0, gameOverTimer;

function start() {
    if (obstacles) obstacles.forEach(item => item.el.remove());
    if (projectiles) projectiles.forEach(item => item.el.remove());
    field.querySelectorAll('.explosion').forEach(el => el.remove());
    clearTimeout(gameOverTimer);
    projectiles = []; lastShot = 0; facing = 1;
    obstacles = []; keys.clear(); score = 0; lastTime = 0; spawn = 1.5; position = 0.25; hazardCount = 0;
    jumping = false; char.classList.remove('jump', 'defeated'); overlay.hidden = true; running = true;
    scoreText.textContent = '0'; requestAnimationFrame(tick);
}
function jump() {
    if (!running || jumping) return;
    jumping = true; char.classList.add('jump');
}
function explode(x, y) {
    const el = document.createElement('div');
    el.className = 'explosion';
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.setAttribute('aria-hidden', 'true');
    field.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
}
function shoot() {
    if (!running || performance.now() - lastShot < 350) return;
    lastShot = performance.now();
    const fieldBox = field.getBoundingClientRect();
    const player = char.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'projectile';
    const x = facing === 1 ? player.right - fieldBox.left : player.left - fieldBox.left - 16;
    const y = player.bottom - fieldBox.top - 20;
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    field.appendChild(el);
    projectiles.push({ el, x, y, direction: facing });
}
char.addEventListener('animationend', event => {
    if (event.animationName === 'jump') { char.classList.remove('jump'); jumping = false; }
});
document.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'f', 'F'].includes(event.key)) event.preventDefault();
    keys.add(event.key);
    if (event.key === 'ArrowUp' || event.key === ' ') jump();
    if ((event.key === 'f' || event.key === 'F') && !event.repeat) shoot();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        facing = event.key === 'ArrowRight' ? 1 : -1;
        sprite.setAttribute('direction', event.key); dragon.setAttribute('direction', event.key);
    }
});
document.addEventListener('keyup', event => keys.delete(event.key));
window.addEventListener('blur', () => keys.clear());
restart.addEventListener('click', start);
document.querySelector('#jump-button').addEventListener('click', jump);
document.querySelector('#attack-button').addEventListener('click', shoot);

function tick(time) {
    if (!running) return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    if (keys.has('ArrowLeft')) position -= dt * 0.3;
    if (keys.has('ArrowRight')) position += dt * 0.3;
    position = Math.max(0.02, Math.min(0.85, position));
    char.style.left = `${position * 100}%`;
    score += dt * 10; scoreText.textContent = Math.floor(score); spawn -= dt;
    if (spawn <= 0) {
        const types = ['trap', 'boulder', 'creature', 'meteor'];
        const type = types[hazardCount++ % types.length];
        const el = document.createElement('div');
        el.className = `obstacle obstacle--${type}`;
        el.setAttribute('aria-hidden', 'true');
        const x = type === 'meteor' ? Math.min(field.clientWidth - 48, Math.max(48, position * field.clientWidth + 150)) : field.clientWidth;
        const y = type === 'meteor' ? -55 : 292;
        el.style.left = `${x}px`; el.style.top = `${y}px`;
        field.appendChild(el);
        obstacles.push({ el, x, y, type }); spawn = 2.4 + Math.random() * 0.8;
    }
    projectiles = projectiles.filter(shot => {
        shot.x += shot.direction * 440 * dt;
        shot.el.style.left = `${shot.x}px`;
        const shotBox = shot.el.getBoundingClientRect();
        const target = obstacles.find(item => {
            if (item.destroyed) return false;
            const box = item.el.getBoundingClientRect();
            return shotBox.right > box.left && shotBox.left < box.right && shotBox.bottom > box.top && shotBox.top < box.bottom;
        });
        if (target) {
            target.destroyed = true;
            explode(target.x + 24, target.y + 21);
            target.el.remove(); shot.el.remove(); score += 25;
            return false;
        }
        if (shot.x < -20 || shot.x > field.clientWidth + 20) { shot.el.remove(); return false; }
        return true;
    });
    const player = char.getBoundingClientRect();
    obstacles = obstacles.filter(item => {
        if (item.destroyed) return false;
        if (item.type === 'meteor') item.y += 135 * dt;
        else item.x -= (180 + Math.min(score, 300) * 0.25 + (item.type === 'creature' ? 30 : 0)) * dt;
        item.el.style.left = `${item.x}px`;
        item.el.style.top = `${item.y}px`;
        const box = item.el.getBoundingClientRect();
        if (player.right - 6 > box.left + 8 && player.left + 6 < box.right - 8 && player.bottom - 5 > box.top + 8 && player.top + 5 < box.bottom) {
            running = false;
            explode(item.x + 24, item.y + 21);
            const fieldBox = field.getBoundingClientRect();
            explode(player.left - fieldBox.left + player.width / 2, player.top - fieldBox.top + player.height / 2);
            char.classList.remove('jump');
            char.classList.add('defeated');
            item.el.remove();
            return false;
        }
        if (item.x < -70 || item.y > 340) { item.el.remove(); return false; }
        return true;
    });
    if (running) requestAnimationFrame(tick);
    else {
        document.querySelector('#final-score').textContent = Math.floor(score);
        gameOverTimer = setTimeout(() => { overlay.hidden = false; restart.focus(); }, 650);
    }
}
start();
