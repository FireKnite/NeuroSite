/* Pozele și clipurile mărite: animațiile CAD din Our Story, pozele din The Team, de grup, din galeria Sponsors, de la evenimente și orice poză cu
   data-photo="textul de sub ea". Pozele de pe Home sunt linkuri, deci nu intră aici.
   data-full="cale" (opțional) este varianta mare, descărcată doar la deschidere. Aspectul este în viewer.css. */
document.addEventListener('DOMContentLoaded', () => {
    const PHOTOS = 'img[data-photo], .team-card .card-image, .group-photos img, .nx-gallery img, .ev-media img, .cad-box video';
    if (typeof HTMLDialogElement === 'undefined') return;
    const phone = window.matchMedia('(max-width: 768px)');
    const en = document.documentElement.lang === 'en';
    const root = document.documentElement;

    const box = document.createElement('dialog');
    box.className = 'viewer';
    box.tabIndex = -1;
    box.setAttribute('aria-label', en ? 'Enlarged photo' : 'Poză mărită');
    box.innerHTML = '<figure><img alt="" draggable="false"><video muted loop playsinline hidden></video><figcaption aria-live="polite"></figcaption></figure>';
    const picture = box.querySelector('img');
    const clip = box.querySelector('video');
    clip.muted = true;
    const caption = box.querySelector('figcaption');
    const button = (name, label, icon, action) => {
        const node = document.createElement('button');
        node.type = 'button';
        node.className = `viewer-${name}`;
        node.setAttribute('aria-label', label);
        node.innerHTML = `<i class="fas fa-${icon}" aria-hidden="true"></i>`;
        node.addEventListener('click', action);
        box.append(node);
        return node;
    };
    button('close', en ? 'Close' : 'Închide', 'times', () => close());
    const arrows = [
        button('prev', en ? 'Previous photo' : 'Poza anterioară', 'chevron-left', () => move(-1)),
        button('next', en ? 'Next photo' : 'Poza următoare', 'chevron-right', () => move(1)),
    ];
    document.body.append(box);

    const line = (tag, text) => {
        const node = document.createElement(tag);
        node.textContent = text;
        return node;
    };
    const textOf = (scope, selector) => { const node = scope && scope.querySelector(selector); return node ? node.textContent.trim() : ''; };
    /* textul de sub poză: numele, rolul și citatul la The Team; titlul, data și locul la evenimente */
    const describe = photo => {
        const member = photo.closest('.team-card');
        if (member) {
            const quote = textOf(member, '.member-quote');
            return [['strong', textOf(member, '.member-name')], ['span', textOf(member, '.member-role')], ['em', quote && member.querySelector('.draft-star') ? `${quote} *` : quote]];
        }
        const event = photo.closest('.ev-card');
        if (event) return [['strong', textOf(event, 'h3')], ['span', textOf(event, '.ev-meta')]];
        const season = photo.closest('.timeline-item');
        if (season && !photo.dataset.photo) return [['b', textOf(season, 'h3')]];
        return [['b', photo.dataset.photo || textOf(photo.closest('figure'), 'figcaption') || photo.alt]];
    };

    let group = [];
    let index = 0;

    const stopClip = () => { clip.pause(); clip.removeAttribute('src'); clip.load(); };
    const show = () => {
        const photo = group[index];
        const isClip = photo.tagName === 'VIDEO';
        picture.hidden = isClip;
        clip.hidden = !isClip;
        if (isClip) {
            clip.poster = photo.poster;
            clip.src = photo.dataset.full || photo.currentSrc || photo.src;
            clip.play().catch(() => {});
        } else {
            stopClip();
            /* întâi poza deja încărcată, apoi varianta mare, dacă există */
            picture.src = photo.currentSrc || photo.src;
            picture.alt = photo.alt;
        }
        caption.replaceChildren(...describe(photo).filter(part => part[1]).map(part => line(...part)));
        if (group.length > 1) caption.append(line('small', `${index + 1} / ${group.length}`));
        const full = photo.dataset.full;
        if (full && !isClip) {
            const large = new Image();
            large.onload = () => { if (group[index] === photo) picture.src = large.src; };
            large.src = full;
        }
    };
    const move = way => {
        if (group.length < 2) return;
        index = (index + way + group.length) % group.length;
        show();
        (picture.hidden ? clip : picture).animate([{ opacity: 0, transform: `translateX(${way * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200, easing: 'ease-out' });
    };
    const open = photo => {
        /* săețile trec doar prin pozele care se văd acum (de exemplu, un singur tab din The Team) */
        group = [...document.querySelectorAll(PHOTOS)].filter(item => item.offsetWidth && item.tagName === photo.tagName && !box.contains(item));
        index = group.indexOf(photo);
        arrows.forEach(arrow => { arrow.hidden = group.length < 2; });
        show();
        root.classList.add('viewer-open');
        box.showModal();
        box.focus();
        history.pushState({ viewer: true }, '');
    };
    /* închiderea trece prin istoric, ca butonul Înapoi al telefonului să închidă poza, nu pagina */
    const close = () => { if (box.open) history.back(); };
    const hide = () => {
        if (!box.open) return;
        box.close();
        stopClip();
        root.classList.remove('viewer-open');
    };
    window.addEventListener('popstate', hide);
    box.addEventListener('cancel', event => { event.preventDefault(); close(); });

    /* și pozele adăugate mai târziu, de exemplu la „Arată mai multe” de la evenimente */
    const mark = () => document.querySelectorAll(PHOTOS).forEach(photo => {
        if (photo.classList.contains('zoomable')) return;
        photo.classList.add('zoomable');
        photo.tabIndex = 0;
        photo.setAttribute('role', 'button');
        photo.setAttribute('aria-haspopup', 'dialog');
    });
    mark();
    const main = document.querySelector('main');
    if (main) new MutationObserver(mark).observe(main, { childList: true, subtree: true });

    document.addEventListener('click', event => {
        if (box.open) return;
        const photo = event.target.closest('.zoomable');
        const member = phone.matches && event.target.closest('.team-card');     // pe telefon, tot cardul
        if (photo) open(photo); else if (member) open(member.querySelector('.card-image'));
    });
    document.addEventListener('keydown', event => {
        if (box.open || !event.target.classList.contains('zoomable') || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        open(event.target);
    });

    box.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
    });
    box.addEventListener('wheel', event => event.preventDefault(), { passive: false });

    /* glisare: stânga-dreapta schimbă poza, în jos închide; atingerea fundalului închide */
    let start = null;
    let swiped = false;
    box.addEventListener('pointerdown', event => {
        swiped = false;
        start = event.isPrimary && !event.target.closest('button') ? { x: event.clientX, y: event.clientY } : null;
    });
    box.addEventListener('pointerup', event => {
        if (!start || !event.isPrimary) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        start = null;
        swiped = Math.hypot(dx, dy) > 12;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        else if (dy > 90 && event.pointerType !== 'mouse') close();
    });
    box.addEventListener('pointercancel', () => { start = null; });
    box.addEventListener('click', event => {
        if (!swiped && (event.target === box || event.target.tagName === 'FIGURE')) close();
    });
});
