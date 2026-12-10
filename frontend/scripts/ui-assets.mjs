import { existsSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const destination = new URL('../public/assets/vendor/', import.meta.url);
mkdirSync(destination, { recursive: true });
const copy = (source, name) => copyFileSync(new URL('../node_modules/' + source, import.meta.url), new URL(name, destination));
copy('sweetalert2/dist/sweetalert2.esm.all.min.js', 'sweetalert2.mjs');
copy('sweetalert2/LICENSE', 'sweetalert2-LICENSE');
copy('lucide-static/LICENSE', 'lucide-LICENSE');
const icons = ['arrow-up-right', 'bot', 'flask-conical', 'lock', 'radio', 'settings-2', 'swords',
  'trophy', 'volume-2', 'volume-x', 'wrench'];
const symbols = icons.map(name => {
  const svg = readFileSync(new URL('../node_modules/lucide-static/icons/' + name + '.svg', import.meta.url), 'utf8');
  const paths = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')).trim();
  return `<symbol id="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</symbol>`;
});
writeFileSync(new URL('lucide.svg', destination), '<svg xmlns="http://www.w3.org/2000/svg">' + symbols.join('\n') + '</svg>');

const contractRecording = existsSync(new URL('../public/assets/pact-score.mp3', import.meta.url));
writeFileSync(new URL('contract-recording.json', destination), JSON.stringify({ included: contractRecording }));
