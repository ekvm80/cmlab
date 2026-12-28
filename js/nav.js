/* Mobile nav toggle */
document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('site-menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
});

/* Preserve bookmarked training links from the previous language switch. */
if (location.pathname.endsWith('/training.html')) {
  const current = new URL(location.href);
  const requested = current.searchParams.get('lang');
  const alternate = document.querySelector('.site-language');
  if (alternate && requested === alternate.hreflang) {
    const destination = new URL(alternate.href);
    current.searchParams.delete('lang');
    destination.search = current.search;
    destination.hash = current.hash;
    location.replace(destination.href);
  }
}
