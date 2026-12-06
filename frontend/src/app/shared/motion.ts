/** Progressive enhancement: opacity/transform only, no animation loop when idle. */
export function mountMotion(root:HTMLElement):()=>void {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return ()=>{};
  const targets=Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
  if(!targets.length)return ()=>{};
  root.classList.add('motion-enabled');
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('revealed');observer.unobserve(entry.target);}},{threshold:.1});
  targets.forEach(node=>observer.observe(node));
  const bar=document.createElement('div');bar.className='scroll-progress';bar.setAttribute('aria-hidden','true');document.body.append(bar);let frame=0;
  const paint=()=>{frame=0;const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform=`scaleX(${max>0?Math.max(0,Math.min(1,scrollY/max)):0})`;};
  const scroll=()=>{if(!frame)frame=requestAnimationFrame(paint);};window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);paint();
  return ()=>{observer.disconnect();window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);cancelAnimationFrame(frame);bar.remove();root.classList.remove('motion-enabled');};
}
