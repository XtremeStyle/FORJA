import { audioSession } from './audio-session.js';

export function mountSceneryAudio(scene) {
  const button = document.querySelector('[data-scene-audio]');
  if (!button || !audioSession.supported()) return;
  const owner = Symbol(scene);
  button.hidden = false;
  let playing = false;

  function stop() {
    playing = false;
    audioSession.stopScene(owner);
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'Poner música';
  }

  button.addEventListener('click', () => {
    if (playing) { stop(); return; }
    playing = true;
    button.setAttribute('aria-pressed', 'true');
    button.textContent = 'Silenciar música';
    audioSession.musicVolume(.46);
    void audioSession.scene(owner, scene);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) stop();
  });
}
