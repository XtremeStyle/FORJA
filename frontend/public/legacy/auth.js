import {advanceCareer,unlockCareer} from './telemetry.js';
// Legacy V5 is an isolated guest-only arena; identity is handled by the portal API.
export async function authenticate(){throw Error('Accede a tu cuenta desde el portal FORJA.');}
export function saveMatch(profile,won,record=null){return advanceCareer(profile.career,won,record);}
export function saveUnlock(profile,id){return unlockCareer(profile.career,id);}
