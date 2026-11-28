import { createGame, start, step, tracks, LENGTH } from './engine.js';
function required(selector) {
    const element = document.querySelector(selector);
    if (!element)
        throw new Error('Missing race element: ' + selector);
    return element;
}
function canvasContext() {
    const context = required('#game').getContext('2d');
    if (!context)
        throw new Error('2D canvas unavailable');
    return context;
}
const c = canvasContext(), overlay = required('#overlay'), keys = {};
let g = createGame(), last = 0, audio = null, sound = false;
const rect = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
function bike(x, y, color, pitch = 0, scale = 1) { c.save(); c.translate(x, y); c.scale(scale, scale); c.rotate(pitch); c.lineWidth = 5; c.strokeStyle = '#202d2a'; for (const dx of [-22, 22]) {
    c.beginPath();
    c.arc(dx, 0, 12, 0, 7);
    c.stroke();
    c.fillStyle = '#ddd0ad';
    c.beginPath();
    c.arc(dx, 0, 4, 0, 7);
    c.fill();
} c.strokeStyle = color; c.lineWidth = 6; c.beginPath(); c.moveTo(-22, 0); c.lineTo(-8, -15); c.lineTo(15, -13); c.lineTo(22, 0); c.moveTo(-8, -15); c.lineTo(2, -2); c.lineTo(15, -13); c.stroke(); c.strokeStyle = '#f4e8cb'; c.lineWidth = 7; c.beginPath(); c.moveTo(-4, -16); c.lineTo(1, -30); c.lineTo(13, -24); c.lineTo(17, -14); c.stroke(); c.fillStyle = color; c.beginPath(); c.arc(3, -35, 8, 0, 7); c.fill(); c.fillStyle = '#263c38'; c.fillRect(4, -38, 9, 4); c.restore(); }
function draw() {
    rect(0, 0, 960, 440, '#bdd1ae');
    rect(0, 0, 960, 100, '#bad3c2');
    rect(0, 70, 960, 48, '#789b80');
    for (let i = 0; i < 22; i++) {
        let x = (i * 83 - (g.x * .12) % 83);
        rect(x, 70 - (i % 3) * 8, 50, 28, '#698c70');
    }
    rect(0, 100, 960, 22, '#e9d0a3');
    for (let i = 0; i < 25; i++) {
        let x = i * 50 - (g.x * .45) % 50;
        rect(x, 106, 32, 3, '#b79770');
        rect(x + 5, 106, 3, 15, '#b79770');
    }
    rect(0, 122, 960, 265, '#c9874e');
    for (let lane = 0; lane < 4; lane++) {
        let y = 145 + lane * 59;
        rect(0, y + 29, 960, 2, '#dba56c');
        for (let i = 0; i < 18; i++) {
            let x = i * 90 - (g.x * .8) % 90;
            rect(x, y + 15, 19, 2, '#b57443');
        }
    }
    for (let lap = 0; lap < 2; lap++)
        for (const o of tracks[g.track]) {
            let x = 220 + o.x + lap * LENGTH - g.x, y = 145 + o.lane * 59;
            if (x < -150 || x > 1050)
                continue;
            if (o.type === 'ramp') {
                c.fillStyle = '#a85f38';
                c.beginPath();
                c.moveTo(x - 35, y + 20);
                c.lineTo(x + 22, y - 18 * o.size + 20);
                c.lineTo(x + 38, y + 20);
                c.fill();
                c.strokeStyle = '#e5ae75';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(x - 35, y + 20);
                c.lineTo(x + 22, y - 18 * o.size + 20);
                c.stroke();
            }
            else if (o.type === 'cool') {
                rect(x, y + 8, 100, 16, '#83c7c2');
                for (let n = 0; n < 5; n++) {
                    c.fillStyle = '#e8e6be';
                    c.beginPath();
                    c.moveTo(x + n * 20, y + 10);
                    c.lineTo(x + n * 20 + 8, y + 16);
                    c.lineTo(x + n * 20, y + 22);
                    c.fill();
                }
            }
            else {
                rect(x, y + 10, 110, 13, '#8c5739');
                for (let n = 0; n < 6; n++)
                    rect(x + n * 18, y + 13, 7, 3, '#bf8151');
            }
        }
    if (g.rivals)
        for (const o of g.opponents) {
            let x = 220 + o.x - g.x;
            if (x > -70 && x < 1030)
                bike(x, 165 + o.lane * 59, '#eed875', 0, .85);
        }
    bike(220, 165 + g.lane * 59 - g.height, '#e94f36', g.pitch);
    rect(0, 387, 960, 53, '#233d36');
    c.fillStyle = '#f4e9cc';
    c.font = 'bold 15px monospace';
    c.fillText('LAP ' + g.lap + '/2', 20, 410);
    c.fillText('TIME ' + g.time.toFixed(1), 145, 410);
    c.fillText('TRACK 0' + (g.track + 1), 310, 410);
    c.fillText('TEMP', 500, 410);
    rect(555, 398, 180, 12, '#587269');
    rect(555, 398, 180 * g.heat / 100, 12, g.heat > 75 ? '#ef6243' : '#efb64f');
    c.fillText(Math.round(g.speed) + ' KM/H', 775, 410);
    if (g.messageTime > 0 || g.phase === 'finished') {
        c.textAlign = 'center';
        c.font = 'bold 24px sans-serif';
        c.fillStyle = '#fff4d8';
        c.fillText(g.message, 480, 155);
        c.textAlign = 'left';
    }
}
function frame(t) { let dt = last ? Math.min((t - last) / 1000, .05) : 0; last = t; step(g, keys, dt); draw(); if (g.phase === 'finished' && overlay.hidden) {
    required('#panel-title').textContent = g.message;
    required('#panel-copy').innerHTML = `Your time: <b>${g.time.toFixed(2)} seconds</b><br>Target: ${(75 + g.track * 3).toFixed(0)} seconds. Take another run?`;
    required('#start').firstChild.textContent = 'RACE AGAIN ';
    overlay.hidden = false;
} requestAnimationFrame(frame); }
requestAnimationFrame(frame);
required('#start').addEventListener('click', () => { g = createGame(+required('#track').value, required('#mode').value === 'rivals'); start(g); overlay.hidden = true; Object.keys(keys).forEach(k => keys[k] = false); if (sound)
    beep(); });
