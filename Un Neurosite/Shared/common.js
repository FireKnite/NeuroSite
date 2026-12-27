/* Ține la curent starea butonului de meniu pentru cititoarele de ecran. */
document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.hamburger');
    if (!button) return;
    const sync = () => button.setAttribute('aria-expanded', button.classList.contains('active'));
    new MutationObserver(sync).observe(button, { attributes: true, attributeFilter: ['class'] });
    sync();
});
