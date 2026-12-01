import '@fontsource-variable/montserrat';
import '@fontsource-variable/montserrat/wght-italic.css';
import './site.css';

// Old passport links (from before the passport moved to /passport/) carried
// hash routes like #/page/greek. Send them to the passport app.
if (location.hash.startsWith('#/')) {
  location.replace(`passport/${location.hash}`);
}

// Gentle reveal on scroll. Content stays visible if JS or the observer is missing.
const items = document.querySelectorAll<HTMLElement>('.reveal');
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('reveal-ready');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  items.forEach((el) => io.observe(el));
}

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
