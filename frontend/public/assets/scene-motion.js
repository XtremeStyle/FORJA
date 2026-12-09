import { mountMotion } from './scroll-motion.js';

const scene = document.querySelector('main[data-static-motion]');
if (scene) mountMotion(scene);
