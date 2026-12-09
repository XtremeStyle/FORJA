const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Attach scroll-directed art movement only to chapters near the viewport. */
export function mountChapterMotion(root) {
  const chapters = [...root.querySelectorAll('[data-mode-chapter]')];
  if (!chapters.length || !('IntersectionObserver' in window)) return () => {};

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let effects;

  function configure() {
    effects?.();
    effects = undefined;
    if (preference.matches) return;

    const visible = new Set();
    let frame;
    function paint() {
      frame = undefined;
      const height = window.innerHeight || 1;
      const measurements = [...visible].map(chapter => [chapter, chapter.getBoundingClientRect()]);
      for (const [chapter, box] of measurements) {
        const phase = clamp((height - box.top) / (height + box.height), 0, 1);
        const move = phase * 2 - 1;
        const entry = clamp(phase / .46, 0, 1);
        chapter.style.setProperty('--art-y', (move * -15).toFixed(2) + '%');
        chapter.style.setProperty('--art-scale', (1.06 + (1 - entry) * .18).toFixed(3));
        chapter.style.setProperty('--art-rotation', (move * 3).toFixed(2) + 'deg');
        chapter.style.setProperty('--art-veil', ((1 - entry) * .92).toFixed(3));
        chapter.style.setProperty('--art-wipe', (entry * 104).toFixed(2) + '%');
      }
    }
    function schedule() {
      if (visible.size && frame === undefined) frame = requestAnimationFrame(paint);
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      }
      schedule();
    });
    chapters.forEach(chapter => observer.observe(chapter));
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    root.classList.add('has-chapter-motion');

    effects = () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== undefined) cancelAnimationFrame(frame);
      root.classList.remove('has-chapter-motion');
    };
  }

  function suspend() { effects?.(); effects = undefined; }
  function restore(event) { if (event.persisted) configure(); }
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', restore);
  preference.addEventListener('change', configure);
  configure();

  return () => {
    suspend();
    preference.removeEventListener('change', configure);
    window.removeEventListener('pagehide', suspend);
    window.removeEventListener('pageshow', restore);
  };
}
