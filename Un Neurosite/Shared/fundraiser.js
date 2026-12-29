/*
  STRÂNGEREA DE FONDURI de pe Home - aici se schimbă sumele, pentru RO și EN deodată.
  O contribuție nouă = încă o linie în „contributions”. Totalul și procentul se calculează singure.
*/
const NEUROBOTIX_FUND = {
    goal: 28400,                                    // suma de care avem nevoie, în lei
    contributions: [
        { name: 'KodingTech', amount: 6300 },
        // { name: 'Alt sponsor', amount: 1000 },
    ]
};

document.addEventListener('DOMContentLoaded', () => {
    const box = document.querySelector('[data-fund]');
    if (!box) return;
    const en = document.documentElement.lang === 'en';
    const { goal, contributions } = NEUROBOTIX_FUND;
    const raised = contributions.reduce((sum, item) => sum + item.amount, 0);
    const left = Math.max(0, goal - raised);
    const whole = Math.max(goal, raised);
    const money = value => `${value.toLocaleString(en ? 'en-GB' : 'ro-RO', { useGrouping: 'always' })} ${en ? 'RON' : 'lei'}`;
    const percent = value => `${Math.round(value / goal * 100)}%`;
    const COLORS = ['#d98a00', '#9a6cf0', '#17a589'];   // ordine fixă, verificată și pentru daltonism

    /* de la a patra contribuție, cele mai mici se adună într-o singură bucată */
    const sorted = [...contributions].sort((a, b) => b.amount - a.amount);
    const parts = sorted.length <= 3 ? sorted : [...sorted.slice(0, 2), { name: en ? `${sorted.length - 2} other supporters` : `alți ${sorted.length - 2} susținători`, amount: sorted.slice(2).reduce((sum, item) => sum + item.amount, 0) }];

    const NS = 'http://www.w3.org/2000/svg';
    const R = 88;
    const ROUND = 2 * Math.PI * R;
    const THICK = 12;       // grosimea inelului; capetele rotunjite ocupă jumătate din ea de fiecare parte
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 220 220');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', en ? `${money(raised)} raised of ${money(goal)}` : `${money(raised)} strânși din ${money(goal)}`);
    const big = box.querySelector('.fund-big');
    const small = box.querySelector('.fund-small');
    const rest = () => { big.textContent = percent(raised); small.textContent = en ? `of ${money(goal)}` : `din ${money(goal)}`; };
    box.querySelector('[data-fund-raised]').textContent = money(raised);

    /* gradațiile din jurul inelului: una la 2%, mai lungi la fiecare sfert */
    const scale = document.createElementNS(NS, 'g');
    scale.setAttribute('class', 'fund-scale');
    scale.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 100; i++) {
        if (i % 2 && i % 25) continue;
        const tick = document.createElementNS(NS, 'line');
        const quarter = i % 25 === 0;
        Object.entries({ x1: 110, x2: 110, y1: quarter ? 2 : 5, y2: 10, transform: `rotate(${i * 3.6} 110 110)` }).forEach(([key, value]) => tick.setAttribute(key, value));
        if (quarter) tick.setAttribute('class', 'quarter');
        scale.append(tick);
    }
    svg.append(scale);

    let chosen = null;
    const arcs = [];
    const choose = arc => {
        chosen = arc;
        arcs.forEach(item => item.node.classList.toggle('on', item === arc));
        box.classList.toggle('picking', Boolean(arc));
        if (!arc) { rest(); return; }
        big.textContent = money(arc.amount);
        small.textContent = arc.text;
    };
    const addArc = (amount, from, className, text, label) => {
        const length = amount / whole * ROUND;
        const full = className === 'fund-left';     // fundalul este un cerc întreg, sub contribuții
        const visible = Math.max(0.1, length - THICK - 2);
        const start = -90 + (full ? 0 : from / whole * 360 + (THICK / 2 + 1) / ROUND * 360);
        const group = document.createElementNS(NS, 'g');
        group.setAttribute('class', `fund-arc ${className}`);
        group.setAttribute('tabindex', '0');
        group.setAttribute('role', 'img');
        group.setAttribute('aria-label', label);
        const ring = kind => {
            const node = document.createElementNS(NS, 'circle');
            node.setAttribute('class', kind);
            node.setAttribute('cx', 110);
            node.setAttribute('cy', 110);
            node.setAttribute('r', R);
            node.setAttribute('transform', `rotate(${start} 110 110)`);
            if (!full) node.setAttribute('stroke-dasharray', `${visible} ${ROUND}`);
            group.append(node);
            return node;
        };
        const line = ring('fund-line');
        ring('fund-hit');       // zona care simte mouse-ul e mai lată decât inelul
        svg.append(group);
        const arc = { node: group, line, amount, text };
        arcs.push(arc);
        group.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') choose(arc); });
        group.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') choose(null); });
        group.addEventListener('click', event => { event.stopPropagation(); if (event.pointerType !== 'mouse') choose(chosen === arc ? null : arc); });
        group.addEventListener('focus', () => { if (group.matches(':focus-visible')) choose(arc); });
        group.addEventListener('blur', () => choose(null));
        return arc;
    };

    let from = 0;
    if (left) addArc(left, raised, 'fund-left', en ? 'still to go' : 'mai avem de strâns', en ? `Still to go: ${money(left)}` : `Mai avem de strâns: ${money(left)}`);
    parts.forEach((part, i) => {
        const arc = addArc(part.amount, from, 'fund-part', en ? `from ${part.name}` : `de la ${part.name}`, en ? `${money(part.amount)} from ${part.name}` : `${money(part.amount)} de la ${part.name}`);
        arc.line.style.stroke = COLORS[i];
        from += part.amount;
    });
    document.addEventListener('click', () => choose(null));
    rest();
    box.querySelector('.fund-ring').prepend(svg);

    /* inelul se umple când ajungi la el */
    const lines = arcs.filter(arc => arc.node.classList.contains('fund-part')).map(arc => arc.line);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lines.forEach(line => { line.dataset.full = line.getAttribute('stroke-dasharray'); line.setAttribute('stroke-dasharray', `0 ${ROUND}`); });
        new IntersectionObserver((entries, watcher) => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            watcher.disconnect();
            lines.forEach(line => line.animate([{ strokeDasharray: `0 ${ROUND}` }, { strokeDasharray: line.dataset.full }], { duration: 900, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }));
            lines.forEach(line => line.setAttribute('stroke-dasharray', line.dataset.full));
        }, { threshold: 0.4 }).observe(svg);
    }
});
