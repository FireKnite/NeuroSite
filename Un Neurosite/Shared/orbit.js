/*
  Sponsorii plutesc în jurul creierului, ca atrași de gravitație:
  cei apropiați se rotesc mai repede, iar logo-urile se feresc unele de altele.
  Un sponsor nou se adaugă doar în Sponsors.html, ca încă un <div class="nx-body">.
*/
(function (root) {
    const TURN_SECONDS = 95;    // cât durează o rotație pe orbita exterioară
    const GAP = { wide: 16, narrow: 7 };    // distanța la care logo-urile încep să se ferească, în pixeli

    // Numere „aleatoare”, dar aceleași la fiecare vizită
    const rand = seed => { const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

    // bodies: [{w, h}], center: {w, h, y}. Originea este centrul zonei.
    function createOrbit(width, height, sizes, center) {
        const narrow = width < 700;
        const n = sizes.length;
        const bodies = sizes.map((size, i) => {
            // Pe telefon orbita e mai lată decât ecranul: logo-urile ies pe o parte și revin, deci încap mai multe.
            const a = narrow ? width / 2 + size.w * 0.75 : (width - size.w) / 2, b = (height - size.h) / 2;
            const inner = i % 2 === 0;     // jumătate pe orbite apropiate, jumătate pe orbite largi
            const rho = narrow ? (inner ? 0.62 + 0.04 * rand(i + 1) : 0.96 + 0.04 * rand(i + 1)) : inner ? 0.62 + 0.07 * rand(i + 1) : 0.92 + 0.08 * rand(i + 1);
            const angle = (i + (rand(i + 40) - 0.5) * 0.5) / n * Math.PI * 2;
            return { ...size, a, b, rho, phase: rand(i + 80) * 6.28, x: Math.cos(angle) * a * rho, y: Math.sin(angle) * b * rho, vx: 0, vy: 0 };
        });
        const gap = narrow ? GAP.narrow : GAP.wide;
        let time = 0;

        function separate(p, q, share) {
            const dx = q.x - p.x, dy = q.y - p.y;
            const ox = (p.w + q.w) / 2 + gap - Math.abs(dx), oy = (p.h + q.h) / 2 + gap - Math.abs(dy);
            if (ox <= 0 || oy <= 0) return;
            const k = 0.1;
            if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox * k; p.x -= s * share; q.x += s * (1 - share); }
            else { const s = (dy < 0 ? -1 : 1) * oy * k; p.y -= s * share; q.y += s * (1 - share); }
        }

        function step(dt) {
            time += dt;
            for (const p of bodies) {
                const qx = p.x / p.a, qy = p.y / p.b, r = Math.hypot(qx, qy) || 0.01;
                const speed = 2 * Math.PI / TURN_SECONDS * (narrow ? 1 : Math.pow(r, -1.5));
                const wanted = p.rho + (narrow ? 0.01 : 0.035) * Math.sin(time * 0.35 + p.phase);
                const pull = 0.5 * (wanted - r) / r;
                const ease = Math.min(1, dt * 1.5);
                p.vx += ((-qy * speed + qx * pull) * p.a - p.vx) * ease;
                p.vy += ((qx * speed + qy * pull) * p.b - p.vy) * ease;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }
            const hub = { x: 0, y: center.y, w: center.w, h: center.h };
            for (let pass = 0; pass < 4; pass++) {
                for (let i = 0; i < n; i++) {
                    for (let j = i + 1; j < n; j++) separate(bodies[i], bodies[j], 0.5);
                    separate(hub, bodies[i], 0);
                    const p = bodies[i];
                    p.x = Math.max(-p.a, Math.min(p.a, p.x));
                    p.y = Math.max(-p.b, Math.min(p.b, p.y));
                }
            }
        }
        for (let i = 0; i < 600; i++) step(1 / 30);     // se așază înainte de primul cadru
        return { bodies, step };
    }

    if (typeof module !== 'undefined') { module.exports = { createOrbit }; return; }

    document.addEventListener('DOMContentLoaded', () => {
        const area = document.querySelector('.nx-ring');
        if (!area) return;
        const items = [...area.querySelectorAll('.nx-body')];
        const hub = area.querySelector('.nx-center');
        const button = document.querySelector('.nx-pause');
        const calm = root.matchMedia('(prefers-reduced-motion: reduce)');
        let orbit, width = 0, last = 0, pace = 1, paused = false, visible = true, hovered = false;

        area.classList.add('nx-orbit');
        const draw = () => orbit.bodies.forEach((p, i) => {
            items[i].style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) translate(-50%, -50%)`;
        });
        const build = () => {
            if (area.clientWidth === width) return;
            width = area.clientWidth;
            orbit = createOrbit(width, area.clientHeight, items.map(e => ({ w: e.offsetWidth, h: e.offsetHeight })), { w: hub.offsetWidth, h: hub.offsetHeight, y: 0 });
            draw();
        };
        build();
        root.addEventListener('resize', build);

        area.addEventListener('pointerover', e => { hovered = e.pointerType === 'mouse' && !!e.target.closest('.nx-logo'); });
        area.addEventListener('pointerleave', () => { hovered = false; });
        new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; }).observe(area);
        button.hidden = false;
        button.addEventListener('click', () => {
            paused = !paused;
            button.textContent = paused ? button.dataset.play : button.dataset.pause;
        });

        const frame = now => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            // Încetinește lin când ții mouse-ul pe un logo; mai lent dacă animațiile sunt oprite în sistem.
            const goal = paused ? 0 : (hovered ? 0.15 : 1) * (calm.matches ? 0.6 : 1);
            pace += (goal - pace) * Math.min(1, dt * 3);
            if (visible && pace > 0.002 && !document.documentElement.classList.contains('nx-idle')) {
                // Pași mici și egali, ca logo-urile să nu se suprapună pe telefoanele mai lente
                const total = dt * pace, parts = Math.max(1, Math.ceil(total * 60));
                for (let i = 0; i < parts; i++) orbit.step(total / parts);
                draw();
            }
            root.requestAnimationFrame(frame);
        };
        root.requestAnimationFrame(frame);
    });
})(typeof window !== 'undefined' ? window : globalThis);
