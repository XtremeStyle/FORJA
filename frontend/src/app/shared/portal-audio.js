let moduleRequest;
export function loadPortalAudio() {
  if (!(globalThis.AudioContext || globalThis.webkitAudioContext)) return Promise.resolve(null);
  const url = new URL('assets/audio-session.js', document.baseURI).href;
  moduleRequest ??= import(/* @vite-ignore */ url).then(module => module.audioSession, () => null);
  return moduleRequest;
}
