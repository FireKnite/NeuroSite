/* Construiește cardurile din events-data.js. Nu trebuie modificat când adaugi evenimente. */
document.addEventListener('DOMContentLoaded', () => {
    const lang = document.documentElement.lang === 'ro' ? 'ro' : 'en';
    const T = {
        ro: {
            person: 'persoană', soon: 'În pregătire', people: 'persoane', more: 'Arată mai multe',
            sampleTitle: 'Numele evenimentului', sampleMeta: 'Data · Locul', sampleText: 'O descriere scurtă a evenimentului va apărea aici.',
            audience: { kids: 'Copii', teens: 'Tineri', adults: 'Adulți' }
        },
        en: {
            person: 'person', soon: 'Coming soon', people: 'people', more: 'Show more',
            sampleTitle: 'Event name', sampleMeta: 'Date · Place', sampleText: 'A short description of the event will appear here.',
            audience: { kids: 'Kids', teens: 'Teens', adults: 'Adults' }
        }
    }[lang];
    const PAGE_SIZE = 9;
    const tr = value => (value && (value[lang] || value.ro || value.en)) || '';
    const count = (n, one, many) => {
        const de = lang === 'ro' && n >= 20 && (n % 100 === 0 || n % 100 >= 20) ? 'de ' : '';
        return `${n} ${de}${n === 1 ? one : many}`;
    };
    const dateText = event => {
        const [y, m, d] = String(event.date || '').split('-').map(Number);
        const date = new Date(y, m - 1, d, 12);
        if (!(y > 1000) || date.getMonth() !== m - 1 || date.getDate() !== d) {
            console.warn('Dată lipsă sau greșită (corect: 2026-03-14):', tr(event.title));
            return '';
        }
        return date.toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    };
    const all = window.NEUROBOTIX_EVENTS || [];
    const inCategory = category => all.filter(e => e.category === category);

    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    };

    // Statisticile de sub titlu și cele de pe categorii; „–” până când există date
    const number = n => typeof n === 'number' && n > 0 ? n.toLocaleString(lang === 'ro' ? 'ro-RO' : 'en-GB') : n;
    const season = window.NEUROBOTIX_SEASON || {};
    const current = all.filter(e => e.date >= season.start && e.date <= season.end);
    const people = list => list.reduce((sum, e) => sum + (Number(e.people) || 0), 0);
    const manual = window.NEUROBOTIX_STATS || {};
    const stats = { ...manual, events: manual.events ?? current.length, people: manual.people ?? people(current) };
    document.querySelectorAll('[data-stat]').forEach(node => { node.textContent = number(stats[node.dataset.stat]) || '–'; });
    document.querySelectorAll('[data-count]').forEach(node => { node.textContent = current.filter(e => e.category === node.dataset.count).length || '–'; });
    document.querySelectorAll('[data-people]').forEach(node => {
        node.textContent = number(people(current.filter(e => e.category === node.dataset.people))) || '–';
    });

    const card = event => {
        const root = el('article', 'ev-card');
        const media = el('div', 'ev-media');
        const body = el('div', 'ev-body');
        if (event) {
            if (event.image) {
                const img = el('img');
                img.loading = 'lazy';       // poza se descarcă abia când ajungi la ea
                img.decoding = 'async';
                img.alt = tr(event.title);
                img.src = '../../images/Events/' + encodeURIComponent(event.image);
                media.append(img);
            }
            const reach = [event.people ? count(event.people, T.person, T.people) : '', ...(event.audience || []).map(a => T.audience[a] || a)];
            body.append(
                el('h3', '', tr(event.title)),
                el('span', 'ev-meta', [dateText(event), event.place].filter(Boolean).join(' · ')),
                ...(tr(event.text) ? [el('p', '', tr(event.text))] : []),
                el('span', 'ev-reach', reach.filter(Boolean).join(' · '))
            );
        } else {
            root.classList.add('ev-placeholder');
            media.append(el('i', 'fas fa-image'));
            body.append(el('h3', '', T.sampleTitle), el('span', 'ev-meta', T.sampleMeta), el('p', '', T.sampleText), el('span', 'ev-reach', T.soon));
        }
        root.append(media, body);
        return root;
    };

    // Cele mai mari 2 evenimente din sezon
    const top = document.querySelector('[data-featured]');
    if (top) {
        const best = all.filter(e => e.featured).sort((a, b) => (b.people || 0) - (a.people || 0));
        top.append(card(best[0]), card(best[1]));
        window.updateParticlesForHeight?.();
    }

    const grid = document.querySelector('[data-category]');
    if (!grid) return;

    const events = inCategory(grid.dataset.category).sort((a, b) => (b.people || 0) - (a.people || 0));
    if (!events.length) {
        for (let i = 0; i < 6; i++) grid.append(card());
        window.updateParticlesForHeight?.();
        return;
    }

    let shown = 0;
    const more = el('button', 'ev-button ev-more', T.more);
    more.type = 'button';
    const showNext = () => {
        const batch = events.slice(shown, shown + PAGE_SIZE);
        shown += PAGE_SIZE;
        more.hidden = shown >= events.length;
        batch.forEach(e => grid.append(card(e)));
        window.updateParticlesForHeight?.();
    };
    more.addEventListener('click', showNext);
    grid.after(more);
    showNext();
});
