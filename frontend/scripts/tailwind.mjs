import {compile} from 'tailwindcss';
import {writeFileSync} from 'node:fs';
const input='@theme { --spacing: .25rem; } @tailwind utilities;';
const classes=['flex','grid','items-center','flex-wrap','gap-2','gap-3','gap-5','relative'];
const result=await compile(input);writeFileSync(new URL('../src/tailwind.css',import.meta.url),result.build(classes));
