// A short canvas celebration: our own particles (stars and dots) falling and spinning. No library.
// The pure part (makeParticles, stepParticle) takes a random function so it can be tested in node.
import { trText } from "./strings.js";

export const COLORS = ["#ffc93c", "#ff6b57", "#4a52d6", "#3cb878", "#ff8fd0"];
export const DURATION = 2000; // ms

export function makeParticles(n, w, hgt, rand = Math.random) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      x: rand() * w, y: -rand() * hgt * 0.4, vx: (rand() - 0.5) * 120, vy: 80 + rand() * 160,
      r: 5 + rand() * 9, spin: (rand() - 0.5) * 8, a: rand() * 6.28, star: rand() < 0.4, c: COLORS[Math.floor(rand() * COLORS.length)],
    });
  }
  return out;
}

export function stepParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vy += 60 * dt; // a little gravity
  p.a += p.spin * dt;
  return p;
}

function star(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

export function collectStar(app, label = "") {
  const n = app.slot.starCount = (app.slot.starCount || 0) + 1;
  app.saveSlot();
  const count = "★ " + trText("home.starCollection", { n });
  return celebrate(label ? label + " · " + count : count, app.root);
}

// Draws the animation over the page. Resolves when it ends or the child taps it. label is the headline text.
// art: an SVG string from world-art.js, shown under the headline for a new world; it stays up longer.
export function celebrate(label, host = document.body, art = "") {
  const ms = art ? DURATION * 2 : DURATION;
  return new Promise((resolve) => {
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = document.createElement("div");
    box.className = "celebrate";
    box.setAttribute("role", "status");
    const cv = document.createElement("canvas");
    cv.className = "celebrate-cv";
    const msg = document.createElement("p");
    msg.className = "celebrate-msg";
    msg.textContent = label;
    box.append(cv, msg);
    if (art) {
      box.classList.add("opening");
      const pic = document.createElement("div");
      pic.className = "world-banner";
      pic.innerHTML = art;
      box.append(pic);
    }
    host.append(box);
    const w = (cv.width = box.clientWidth || window.innerWidth);
    const hg = (cv.height = box.clientHeight || window.innerHeight);
    const ctx = cv.getContext("2d");
    const ps = makeParticles(reduce ? 24 : 90, w, hg);
    let t0 = 0;
    let last = 0;
    let raf = 0;
    let done = false;
    const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); box.remove(); resolve(); };
    box.addEventListener("click", end);
    const frame = (t) => {
      if (done) return;
      if (!t0) { t0 = t; last = t; }
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ctx.clearRect(0, 0, w, hg);
      for (const p of ps) {
        if (!reduce) stepParticle(p, dt);
        ctx.save();
        ctx.translate(p.x, reduce ? (p.y + 40 + (p.x % 300)) : p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        if (p.star) star(ctx, p.r * 1.6);
        else { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.283); ctx.fill(); }
        ctx.restore();
      }
      if (t - t0 > ms) { end(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    setTimeout(end, ms + 1500); // a hidden tab pauses animation frames; never hang
  });
}
