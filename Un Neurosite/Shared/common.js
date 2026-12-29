/* Ține la curent starea butonului de meniu pentru cititoarele de ecran. */
document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.hamburger');
    if (!button) return;
    const sync = () => button.setAttribute('aria-expanded', button.classList.contains('active'));
    new MutationObserver(sync).observe(button, { attributes: true, attributeFilter: ['class'] });
    sync();
});

/* Ține minte limba aleasă cu butonul RO/EN, pentru pagina de start (index.html). */
window.addEventListener('click', event => {
    if (!event.target.closest || !event.target.closest('.lang-btn')) return;
    try { localStorage.setItem('nx-lang', document.documentElement.lang === 'ro' ? 'en' : 'ro'); } catch { /* fără memorie */ }
}, true);
