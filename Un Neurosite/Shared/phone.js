/* Comportamentul de telefon: meniu, The Team și cronologia orizontală. */
(() => {
    const phone = window.matchMedia('(max-width: 768px)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const en = document.documentElement.lang === 'en';
    const say = (ro, eng) => (en ? eng : ro);
    const make = (tag, className, text) => {
        const node = document.createElement(tag);
        node.className = className;
        if (text) node.textContent = text;
        return node;
    };
    const fileOf = url => new URL(url, location.href).pathname.split('/').pop();

    function setupMenu() {
        const button = document.querySelector('.hamburger');
        const menu = document.querySelector('.navbar ul');
        if (!button || !menu) return;
        const sync = () => document.documentElement.classList.toggle('menu-is-open', phone.matches && menu.classList.contains('active'));
        new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
        phone.addEventListener('change', sync);
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menu.classList.contains('active')) { button.click(); button.focus(); }
        });
        menu.querySelectorAll('a').forEach(link => {
            if (fileOf(link.href) === fileOf(location.href)) link.setAttribute('aria-current', 'page');
        });
    }

    function setupTeam() {
        const nav = document.querySelector('.team-nav');
        if (!nav) return;
        nav.addEventListener('click', event => {
            if (!phone.matches || !event.target.closest('.team-nav-link')) return;
            const top = nav.parentElement.getBoundingClientRect().top + window.scrollY - 70;
            if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' });
        });
    }

    function setupStory() {
        const more = document.querySelector('.story-more');
        if (!more) return;
        const text = more.closest('p');
        const button = make('button', 'story-toggle');
        button.type = 'button';
        more.id = 'story-more';
        button.setAttribute('aria-controls', more.id);
        const set = open => {
            text.classList.toggle('story-collapsed', !open);
            button.setAttribute('aria-expanded', String(open));
            button.textContent = open ? say('Citește mai puțin', 'Read less') : say('Citește mai mult', 'Read more');
        };
        button.addEventListener('click', () => set(text.classList.contains('story-collapsed')));
        text.after(button);
        set(false);
    }

    /* Secțiunea rămâne prinsă pe ecran, iar derularea în jos mută sezoanele spre stânga. */
    function setupTimeline() {
        const box = document.querySelector('.timeline-container');
        const pin = box && box.querySelector('.timeline');
        const track = pin && pin.querySelector('.timeline-track');
        if (!track) return;
        pin.prepend(make('h2', 'timeline-title', say('Sezoanele noastre', 'Our seasons')), make('p', 'timeline-hint', say('Derulează sau glisează', 'Scroll or swipe')));
        let extra = 0;
        let pinned = false;

        const start = () => box.getBoundingClientRect().top + window.scrollY;
        const move = () => {
            if (!pinned) return;
            const shift = Math.max(0, Math.min(extra, -box.getBoundingClientRect().top));
            track.style.transform = `translate3d(${-shift}px, 0, 0)`;
        };
        const measure = () => {
            box.classList.toggle('is-pinned', phone.matches);
            /* dacă un sezon nu încape pe înălțime (telefon culcat), rămâne glisarea simplă cu degetul */
            const needed = [...pin.children].reduce((sum, child) => sum + child.offsetHeight, 0) + 64;
            pinned = phone.matches && needed <= pin.clientHeight;
            box.classList.toggle('is-pinned', pinned);
            pin.querySelector('.timeline-hint').textContent = pinned ? say('Derulează sau glisează', 'Scroll or swipe') : say('Glisează', 'Swipe');
            if (!pinned) { box.style.height = ''; track.style.transform = ''; return; }
            pin.scrollLeft = 0;
            extra = Math.max(0, track.offsetWidth - pin.clientWidth);
            /* svh nu se schimbă când apare bara de adresă, deci pagina nu sare */
            box.style.height = `calc(100vh + ${extra}px)`;
            box.style.height = `calc(100svh + ${extra}px)`;
            move();
        };
        window.addEventListener('scroll', move, { passive: true });
        window.addEventListener('resize', measure);
        window.addEventListener('load', measure);
        phone.addEventListener('change', measure);
        measure();

        /* glisare cu degetul pe orizontală: mută aceeași derulare și se oprește pe un sezon */
        let drag = null;
        pin.addEventListener('pointerdown', event => {
            if (pinned && event.isPrimary) drag = { x: event.clientX, first: event.clientX, from: window.scrollY };
        });
        pin.addEventListener('pointermove', event => {
            if (!drag || !event.isPrimary) return;
            const now = window.scrollY - start();
            const dx = drag.x - event.clientX;
            drag.x = event.clientX;
            if (now + dx >= 0 && now + dx <= extra) window.scrollBy({ top: dx, behavior: 'instant' });
        });
        const drop = event => {
            if (!drag || !event.isPrimary) return;
            const moved = drag.first - event.clientX;
            const { from } = drag;
            drag = null;
            if (event.type === 'pointercancel' || Math.abs(moved) < 12) return;
            /* opririle: fiecare sezon vizibil și fiecare grup de animații CAD */
            const origin = track.getBoundingClientRect().left;
            const centre = node => { const rect = node.getBoundingClientRect(); return rect.left - origin + rect.width / 2; };
            const nodes = [...track.querySelectorAll('.timeline-content, .cad-set')].filter(node => node.offsetWidth);
            const stops = nodes.map(node => centre(node) - centre(nodes[0]));
            const nearest = value => stops.reduce((best, stop, index) => (Math.abs(stop - value) < Math.abs(stops[best] - value) ? index : best), 0);
            const began = nearest(from - start());
            const here = nearest(window.scrollY - start());
            const aim = here === began ? began + (moved > 40 ? 1 : moved < -40 ? -1 : 0) : here;
            window.scrollTo({ top: start() + stops[Math.max(0, Math.min(stops.length - 1, aim))], behavior: calm.matches ? 'instant' : 'smooth' });
        };
        pin.addEventListener('pointerup', drop);
        pin.addEventListener('pointercancel', drop);
    }

    document.addEventListener('DOMContentLoaded', () => {
        [setupMenu, setupTeam, setupStory, setupTimeline].forEach(run => run());
    });
})();
