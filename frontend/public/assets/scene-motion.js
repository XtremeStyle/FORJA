import { mountMotion } from './scroll-motion.js';

const scene = document.querySelector('main[data-static-motion]');
if (scene) {
  let stopMotion = mountMotion(scene);
  window.addEventListener('pagehide', () => stopMotion());
  window.addEventListener('pageshow', event => {
    if (event.persisted) stopMotion = mountMotion(scene);
  });
}
