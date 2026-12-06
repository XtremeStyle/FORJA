import {writeFileSync} from 'node:fs';
const origin=new URL(process.env.FORJA_API_ORIGIN||'');if(origin.protocol!=='https:'||origin.pathname!=='/'||origin.username||origin.password||origin.search||origin.hash)throw Error('FORJA_API_ORIGIN must be a bare HTTPS origin');
writeFileSync(new URL('../public/_redirects',import.meta.url),`/api/* ${origin.origin}/api/:splat 200!\n/* /index.html 200\n`);