function isControl(key) {
    return key === 'up' || key === 'down' || key === 'left' || key === 'right' || key === 'gas' || key === 'turbo';
}
const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', z: 'gas', x: 'turbo', Z: 'gas', X: 'turbo' };
window.addEventListener('keydown', e => { const k = map[e.key]; if (k && overlay.hidden) {
    e.preventDefault();
    keys[k] = true;
} });
window.addEventListener('keyup', e => { const k = map[e.key]; if (k)
    keys[k] = false; });
window.addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
document.querySelectorAll('[data-key]').forEach(b => { const k = b.dataset.key; if (!isControl(k))
    return; const set = (e, v) => { e.preventDefault(); keys[k] = v; if (v)
    b.setPointerCapture(e.pointerId); }; b.addEventListener('pointerdown', e => set(e, true)); b.addEventListener('pointerup', e => set(e, false)); b.addEventListener('pointercancel', e => set(e, false)); b.addEventListener('lostpointercapture', () => keys[k] = false); });
function beep() { try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), gain = audio.createGain();
    o.type = 'square';
    o.frequency.value = 180;
    gain.gain.setValueAtTime(.025, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .15);
    o.connect(gain).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + .15);
}
catch { } }
required('#sound').addEventListener('click', e => { const button = e.currentTarget; if (!(button instanceof HTMLElement))
    return; sound = !sound; button.textContent = sound ? 'SOUND ON' : 'SOUND OFF'; button.setAttribute('aria-pressed', String(sound)); if (sound)
    beep(); });
