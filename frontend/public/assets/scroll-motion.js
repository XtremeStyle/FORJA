/**
 * Reveal scene content as it enters the viewport and keep the progress line in sync.
 * @param {HTMLElement} root
 * @returns {() => void}
 */
export function mountMotion(root) {
  if (!('IntersectionObserver' in window)) return () => {};

  const targets = [...root.querySelectorAll('[data-reveal]')];
  if (targets.length === 0) return () => {};

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let cleanupEffects;
  let suspended = false;

  function configure() {
    cleanupEffects?.();
    cleanupEffects = undefined;
    if (suspended || preference.matches) return;

    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) reveal(target);
      }
    }, { threshold: 0 });

    function reveal(target) {
      target.classList.add('revealed');
      observer.unobserve(target);
    }

    function revealFocused(event) {
      for (const target of targets) {
        if (target.contains(event.target)) reveal(target);
      }
    }

    let frame;
    let scrollRange = 0;
    let layoutChanged = true;

    function paint() {
      frame = undefined;
      if (layoutChanged) {
        scrollRange = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        layoutChanged = false;
        bar.hidden = scrollRange === 0;
      }
      const fraction = scrollRange ? Math.max(0, Math.min(1, window.scrollY / scrollRange)) : 0;
      bar.style.transform = `scaleX(${fraction})`;
    }

    function schedule() {
      frame ??= requestAnimationFrame(paint);
    }

    function measure() {
      layoutChanged = true;
      schedule();
    }

    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    const focused = document.activeElement;
    for (const target of targets) {
      if (focused && target.contains(focused)) reveal(target);
      if (!target.classList.contains('revealed')) observer.observe(target);
    }

    root.classList.add('motion-enabled');
    root.addEventListener('focusin', revealFocused);
    document.body.append(bar);
    resize?.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    paint();

    cleanupEffects = () => {
      observer.disconnect();
      resize?.disconnect();
      root.removeEventListener('focusin', revealFocused);
      root.classList.remove('motion-enabled');
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      if (frame !== undefined) cancelAnimationFrame(frame);
      bar.remove();
    };
  }

  function suspend() {
    suspended = true;
    configure();
  }

  function restore(event) {
    if (!event.persisted) return;
    suspended = false;
    configure();
  }

  preference.addEventListener?.('change', configure);
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', restore);
  configure();

  return () => {
    suspend();
    preference.removeEventListener?.('change', configure);
    window.removeEventListener('pagehide', suspend);
    window.removeEventListener('pageshow', restore);
  };
}
