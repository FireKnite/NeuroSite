/* Mersul între pagini fără așteptare.
   - După ce prima pagină s-a încărcat, celelalte pagini din meniu se pregătesc pe rând, ascunse, fiecare în rama ei.
   - Când treci la una (din meniu sau derulând dincolo de capăt), rama ei apare imediat și rămâne pagina curentă:
     nu se mai încarcă nimic a doua oară. Adresa și butonul Înapoi se actualizează.
   - Dacă o pagină nu e gata încă, se deschide normal.
   „Gazda” este pagina deschisă direct în browser; ea ține ramele. Aspectul este în paging.css. */
(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    const TOUCH = 90;       // cât tragi cu degetul, în pixeli
    const WHEEL = 300;      // cât derulezi cu rotița sau touchpadul (cam 3 trepte)
    const SLIDE = { duration: 380, easing: 'cubic-bezier(0.3, 0, 0.15, 1)' };

    let host = null;        // funcțiile gazdei, văzute din ramă
    const framed = window.self !== window.top;
    if (framed) {
        try { host = window.parent.nxHost || null; } catch { /* alt site ne-a pus într-o ramă */ }
        root.classList.add('framed', 'nx-idle', 'arrived');
    }

    /* Deschidere normală după o tragere: „down” sau „up” */
    let arrived = '';
    try {
        if (!framed) { arrived = sessionStorage.getItem('nx-move') || ''; sessionStorage.removeItem('nx-move'); }
    } catch { /* trecere simplă */ }
    if (arrived) root.classList.add('arrived');
    window.addEventListener('pagereveal', event => {
        if (!event.viewTransition) return;
        ['ready', 'finished'].forEach(name => event.viewTransition[name].catch(() => {}));   // sărită de browser: pagina apare simplu
        const types = event.viewTransition.types;
        if (types && arrived) types.add(arrived === 'up' ? 'nx-prev' : 'nx-next');
    });

    const clean = url => { const u = new URL(url, location.href); return u.origin + u.pathname; };
    const scrollEnd = view => view.scrollTo({ top: view.document.documentElement.scrollHeight, behavior: 'instant' });
    const atEnd = () => window.scrollY >= root.scrollHeight - window.innerHeight - 3;
    const atTop = () => window.scrollY <= 1;

    /* Poziția fiecărei pagini se ține minte aici: cea automată a browserului se încurcă atunci când schimbăm adresa fără reîncărcare. */
    let places = {};
    if (!framed) {
        history.scrollRestoration = 'manual';
        try { places = JSON.parse(sessionStorage.getItem('nx-places')) || {}; } catch { /* prima vizită */ }
    }
    /* La refresh sau Înapoi rămâi unde erai; când vii din pagina de dedesubt, ajungi la capătul de jos.
       Poziția se păstrează cât se așază pozele, până când atingi pagina. */
    function takePlace() {
        const [entry] = performance.getEntriesByType('navigation');
        const kept = entry && entry.type !== 'navigate' ? places[clean(location.href)] || 0 : 0;
        if (arrived !== 'up' && !kept) return;
        const put = () => { if (arrived === 'up') scrollEnd(window); else window.scrollTo({ top: kept, behavior: 'instant' }); };
        put();
        const watcher = new ResizeObserver(put);
        watcher.observe(document.body);
        const stop = () => watcher.disconnect();
        ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach(name => window.addEventListener(name, stop, { once: true, passive: true }));
        window.addEventListener('load', () => setTimeout(stop, 400));
    }

    function buildMark(tag, className, label, name) {
        const node = document.createElement(tag);
        node.className = className;
        const small = document.createElement('small');
        small.textContent = label;
        const strong = document.createElement('strong');
        strong.textContent = name;
        node.append(small, strong, document.createElement('i'));
        document.body.append(node);
        return node;
    }

    /* ---------- gazda: pregătește ramele și le schimbă între ele ---------- */
    function makeHost(urls, here) {
        const own = clean(location.href);
        const frames = new Map();       // adresă -> { box, frame, since }
        let current = own;
        let busy = false;
        const saving = navigator.connection && navigator.connection.saveData;

        const isReady = url => {
            if (url === own) return true;
            const page = frames.get(url);
            try {
                const { readyState } = page.frame.contentDocument;
                return clean(page.frame.contentWindow.location.href) === url && (readyState === 'complete' || (readyState === 'interactive' && Date.now() - page.since > 1500));
            } catch { return false; }
        };
        const load = url => new Promise(done => {
            if (url === own || frames.has(url)) { done(); return; }
            const box = document.createElement('div');
            box.className = 'page-preview';
            const frame = document.createElement('iframe');
            frame.src = url;
            frame.addEventListener('load', done, { once: true });
            setTimeout(done, 8000);     // una blocată nu le ține pe celelalte
            box.append(frame);
            document.body.append(box);
            frames.set(url, { box, frame, since: Date.now() });
        });
        /* cât timp atingi sau derulezi, pregătirea așteaptă (cel mult 4 secunde) */
        let touched = 0;
        const busyNow = () => { touched = Date.now(); };
        const listen = view => ['touchmove', 'wheel', 'scroll'].forEach(name => view.addEventListener(name, busyNow, { passive: true }));
        listen(window);
        const quiet = async () => { for (let i = 0; i < 20 && Date.now() - touched < 350; i++) await new Promise(done => setTimeout(done, 200)); };
        const idle = () => new Promise(done => { if (window.requestIdleCallback) requestIdleCallback(done, { timeout: 1500 }); else setTimeout(done, 300); });
        /* întâi vecinele, apoi restul, câte una, doar când telefonul e liber */
        const loadAll = async () => {
            if (saving) return;
            const order = [urls[here + 1], urls[here - 1], ...urls].filter(Boolean);
            const light = navigator.deviceMemory <= 2;
            for (const url of light && here >= 0 ? order.slice(0, 2) : order) { await quiet(); await idle(); await load(url); try { listen(viewOf(url)); } catch { /* neîncărcată */ } }
        };

        const rootOf = url => (url === own ? root : frames.get(url).frame.contentDocument.documentElement);
        const viewOf = url => (url === own ? window : frames.get(url).frame.contentWindow);
        const settle = () => {
            frames.forEach((page, url) => {
                const on = url === current;
                page.box.classList.toggle('in', on);
                try { rootOf(url).classList.toggle('nx-idle', !on); } catch { /* încă se încarcă */ }
            });
            const covered = current !== own;
            root.classList.toggle('nx-covered', covered);
            root.classList.toggle('nx-idle', covered);
            [...document.body.children].forEach(node => { if (!node.classList.contains('page-preview')) node.inert = covered; });
            busy = false;
        };

        /* how: „down”, „up” (alunecă) sau „fade”; place: „top”, „end” sau „keep” */
        const show = (url, how, place) => {
            if (busy) return true;
            if (url === current) { if (place === 'top') viewOf(url).scrollTo({ top: 0, behavior: 'instant' }); return true; }
            if (!isReady(url)) return false;
            busy = true;
            const view = viewOf(url);
            const old = current;
            rootOf(url).classList.remove('nx-idle');
            if (place === 'top') view.scrollTo({ top: 0, behavior: 'instant' });
            if (place === 'end') scrollEnd(view);
            current = url;
            document.title = url === own ? ownTitle : view.document.title;

            /* pagina din ramă vine deasupra; dacă ne întoarcem la gazdă, rama veche pleacă de pe ea */
            const entering = url !== own;
            const { box } = frames.get(entering ? url : old);
            box.classList.add('in', 'moving');
            if (!entering) root.classList.remove('nx-covered');
            const away = how === 'fade' ? { opacity: 0 } : { transform: `translateY(${(how === 'down') === entering ? 100 : -100}%)` };
            const rest = how === 'fade' ? { opacity: 1 } : { transform: 'none' };
            const time = calm.matches ? 1 : how === 'fade' ? 160 : SLIDE.duration;
            const motion = box.animate(entering ? [away, rest] : [rest, away], { duration: time, easing: SLIDE.easing, fill: 'forwards' });
            const end = () => {
                box.classList.remove('moving');
                settle();
                motion.cancel();
                view.focus();
            };
            motion.finished.then(end, end);
            return true;
        };

        const ownTitle = document.title;
        const open = (url, how, place) => {
            if (busy) return true;
            const was = current;
            if (!show(url, how, place)) return false;
            if (current !== was) history.pushState({ nx: url }, '', url);
            return true;
        };
        window.addEventListener('popstate', () => {
            const url = clean(location.href);
            if (url === current) return;        // de exemplu, s-a închis o poză mărită
            busy = false;
            if (!show(url, 'fade', 'keep')) location.reload();
        });
        window.addEventListener('pagehide', () => {
            [own, ...frames.keys()].forEach(url => { try { places[url] = Math.round(viewOf(url).scrollY); } catch { /* neîncărcată */ } });
            try { sessionStorage.setItem('nx-places', JSON.stringify(places)); } catch { /* fără memorie */ }
        });
        const begin = () => setTimeout(loadAll, 500);
        if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin);
        return { open, leave: url => { location.href = url; }, isCurrent: view => viewOf(current) === view };
    }

    document.addEventListener('DOMContentLoaded', () => {
        const links = [...document.querySelectorAll('.navbar ul li:not(.language-switcher) a')];
        const urls = links.map(link => clean(link.href));
        const here = urls.indexOf(clean(location.href));
        const en = root.lang === 'en';
        if (!framed) {
            host = makeHost(urls, here);
            window.nxHost = host;
            takePlace();
        }
        if (!host) return;

        /* Linkurile către paginile din meniu trec prin gazdă; restul se deschid normal, în toată fereastra. */
        document.addEventListener('click', event => {
            const link = event.target.closest('a[href]');
            if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if ((link.target && link.target !== '_self') || link.hasAttribute('download') || !link.href.startsWith(location.origin) || link.getAttribute('href').startsWith('#')) return;
            const url = clean(link.href);
            if (urls.includes(url) && host.open(url, 'fade', 'top')) { event.preventDefault(); return; }
            if (framed) { event.preventDefault(); host.leave(link.href); }
        });
        /* butonul RO/EN schimbă adresa ferestrei, nu doar a ramei */
        if (framed) document.addEventListener('click', event => {
            if (!event.target.closest('.lang-btn')) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            const path = clean(location.href);
            host.leave(en ? path.replace('/Eng/', '/Ro/').replace('-Eng/', '-Ro/') : path.replace('/Ro/', '/Eng/').replace('-Ro/', '-Eng/'));
        }, true);

        if (here < 0) return;
        const nameOf = link => link.textContent.trim();
        const sides = {};
        if (links[here + 1]) {
            const mark = buildMark('a', 'next-page', en ? 'Keep going down for' : 'Continuă în jos pentru', nameOf(links[here + 1]));
            mark.href = links[here + 1].href;
            sides.down = { url: urls[here + 1], mark, up: false };
        }
        if (links[here - 1]) {
            const mark = buildMark('div', 'prev-page', en ? 'Back to' : 'Înapoi la', nameOf(links[here - 1]));
            mark.setAttribute('aria-hidden', 'true');
            sides.up = { url: urls[here - 1], mark, up: true };
            root.classList.add('has-prev');
        }

        const go = side => {
            const how = side.up ? 'up' : 'down';
            if (!host.open(side.url, how, side.up ? 'end' : 'top')) {
                try { sessionStorage.setItem('nx-move', how); } catch { /* trecere simplă */ }
                host.leave(side.url);
            }
            setTimeout(reset, 450);
        };
        if (sides.down) sides.down.mark.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            go(sides.down);
        });

        /* ---------- cât s-a tras dincolo de capăt ---------- */
        let active = null;
        let from = null;
        let pull = 0;
        const show = (side, part) => {
            side.mark.style.setProperty('--pull', Math.min(1, part));
            side.mark.classList.toggle('pulling', part > 0);
            side.mark.classList.toggle('ready', part >= 1);
        };
        const reset = () => { active = null; from = null; pull = 0; Object.values(sides).forEach(side => show(side, 0)); };
        const blocked = () => root.classList.contains('menu-is-open') || root.classList.contains('viewer-open') || !host.isCurrent(window);
        window.addEventListener('pageshow', reset);

        /* Degetul: contează doar o tragere începută când pagina era deja la capăt. */
        const drag = event => {
            if (from === null) return;
            if (event.touches.length !== 1) { reset(); return; }
            const moved = event.touches[0].clientY - from;
            if (!active) {
                active = (moved < 0 && atEnd() ? sides.down : moved > 0 && atTop() ? sides.up : null) || null;
                if (!active) { if (moved) from = null; return; }
            }
            pull = Math.max(0, active.up ? moved : -moved);
            if (pull > 0 && event.cancelable) event.preventDefault();
            show(active, pull / TOUCH);
        };
        let listening = false;
        const watch = () => {
            const wanted = Boolean((sides.down && atEnd()) || (sides.up && atTop()));
            if (wanted === listening) return;
            listening = wanted;
            if (wanted) window.addEventListener('touchmove', drag, { passive: false });
            else window.removeEventListener('touchmove', drag);
        };
        ['scroll', 'resize', 'load'].forEach(name => window.addEventListener(name, watch, { passive: true }));
        window.addEventListener('touchstart', event => {
            reset();
            watch();
            if (listening && !blocked() && event.touches.length === 1 && !event.target.closest('textarea, input')) from = event.touches[0].clientY;
        }, { passive: true });
        window.addEventListener('touchend', () => { if (active && pull >= TOUCH) go(active); else reset(); }, { passive: true });
        window.addEventListener('touchcancel', reset, { passive: true });
        watch();

        /* Rotița și touchpadul: o derulare care abia ajunge la capăt se oprește acolo; abia următoarea schimbă pagina. */
        let lastWheel = 0;
        let counts = false;
        let direction = 0;
        let forget = 0;
        window.addEventListener('wheel', event => {
            if (event.ctrlKey || event.shiftKey || blocked() || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
            if (event.target.closest && event.target.closest('textarea')) return;
            const now = Date.now();
            const way = Math.sign(event.deltaY);
            const side = way > 0 ? sides.down : sides.up;
            const atEdge = way > 0 ? atEnd() : atTop();
            if (now - lastWheel > 180 || way !== direction) counts = atEdge;
            if (way !== direction) reset();
            lastWheel = now;
            direction = way;
            if (!side || !counts || !atEdge) return;
            const size = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
            pull += Math.min(120, Math.abs(event.deltaY) * size);
            show(side, pull / WHEEL);
            clearTimeout(forget);
            if (pull >= WHEEL) { counts = false; go(side); } else forget = setTimeout(reset, 1200);
        }, { passive: true });
    });
})();
