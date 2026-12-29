/* Comportamentul de telefon: meniu, trecerea la pagina următoare, The Team și cronologia orizontală. */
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

    /* Când ești la capătul paginii și mai tragi, se deschide următoarea pagină din meniu. */
    function setupNextPage() {
        const links = [...document.querySelectorAll('.navbar ul li:not(.language-switcher) a')];
        const next = links[links.findIndex(link => fileOf(link.href) === fileOf(location.href)) + 1];
        const isInMenu = links.some(link => fileOf(link.href) === fileOf(location.href));
        if (!isInMenu || !next) return;

        const PULL = 130;
        const strip = make('a', 'next-page');
        strip.href = next.href;
        strip.append(make('small', '', say('Trage în continuare pentru', 'Keep pulling for')), make('strong', '', next.textContent.trim()), make('i', ''));
        document.body.append(strip);

        const go = () => {
            try { sessionStorage.setItem('nx-enter', '1'); } catch { /* fără animație */ }
            document.body.classList.add('page-leave');
            setTimeout(() => { location.href = next.href; }, calm.matches ? 0 : 230);
        };
        strip.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || !phone.matches) return;
            event.preventDefault();
            go();
        });

        let from = null;
        let pull = 0;
        const show = value => {
            pull = value;
            strip.style.setProperty('--pull', Math.min(1, value / PULL));
            strip.classList.toggle('ready', value >= PULL);
        };
        const atEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
        const reset = () => { from = null; show(0); };
        /* Contează doar o tragere începută când pagina era deja la capăt; o derulare obișnuită se oprește la subsol. */
        const drag = event => {
            if (from === null) return;
            if (event.touches.length !== 1) { reset(); return; }
            const y = event.touches[0].clientY;
            if (y > from + 6 && pull === 0) { from = null; return; }
            if (y < from && event.cancelable) event.preventDefault();
            show(Math.max(0, from - y));
        };
        let listening = false;
        const watch = () => {
            const wanted = phone.matches && atEnd();
            if (wanted === listening) return;
            listening = wanted;
            if (wanted) window.addEventListener('touchmove', drag, { passive: false });
            else window.removeEventListener('touchmove', drag);
        };
        window.addEventListener('scroll', watch, { passive: true });
        window.addEventListener('resize', watch);
        window.addEventListener('load', watch);
        window.addEventListener('touchstart', event => {
            reset();
            watch();
            const menuOpen = document.documentElement.classList.contains('menu-is-open');
            if (listening && !menuOpen && event.touches.length === 1) from = event.touches[0].clientY;
        }, { passive: true });
        window.addEventListener('touchend', () => { if (pull >= PULL) go(); else reset(); }, { passive: true });
        window.addEventListener('touchcancel', reset, { passive: true });
        window.addEventListener('pageshow', reset);
        watch();
    }

    function setupEnter() {
        let entering = false;
        try { entering = sessionStorage.getItem('nx-enter') === '1'; sessionStorage.removeItem('nx-enter'); } catch { /* fără animație */ }
        if (entering && phone.matches) {
            document.body.classList.add('page-enter');
            setTimeout(() => document.body.classList.remove('page-enter'), 600);
        }
        window.addEventListener('pageshow', () => document.body.classList.remove('page-leave'));
    }

    function setupTeam() {
        const nav = document.querySelector('.team-nav');
        const cards = [...document.querySelectorAll('.team-card')];
        if (!nav || !cards.length) return;
        document.querySelector('.title-images').append(make('p', 'team-hint', say('Apasă pe o persoană ca să-i vezi citatul.', 'Tap a person to see their quote.')));
        const toggle = (card, open) => {
            card.classList.toggle('open', open);
            if (phone.matches) card.setAttribute('aria-expanded', String(open));
        };
        const press = card => {
            const open = !card.classList.contains('open');
            cards.forEach(other => { if (other.classList.contains('open')) toggle(other, false); });
            toggle(card, open);
        };
        const apply = () => cards.forEach(card => {
            if (phone.matches) {
                card.setAttribute('role', 'button');
                card.setAttribute('tabindex', '0');
                card.setAttribute('aria-expanded', 'false');
            } else {
                card.classList.remove('open');
                ['role', 'tabindex', 'aria-expanded'].forEach(name => card.removeAttribute(name));
            }
        });
        cards.forEach(card => {
            card.addEventListener('click', () => { if (phone.matches) press(card); });
            card.addEventListener('keydown', event => {
                if (phone.matches && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); press(card); }
            });
        });
        nav.addEventListener('click', event => {
            if (!phone.matches || !event.target.closest('.team-nav-link')) return;
            cards.forEach(card => toggle(card, false));
            const top = nav.parentElement.getBoundingClientRect().top + window.scrollY - 70;
            if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' });
        });
        phone.addEventListener('change', apply);
        apply();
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
            const steps = track.children.length - 1;
            const step = extra / steps;
            const began = (from - start()) / step;
            const here = (window.scrollY - start()) / step;
            const aim = Math.abs(moved) < step * 0.6 ? Math.round(began) + (moved > 40 ? 1 : moved < -40 ? -1 : 0) : Math.round(here);
            window.scrollTo({ top: start() + Math.max(0, Math.min(steps, aim)) * step, behavior: calm.matches ? 'instant' : 'smooth' });
        };
        pin.addEventListener('pointerup', drop);
        pin.addEventListener('pointercancel', drop);
    }

    document.addEventListener('DOMContentLoaded', () => {
        [setupEnter, setupMenu, setupNextPage, setupTeam, setupStory, setupTimeline].forEach(run => run());
    });
})();
