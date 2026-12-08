/**
 * Progressive scroll reveals with one animation frame at most per scroll update.
 * @param {HTMLElement} root
 * @returns {() => void}
 */
export function mountMotion(root) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [...root.querySelectorAll('[data-reveal]')];
  if (!targets.length || !('IntersectionObserver' in window)) return () => {};
  let stop = () => {};

  function configure() {
    stop();
    if (preference.matches) return;
    root.classList.add('motion-enabled');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }, { threshold: .08 });
    targets.forEach(node => observer.observe(node));
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);

    let frame = 0;
    function paint() {
      frame = 0;
      const range = document.documentElement.scrollHeight - innerHeight;
      const fraction = range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0;
      bar.style.transform = `scaleX(${fraction})`;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    resize?.observe(root);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    paint();
    stop = () => {
      observer.disconnect();
      resize?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      root.classList.remove('motion-enabled');
      bar.remove();
    };
  }

  configure();
  preference.addEventListener?.('change', configure);
  return () => {
    stop();
    preference.removeEventListener?.('change', configure);
  };
}
