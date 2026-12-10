/**
 * Scroll choreography for portal and standalone scenes.
 * Reveals content on entry, keeps a progress line, and drives optional
 * parallax / pinned-progress effects from one passive rAF loop.
 * @param {HTMLElement} root
 * @returns {() => void}
 */
export function mountMotion(root) {
  if (!('IntersectionObserver' in window)) return () => {};

  const targets = [...root.querySelectorAll('[data-reveal]')];
  const parallax = [...root.querySelectorAll('[data-parallax]')];
  const scrubbers = [...root.querySelectorAll('[data-scrub]')];
  if (targets.length === 0 && parallax.length === 0 && scrubbers.length === 0) return () => {};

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
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

    function reveal(target) {
      target.classList.add('revealed');
      observer.unobserve(target);
    }

    function revealFocused(event) {
      for (const target of targets) {
        if (target.contains(event.target)) reveal(target);
      }
    }

    // Stagger direct children once so lists and cards cascade instead of popping together.
    for (const target of targets) {
      if (!target.hasAttribute('data-stagger')) continue;
      [...target.children].forEach((child, index) => child.style.setProperty('--stagger-index', String(index)));
    }

    let frame;
    let scrollRange = 0;
    let layoutChanged = true;
    const viewport = () => window.innerHeight || 1;

    function paint() {
      frame = undefined;
      if (layoutChanged) {
        scrollRange = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        layoutChanged = false;
        bar.hidden = scrollRange === 0;
        for (const node of scrubbers) node.style.setProperty('--scrub-height', node.offsetHeight + 'px');
      }
      const scroll = window.scrollY;
      const fraction = scrollRange ? Math.max(0, Math.min(1, scroll / scrollRange)) : 0;
      bar.style.transform = `scaleX(${fraction})`;

      const height = viewport();
      for (const node of parallax) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom < -height || rect.top > height * 2) continue;
        const depth = Number(node.dataset.parallax) || .18;
        const offset = (rect.top + rect.height / 2 - height / 2) * -depth;
        node.style.setProperty('--parallax', offset.toFixed(1) + 'px');
      }
      for (const node of scrubbers) {
        const rect = node.getBoundingClientRect();
        const travel = Math.max(1, rect.height - height);
        const progress = Math.max(0, Math.min(1, -rect.top / travel));
        node.style.setProperty('--progress', progress.toFixed(4));
      }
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
