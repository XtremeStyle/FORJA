/** Resolve the shared chassis overlap correction and bounded normal impulse. */
export function resolveBotCollision(a,b){
 const dx=b.x-a.x,dz=b.z-a.z,distance=Math.hypot(dx,dz),nx=distance>1e-6?dx/distance:1,nz=distance>1e-6?dz/distance:0;
 const minimum=(a.m.scale+b.m.scale)*1.02;
 if(distance>minimum||Math.abs(a.y-b.y)>.65)return null;
 const overlap=(minimum-distance)*.5;
 a.x-=nx*overlap;a.z-=nz*overlap;b.x+=nx*overlap;b.z+=nz*overlap;
 const closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
 if(closing>0){
  const impulse=closing*.65;
  a.vx-=nx*impulse/a.m.weight;a.vz-=nz*impulse/a.m.weight;
  b.vx+=nx*impulse/b.m.weight;b.vz+=nz*impulse/b.m.weight;
 }
 return {nx,nz};
}
