// FORJA: native WebGL mesh renderer. No external dependencies or sprite projection.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=v=>{let l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function mul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)c[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return c}
export function pose(x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0){let c=Math.cos(ry),s=Math.sin(ry),a=Math.cos(rx),b=Math.sin(rx),d=Math.cos(rz),e=Math.sin(rz);return new Float32Array([(c*d+s*b*e)*sx,a*e*sx,(-s*d+c*b*e)*sx,0,(-c*e+s*b*d)*sy,a*d*sy,(s*e+c*b*d)*sy,0,s*a*sz,-b*sz,c*a*sz,0,x,y,z,1])}
function look(eye,at){let z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
export function perspective(fov,aspect,n=.08,f=120){let k=1/Math.tan(fov/2);return [k/aspect,0,0,0,0,k,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}
function rounded(bevel=.115){let out=[],g=[-.5,-.5+bevel,.5-bevel,.5];for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){let a=(axis+1)%3,b=(axis+2)%3;const vertex=(i,j)=>{let p=[0,0,0];p[axis]=sign*.5;p[a]=g[i];p[b]=g[j];let q=p.map(x=>clamp(x,-.5+bevel,.5-bevel)),n=norm(sub(p,q));return [...q.map((v,i)=>v+n[i]*bevel),...n]};for(let i=0;i<3;i++)for(let j=0;j<3;j++){let v=[vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1)];for(let k of sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])out.push(...v[k])}}return out}
function cube(){let out=[];for(let ax=0;ax<3;ax++)for(let sign of [-1,1]){let a=(ax+1)%3,b=(ax+2)%3,n=[0,0,0];n[ax]=sign;let vs=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>{let p=[0,0,0];p[ax]=sign*.5;p[a]=u;p[b]=v;return [...p,...n]});for(let k of sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])out.push(...vs[k])}return out}
function cylinder(segments=20){let o=[];for(let i=0;i<segments;i++){let a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments,p=[Math.cos(a),0,Math.sin(a)],q=[Math.cos(b),0,Math.sin(b)];for(let [v,y] of [[p,-.5],[q,.5],[q,-.5],[p,-.5],[p,.5],[q,.5]])o.push(v[0]*.5,y,v[2]*.5,...v);for(let y of [-.5,.5])for(let v of [[0,0,0],p,q])o.push(v[0]*.5,y,v[2]*.5,0,Math.sign(y),0)}return o}
function sphere(rows=10,cols=16){let o=[],p=(a,b)=>[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){let a=i*Math.PI/rows,b=j*2*Math.PI/cols,c=(i+1)*Math.PI/rows,d=(j+1)*2*Math.PI/cols;for(let n of [p(a,b),p(c,b),p(c,d),p(a,b),p(c,d),p(a,d)])o.push(...n.map(x=>x*.5),...n)}return o}
function ring(){let o=[],p=(a,b)=>{let n=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];return [Math.cos(a)*.43+n[0]*.045,n[1]*.045,Math.sin(a)*.43+n[2]*.045,...n]};for(let i=0;i<32;i++)for(let j=0;j<6;j++){let a=i*Math.PI/16,b=j*Math.PI/3,c=(i+1)*Math.PI/16,d=(j+1)*Math.PI/3;for(let v of [p(a,b),p(c,b),p(c,d),p(a,b),p(c,d),p(a,d)])o.push(...v)}return o}
export const meshData={cube:cube(),armor:rounded(),cyl:cylinder(),sphere:sphere(),ring:ring()};
const VS=`attribute vec3 p,n;attribute vec4 m0,m1,m2,m3,mat;uniform mat4 vp;varying vec3 N,P,C;varying float G;void main(){mat4 m=mat4(m0,m1,m2,m3);vec4 w=m*vec4(p,1.);P=w.xyz;N=normalize(m0.xyz*n.x/max(dot(m0.xyz,m0.xyz),.00001)+m1.xyz*n.y/max(dot(m1.xyz,m1.xyz),.00001)+m2.xyz*n.z/max(dot(m2.xyz,m2.xyz),.00001));C=mat.rgb;G=mat.a;gl_Position=vp*w;}`;
const FS=`precision highp float;uniform vec3 eye,fog,accent;uniform float opacity;varying vec3 N,P,C;varying float G;void main(){vec3 n=normalize(N),v=normalize(eye-P),l=normalize(vec3(-.45,.88,.3)),l2=normalize(vec3(.75,.32,-.6));float diffuse=max(dot(n,l),0.);float rim=pow(1.-max(dot(n,v),0.),2.7);float spec=pow(max(dot(n,normalize(l+v)),0.),28.);float spec2=pow(max(dot(n,normalize(l2+v)),0.),14.);vec3 c=C*(.34+.88*diffuse+.30*max(dot(n,l2),0.))+vec3(.54,.72,.92)*spec*.42+accent*(rim*.14+spec2*.22)+C*max(G,0.)*1.25; if(G<-.5)c=C; float haze=smoothstep(16.,63.,length(eye-P));c=mix(c,fog,haze*.91);c=pow(max(c,vec3(0.)),vec3(.89));gl_FragColor=vec4(c,opacity);}`;
export class Renderer{
 constructor(canvas){this.canvas=canvas;let g=this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!g)return new DepthRenderer(canvas);this.kind='WebGL';canvas.dataset.renderer='webgl';this.inst=g.getExtension('ANGLE_instanced_arrays');const shader=(kind,src)=>{let s=g.createShader(kind);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s};let prog=this.program=g.createProgram();let v=shader(g.VERTEX_SHADER,VS),f=shader(g.FRAGMENT_SHADER,FS);g.attachShader(prog,v);g.attachShader(prog,f);g.linkProgram(prog);g.deleteShader(v);g.deleteShader(f);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));g.useProgram(prog);this.u=Object.fromEntries(['vp','eye','fog','accent','opacity'].map(k=>[k,g.getUniformLocation(prog,k)]));this.a=Object.fromEntries(['p','n','m0','m1','m2','m3','mat'].map(k=>[k,g.getAttribLocation(prog,k)]));this.mesh={};for(let [id,data] of Object.entries({cube:cube(),armor:rounded(),cyl:cylinder(),sphere:sphere(),ring:ring()})){let buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);this.mesh[id]={buf,count:data.length/6}}this.ib=g.createBuffer();this.instanceData=new Float32Array(2048*20);g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);this.reset()}
 reset(){this.opaque={};this.transparent=[]}
 draw(shape,m,c,glow=0,alpha=1){let d={shape,m,c,glow,alpha};if(alpha<1)this.transparent.push(d);else(this.opaque[shape]??=[]).push(d)}
 box(x,y,z,w,h,d,c,gl=0,ry=0,alpha=1,shape='cube'){this.draw(shape,pose(x,y,z,w,h,d,ry),c,gl,alpha)}
 resize(scale=1){let c=this.canvas,dpr=Math.min(devicePixelRatio||1,1.5)*scale,w=Math.max(2,Math.round(c.clientWidth*dpr)),h=Math.max(2,Math.round(c.clientHeight*dpr));if(c.width!==w||c.height!==h){c.width=w;c.height=h}return [w,h]}
 prepare(shape){let g=this.gl,m=this.mesh[shape];g.bindBuffer(g.ARRAY_BUFFER,m.buf);for(let [key,offset] of [['p',0],['n',12]]){let a=this.a[key];g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,24,offset);if(this.inst)this.inst.vertexAttribDivisorANGLE(a,0)}return m.count}
 batch(shape,list){if(!list.length)return;let g=this.gl,count=this.prepare(shape),keys=['m0','m1','m2','m3','mat'];if(this.inst){let length=list.length*20;if(this.instanceData.length<length)this.instanceData=new Float32Array(length*2);let arr=this.instanceData.subarray(0,length);for(let i=0;i<list.length;i++){let d=list[i],o=i*20;arr.set(d.m,o);arr[o+16]=d.c[0];arr[o+17]=d.c[1];arr[o+18]=d.c[2];arr[o+19]=d.glow;}g.bindBuffer(g.ARRAY_BUFFER,this.ib);g.bufferData(g.ARRAY_BUFFER,arr,g.STREAM_DRAW);for(let i=0;i<5;i++){let a=this.a[keys[i]];g.enableVertexAttribArray(a);g.vertexAttribPointer(a,4,g.FLOAT,false,80,i*16);this.inst.vertexAttribDivisorANGLE(a,1)}this.inst.drawArraysInstancedANGLE(g.TRIANGLES,0,count,list.length)}else{for(let k of keys)g.disableVertexAttribArray(this.a[k]);for(let d of list){for(let i=0;i<4;i++)g.vertexAttrib4fv(this.a[keys[i]],d.m.subarray(i*4,i*4+4));g.vertexAttrib4fv(this.a.mat,[...d.c,d.glow]);g.drawArrays(g.TRIANGLES,0,count)}}}
 frame(cameras,fog=[.045,.072,.108],accent=[.16,.77,1],quality=1){let g=this.gl,[w,h]=this.resize(quality);this.lastCameraCount=cameras.length;g.useProgram(this.program);g.enable(g.SCISSOR_TEST);for(let i=0;i<cameras.length;i++){let cam=cameras[i],x=Math.floor(i*w/cameras.length),vw=Math.floor((i+1)*w/cameras.length)-x;g.viewport(x,0,vw,h);g.scissor(x,0,vw,h);g.clearColor(...fog,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniformMatrix4fv(this.u.vp,false,mul(perspective(cam.fov||Math.PI*.34,vw/h),look(cam.eye,cam.at)));g.uniform3fv(this.u.eye,cam.eye);g.uniform3fv(this.u.fog,fog);g.uniform3fv(this.u.accent,accent);g.uniform1f(this.u.opacity,1);g.depthMask(true);for(let [shape,list] of Object.entries(this.opaque))this.batch(shape,list);g.depthMask(false);let transparent=[...this.transparent].sort((a,b)=>Math.hypot(b.m[12]-cam.eye[0],b.m[13]-cam.eye[1],b.m[14]-cam.eye[2])-Math.hypot(a.m[12]-cam.eye[0],a.m[13]-cam.eye[1],a.m[14]-cam.eye[2]));for(let d of transparent){g.uniform1f(this.u.opacity,d.alpha);this.batch(d.shape,[d])}g.depthMask(true)}g.disable(g.SCISSOR_TEST)}
 metrics(){let opaqueItems=0,opaqueShapes=0,triangles=0;for(let [shape,list]of Object.entries(this.opaque)){opaqueItems+=list.length;opaqueShapes++;triangles+=list.length*(this.mesh[shape]?.count||0)/3}for(let d of this.transparent)triangles+=(this.mesh[d.shape]?.count||0)/3;let opaqueCalls=this.inst?opaqueShapes:opaqueItems,cameras=this.lastCameraCount||1;return {drawCalls:(opaqueCalls+this.transparent.length)*cameras,triangles:Math.round(triangles*cameras)}}
 dispose(){let g=this.gl;for(let m of Object.values(this.mesh))g.deleteBuffer(m.buf);g.deleteBuffer(this.ib);g.deleteProgram(this.program)}
}
// Perspective CPU rasterizer: same world, indexed 3D meshes and per-pixel z buffer.
// Used only if WebGL cannot be initialized. It intentionally renders at lower resolution.
class DepthRenderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('No hay un contexto gráfico disponible.');this.kind='CPU 3D';canvas.dataset.renderer='cpu-depth';this.mesh={};for(let [k,data] of Object.entries({cube:cube(),armor:rounded(),cyl:cylinder(12),sphere:sphere(5,8),ring:ring()})){let map=new Map(),verts=[],indices=[];for(let i=0;i<data.length;i+=6){let v=data.slice(i,i+6),key=v.map(n=>Math.round(n*10000)).join(',');let n=map.get(key);if(n===undefined){n=verts.length/6;map.set(key,n);verts.push(...v)}indices.push(n)}this.mesh[k]={v:new Float32Array(verts),i:indices,projected:new Float32Array(verts.length/6*7)}}this.reset()}
 reset(){this.opaque={};this.transparent=[]}
 draw(shape,m,c,glow=0,alpha=1){let d={shape,m,c,glow,alpha};if(alpha<1)this.transparent.push(d);else(this.opaque[shape]??=[]).push(d)}
 box(x,y,z,w,h,d,c,gl=0,ry=0,alpha=1,shape='cube'){this.draw(shape,pose(x,y,z,w,h,d,ry),c,gl,alpha)}
 frame(cameras,fog=[.045,.072,.108],accent=[.16,.77,1],quality=1){let c=this.canvas,w=Math.max(2,Math.min(Math.round(840*quality),Math.round(c.clientWidth*.88*quality))),h=Math.max(2,Math.round(w*c.clientHeight/Math.max(c.clientWidth,1)));if(h>480){w=Math.round(w*480/h);h=480}if(c.width!==w||c.height!==h||!this.img){c.width=w;c.height=h;this.img=this.ctx.createImageData(w,h);this.pix=new Uint32Array(this.img.data.buffer);this.depth=new Float32Array(w*h)}this.depth.fill(Infinity);let fcol=this.color(fog);this.pix.fill(fcol);for(let k=0;k<cameras.length;k++){let cam=cameras[k],left=Math.floor(k*w/cameras.length),right=Math.floor((k+1)*w/cameras.length),vw=right-left,vp=mul(perspective(cam.fov||Math.PI*.34,vw/h),look(cam.eye,cam.at));let bounds=[left,right,h];for(let list of Object.values(this.opaque))for(let d of list)this.drawMesh(d,vp,cam.eye,fog,accent,bounds);let trans=[...this.transparent].sort((a,b)=>Math.hypot(b.m[12]-cam.eye[0],b.m[13]-cam.eye[1],b.m[14]-cam.eye[2])-Math.hypot(a.m[12]-cam.eye[0],a.m[13]-cam.eye[1],a.m[14]-cam.eye[2]));for(let d of trans)this.drawMesh(d,vp,cam.eye,fog,accent,bounds)}this.ctx.putImageData(this.img,0,0)}
 color(c){return (255<<24)|(Math.round(clamp(c[2],0,1)*255)<<16)|(Math.round(clamp(c[1],0,1)*255)<<8)|Math.round(clamp(c[0],0,1)*255)}
 drawMesh(d,vp,eye,fog,accent,bounds){let {v,i,projected:verts}=this.mesh[d.shape],m=d.m,p=mul(vp,m),[l,r,h]=bounds,vw=r-l;let ex=eye[0]-m[12],ey=eye[1]-m[13],ez=eye[2]-m[14],ed=Math.hypot(ex,ey,ez)||1,haze=clamp((ed-16)/47,0,1);haze=haze*haze*(3-2*haze)*.91;let sx=1/Math.max(1e-6,m[0]**2+m[1]**2+m[2]**2),sy=1/Math.max(1e-6,m[4]**2+m[5]**2+m[6]**2),sz=1/Math.max(1e-6,m[8]**2+m[9]**2+m[10]**2);for(let j=0,k=0;j<v.length;j+=6,k+=7){let x=v[j],y=v[j+1],z=v[j+2],nx=v[j+3]*sx,ny=v[j+4]*sy,nz=v[j+5]*sz;verts[k]=p[0]*x+p[4]*y+p[8]*z+p[12];verts[k+1]=p[1]*x+p[5]*y+p[9]*z+p[13];verts[k+2]=p[2]*x+p[6]*y+p[10]*z+p[14];verts[k+3]=p[3]*x+p[7]*y+p[11]*z+p[15];let ax=m[0]*nx+m[4]*ny+m[8]*nz,ay=m[1]*nx+m[5]*ny+m[9]*nz,az=m[2]*nx+m[6]*ny+m[10]*nz,al=Math.hypot(ax,ay,az)||1;verts[k+4]=ax/al;verts[k+5]=ay/al;verts[k+6]=az/al}
 for(let j=0;j<i.length;j+=3){let a=i[j]*7,b=i[j+1]*7,c=i[j+2]*7;let nx=(verts[a+4]+verts[b+4]+verts[c+4])/3,ny=(verts[a+5]+verts[b+5]+verts[c+5])/3,nz=(verts[a+6]+verts[b+6]+verts[c+6])/3;let f=(nx*ex+ny*ey+nz*ez)/ed;if(f<-.14&&d.alpha===1)continue;let light=d.glow<-.5?1:.34+.88*Math.max(0,-.43*nx+.84*ny+.29*nz)+.30*Math.max(0,.74*nx+.32*ny-.59*nz)+Math.max(0,d.glow)*1.25;let rim=d.glow<-.5?0:Math.pow(1-clamp(f,0,1),2.7)*.14;let col=this.color(d.c.map((v,k)=>Math.pow(Math.max(0,(v*light+accent[k]*rim)*(1-haze)+fog[k]*haze),.89)));let poly=[];for(let o of [a,b,c])poly.push([verts[o],verts[o+1],verts[o+2],verts[o+3]]);if(poly.every(q=>q[3]<.08))continue;if(poly.every(q=>q[0]<-q[3])||poly.every(q=>q[0]>q[3])||poly.every(q=>q[1]<-q[3])||poly.every(q=>q[1]>q[3]))continue;if(poly.some(q=>q[3]<.08)){let next=[];for(let k=0;k<poly.length;k++){let u=poly[k],v=poly[(k+1)%poly.length];if(u[3]>=.08)next.push(u);if((u[3]>=.08)!==(v[3]>=.08)){let t=(.08-u[3])/(v[3]-u[3]);next.push(u.map((x,n)=>x+(v[n]-x)*t))}}poly=next}poly=poly.map(q=>[l+(q[0]/q[3]+1)*vw*.5,(1-q[1]/q[3])*h*.5,q[2]/q[3]]);for(let k=1;k<poly.length-1;k++)this.triangle(poly[0],poly[k],poly[k+1],col,d.alpha,bounds)} }
 triangle(a,b,c,color,alpha,bounds){let [left,right,height]=bounds,w=this.canvas.width,minX=Math.max(left,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(right-1,Math.ceil(Math.max(a[0],b[0],c[0]))),minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));if(minX>maxX||minY>maxY)return;let dx1=b[0]-a[0],dy1=b[1]-a[1],dx2=c[0]-a[0],dy2=c[1]-a[1],den=dx1*dy2-dy1*dx2;if(Math.abs(den)<.003)return;let ux=dy2/den,uy=-dx2/den,vx=-dy1/den,vy=dx1/den,za=b[2]-a[2],zb=c[2]-a[2],depth=this.depth,pix=this.pix,rr=color&255,gg=(color>>>8)&255,bb=(color>>>16)&255;for(let y=minY;y<=maxY;y++){let u=(minX+.5-a[0])*ux+(y+.5-a[1])*uy,v=(minX+.5-a[0])*vx+(y+.5-a[1])*vy,idx=y*w+minX;for(let x=minX;x<=maxX;x++,idx++,u+=ux,v+=vx){if(u<-.0001||v<-.0001||u+v>1.0001)continue;let z=a[2]+u*za+v*zb;if(z>=depth[idx]||z< -1||z>1)continue;if(alpha===1){depth[idx]=z;pix[idx]=color}else{let old=pix[idx],r=Math.round(rr*alpha+(old&255)*(1-alpha)),g=Math.round(gg*alpha+((old>>>8)&255)*(1-alpha)),b=Math.round(bb*alpha+((old>>>16)&255)*(1-alpha));pix[idx]=(255<<24)|(b<<16)|(g<<8)|r}}}}
 dispose(){}
}
const steel=[.28,.36,.43],black=[.058,.083,.115],gun=[.13,.18,.23],silver=[.48,.57,.64];
const HULL_DIMENSIONS={horizontal:[2.05,1.88],flipper:[1.85,2.35],cannon:[1.80,2.26],
  brawler:[1.74,1.94],missile:[1.86,2.10],rammer:[2.05,2.20]};
// Stylized competition robots. All geometry is original and purely for display.
export function robot(r,b,t,preview=false){
 const damage=b.damageStage||0;const m=b.m,c=b.hit>0?[1,.69,.47]:b.color||rgb(m.color),team=b.team||c,s=m.scale||1,black=[.055,.065,.08],steel=[.37,.44,.50],dark=[.12,.16,.19],light=[.65,.72,.77];
 const tilt=b.flip||0,root=mul(pose(b.x||0,(b.y||0)+.48*s,b.z||0,s,s,s,b.face||0),pose(0,0,0,1,1,1,0,tilt,b.roll||0));
 const part=(shape,x,y,z,w,h,d,col,gl=0,ry=0,rx=0,rz=0,parent=root)=>r.draw(shape,mul(parent,pose(x,y,z,w,h,d,ry,rx,rz)),col,gl);
 const box=(...args)=>part('armor',...args);
 const kind=m.kind;
 const [w,len]=HULL_DIMENSIONS[kind]||[1.85,1.88];
 // Ground shadow, tires, side armor, top panels, cosmetic status lamps.
 r.draw('cyl',pose(b.x||0,.018,b.z||0,2.5*s,.02,2.5*s),[.015,.02,.027],0,.42);
 for(let side of [-1,1])for(let end of [-1,1]){let x=side*(w/2-.08),z=end*len*.32;let wheel=mul(root,pose(x,-.10,z,1,1,1,0,b.wheel||0,Math.PI/2));part('cyl',0,0,0,.39,.34,.39,black,0,0,0,0,wheel);part('cyl',0,side*.18,0,.22,.055,.22,steel,0,0,0,0,wheel);for(let k=0;k<6;k++){let a=k*Math.PI/3;part('cube',Math.cos(a)*.31,0,Math.sin(a)*.31,.13,.35,.10,dark,0,0,0,0,wheel)}}
 box(0,-.12,0,w,.37,len,dark);box(0,.11,-.11,w*.87,.40,len*.80,c);box(0,.33,-.15,w*.64,.09,len*.57,damage>=2?dark:steel);if(damage<3)box(0,.40,-.20,w*.45,.06,len*.36,dark);else{box(0,.39,-.20,w*.36,.04,len*.29,[.15,.10,.08]);for(let j=0;j<4;j++)box(-.24+j*.15,.43,-.18,.04,.055,.34,j%2?c:black,0,0,0,.2);}for(let side of [-1,1]){box(side*w*.47,.02,-.02,.30,.44,len*.91,steel);if(damage>=2&&side===1)box(side*w*.46,.16,-.04,.21,.085,len*.44,steel,0,0,0,-.32);else box(side*w*.47,.21,-.05,.20,.075,len*.66,c);box(side*w*.33,.22,-len*.47,.26,.075,.045,team,1.2);box(side*w*.31,.22,len*.45,.20,.075,.045,[.95,.84,.64],.6);for(let j=0;j<4;j++)part('cube',side*w*.30,.39,-.61+j*.13,.28,.018,.045,dark);for(let j of [-1,1])part('cyl',side*w*.32,.36,j*len*.26,.075,.028,.075,light)}
 for(let j=0;j<3;j++)part('cube',-.35+j*.33,.40,-.06,.16,.02,.46,kind==='horizontal'?[.24,.24,.32]:c,0,0,0,-.12);
 const spin = b.spinAngle ?? t * 5;
 const active = Math.max(0, Math.min(1, b.active || 0));
 const charge = Math.max(0, Math.min(1, b.charge || 0));
 const press = b.actionHeld ? charge : 0;
 const stroke = active > 0 ? Math.sin(active * Math.PI / 2) : press * .32;
 const lamp = active > .14 ? 1.35 : press * .5;
 if (lamp > .08) part('cube', 0, .435, -.2, .32, .055, .26, c, lamp);
 if(kind==='cannon'){
  box(0,.29,-.29,w*.68,.41,len*.48,dark);
  const recoil = stroke * .42;
  box(0,.54 + press * .075,.02 - recoil,w*.34,.22,len*.77,c,0,0,-.09 - press * .12);
  box(0,.52 + press * .06,.84 - recoil,w*.39,.27,.32,steel, lamp);
  if (active > .38) part('sphere',0,.54,1.04 - recoil,.22,.23,.37,c,1.8);
 }else if(kind==='brawler'&&m.id!=='brasa'){
  const arm=.54 + stroke * .38;
  for(const side of [-1,1]){
   box(side*w*.37,.17 + stroke * .22,len*.34 + stroke * .24,.30,.29,arm,steel,0,side*(.14 + stroke * .68),-stroke * .55);
   box(side*w*.40,.25,-.39,.27,.22,.64,c,0,-side*.17);
  }
 }else if(kind==='missile'){
  box(0,.28,-.16,.84,.47,1.06,dark);
  box(0,.54,-.15,.62,.16,.89,c);
  part('cyl',0,.73 + stroke * .48,-.15,.34,.29,.34,steel,lamp);
  if (active > .18) part('ring',0,.35 + stroke * .32,-.15,.89,.16,.89,c,1.2,0,0,0,root);
  for(const side of [-1,1])box(side*.61,.28,.06,.28,.18,1.14,c,0,side*.22);
 }else if(kind==='rammer'){
  for(const side of [-1,1])box(side*w*.44,-.10,0,.35,.31,len*.89,black);
  box(0,.16,len*.50 + stroke * .27,w*.83,.42,.28,steel);
  box(0,.12,len*.64 + stroke * .63,w*.56,.31,.34,dark);
  if (stroke > .06) part('cyl',0,.15,len*.6,.23,.14,.22,c,lamp,0,Math.PI / 2);
 }
 if(kind==='flipper'){
  let flap=mul(root,pose(0,.27,-.66,1,1,1,0,-.13-stroke*1.20));box(0,.03,.83,w*.88,.16,1.64,c,0,0,0,0,flap);box(0,-.01,1.60,w*.96,.085,.25,light,0,0,0,0,flap);for(let side of [-1,1])box(side*w*.37,.13,.86,.15,.085,1.25,dark,0,0,0,0,flap);
 }else if(kind==='drum'){
  let rotor=mul(root,pose(0,.12,len*.48,1,1,1,0,spin,Math.PI/2));part('cyl',0,0,0,.42,w*.74,.42,c,0,0,0,0,rotor);for(let k=0;k<4;k++){let a=k*Math.PI/2;part('armor',Math.cos(a)*.37,0,Math.sin(a)*.37,.24,w*.65,.21,light,0,0,0,0,rotor)}for(let side of [-1,1])box(side*w*.43,.13,len*.49,.23,.50,.48,steel);
 }else if(kind==='vertical'){
  let disc=mul(root,pose(0,.38,len*.40,1,1,1,0,spin,Math.PI/2));part('cyl',0,0,0,.67,.20,.67,dark,0,0,0,0,disc);part('cyl',0,0,0,.55,.25,.55,c,0,0,0,0,disc);for(let k=0;k<6;k++){let a=k*Math.PI/3;part('armor',Math.cos(a)*.58,0,Math.sin(a)*.58,.25,.29,.21,light,0,0,0,0,disc)}for(let side of [-1,1])box(side*.43,.16,len*.38,.25,.45,.64,steel);
 }else if(kind==='horizontal'){
  let rotor=mul(root,pose(0,.17,len*.56,1,1,1,spin));part('armor',0,0,0,2.55,.16,.32,steel,0,0,0,0,rotor);part('armor',0,.08,0,.52,.18,.52,c,0,0,0,0,rotor);for(let side of [-1,1])part('armor',side*1.14,0,0,.27,.25,.58,dark,0,0,0,0,rotor);
 }
 if (m.id === 'sombra') {
  for (const side of [-1, 1]) {
   part('armor',side*.68,.67,-.42,.29,.62,.27,[.18,.05,.045],.25,0,-.18,-side*.32);
   part('armor',side*.79,.99,-.47,.16,.29,.19,[1,.33,.14],.6,0,-.19,-side*.31);
  }
  part('ring',0,.54,-.12,.59,.31,.59,[1,.31,.12],1.15);
  part('cyl',0,.54,-.12,.29,.14,.29,[.95,.44,.13],1.4);
 }
 if(m.id==='brasa'){
  part('ring',-.52,.52,-.08,1.52,.58,1.52,c,.25,0,.3,Math.PI*.5);
  part('cyl',-.52,.52,-.08,.38,.24,.38,light,0,0,0,Math.PI*.5);
  const arm = mul(root, pose(.57,.26,-.17,1,1,1,.25-stroke*1.2,-stroke*.23));
  box(.10,0,.59,.25,.38,1.31,steel,0,.28,0,0,arm);
  box(.28,-.03,1.08,.40,.26,.29,c,lamp,.4,0,0,arm);
 }
 if(m.id==='cefiro'){
  box(0,.48,-.52,.55,.36,1.21,c,0,0,-.18);
  part('armor',0,.77,-.8,.32,.35,.38,light,0,0,-.2);
  for(const side of [-1,1]){
   const blade = mul(root, pose(side*.51,.28,-.08,1,1,1,side*.24,-stroke*.92));
   box(0,0,.60,.23,.15,1.25,light,0,0,0,0,blade);
   box(side*.71,.21,-.41,.22,.09,.92,c,0,-side*.29);
  }
 }
 if(preview){
  for(const side of [-1,1]){
   box(side*w*.42,.235,-.05,.07,.025,len*.50,light);
   part('cyl',side*w*.32,.395,-len*.31,.093,.038,.093,steel);
  }
 }
 if(m.id==='sombra'){
  for(const side of [-1,1]){
   part('armor',side*.54,.6,-.54,.26,.71,.31,dark,0,0,0,side*.46);
   part('ring',side*.7,.49,-.19,.47,.20,.47,[1,.35,.13],.8);
  }
  box(0,.35,.58,.67,.11,.10,[1,.32,.11],.9);
 }
 if(damage>0){for(let i=0;i<damage*3;i++){let x=-.55+(i%4)*.31,z=-.47+Math.floor(i/4)*.3;part('cube',x,.385,z,.035,.027,.22+(i%3)*.08,black,0,.48+i*.18);if(i%2===0)part('cube',x+.04,.39,z,.025,.025,.16,[.72,.73,.70],0,.48+i*.18)}if(damage>=2)box(-w*.39,.35,-.15,.19,.08,.33,[.09,.065,.05],0,.3,.2,-.2);if(damage===3){let glow=.3+.7*Math.max(0,Math.sin(t*12));box(.14,.45,-.16,.10,.04,.10,[1,.33,.07],glow*1.8);}}
}
export function arenaGeometry(r,a){let accent=a.accent,metal=[.20,.26,.32],dark=[.075,.105,.14],edge=[.30,.37,.43];r.box(0,-.47,0,25,.75,21,a.floor);for(let x=-9;x<=9;x+=2)for(let z=-7;z<=7;z+=2){let f=1+((x+z)%4===0?.1:-.045);r.box(x,-.075,z,1.96,.14,1.96,a.floor.map(v=>v*f));if((x+z)%6===0){r.box(x,-.003,z,.74,.012,.045,edge);r.box(x+.32,-.002,z,.06,.014,.26,edge)}}for(let x of [-10.15,10.15]){r.box(x,.18,0,.5,.52,16.9,metal);r.box(x,.46,0,.085,.065,16.5,accent,.75);r.box(x,-.03,0,.24,.05,16.6,edge)}for(let z of [-8.2,8.2]){r.box(0,.18,z,20.9,.52,.5,metal);r.box(0,.46,z,20.8,.065,.085,accent,.75)}for(let x of [-10.3,10.3])for(let z of [-8.35,8.35]){r.box(x,.85,z,.75,1.7,.75,metal,0,0,1,'armor');r.box(x,1.72,z,.6,.14,.6,accent,1)}
 for(let z of [-8.55,8.55]){for(let x=-10;x<=10;x+=2.5){r.box(x,1.05,z,.12,1.7,.12,metal);r.box(x,1.84,z,.32,.09,.28,accent,.4)}r.box(0,1.86,z,20.6,.085,.085,metal)}for(let x of [-10.48,10.48]){for(let z=-8;z<=8;z+=2.5)r.box(x,1.05,z,.12,1.7,.12,metal);r.box(x,1.86,0,.085,.085,16.7,metal)}
 for(let [x,z,w,d] of a.obstacles){r.box(x,.74,z,w,1.48,d,dark,0,0,1,'armor');r.box(x,1.46,z,w+.12,.18,d+.12,metal,0,0,1,'armor');r.box(x,1.57,z,w*.83,.04,d*.80,edge);for(let k of [-1,1]){r.box(x,.96,z+k*(d*.5+.015),w*.82,.12,.035,accent,.65);r.box(x+k*(w*.5+.015),.96,z,.035,.12,d*.82,accent,.65);for(let j of [-.27,.27])r.box(x+j*w,.34,z+k*d*.5,.12,.56,.05,edge)}}
 // Platform surroundings: layered gantries and columns sit outside the combat boundary.
 for(let i=0;i<8;i++){let x=-21+i*6;for(let side of [-1,1]){let z=side*15;let h=5+(i%3)*1.5;r.box(x,-.75,z,5.5,1.4,5,dark);r.box(x,h/2-.2,z,1.15,h,1.4,metal);r.box(x,h-.2,z,2.1,.45,2.1,edge);r.box(x,h-.48,z+side*-.75,.8,.13,.05,accent,.7);r.box(x,2.5,z+side*-1.1,3.3,.12,.10,edge)}}for(let side of [-1,1]){r.box(0,6,side*15,47,.55,.9,metal);r.box(side*19,5.7,0,.8,.5,31,metal);for(let i=0;i<5;i++){let z=-12+i*6;r.box(side*19,2.65,z,1,5.8,1.25,dark);r.box(side*18.4,3.7,z,.08,1.3,.22,accent,.7)}}for(let i=0;i<16;i++){let x=-9.5+i*1.25;for(let z of [-7.7,7.7])r.box(x,.012,z,.34,.035,.17,accent,.38)}for(let i=0;i<9;i++){let x=-8+i*2;for(let z of [-10,10])r.box(x,.07,z,.8,.09,.13,accent,.7)}
 r.draw('ring',pose(0,.02,0,4.0,.21,4.0),edge,.15);r.draw('ring',pose(0,.024,0,6.4,.12,6.4),accent,.18);
}
// A hangar preview only requests frames while it is visible and animation is wanted.
export function heroPreview(canvas,m){
 let r;try{r=new Renderer(canvas)}catch{return null}
 let raf=0,dead=false,lastDraw=0,lastTick=0,t=0,frames=0;
 let yaw = .66, pitch = .46, drag, manual = false;
 const listeners = new AbortController();
 const listen = { signal: listeners.signal };
 canvas.setAttribute('tabindex', '0');
 canvas.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown Home');
 canvas.classList.add('orbit-preview');
 const bounds=canvas.getBoundingClientRect();let visible=bounds.bottom>0&&bounds.top<innerHeight;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const reduced=()=>media.matches||document.documentElement.classList.contains('reduce-motion')||document.body.classList.contains('reduce-motion');
 const draw=()=>{
  if(dead||!visible||document.hidden||canvas.clientWidth<=1||canvas.clientHeight<=1)return;
  r.reset();
  const c=rgb(m.color);
  r.box(0,-.17,0,4.12,.23,4.12,[.10,.115,.135],0,0,1,'cyl');
  r.draw('ring',pose(0,-.046,0,4.0,.09,4.0),[.26,.29,.31],.06);
  robot(r,{m,x:0,z:0,face:0,color:c,team:c,spinAngle:t*2.4,
   active: Math.max(0, Math.sin(t * 2.2)) ** 4, actionHeld: t > 0, charge: Math.min(1, Math.max(0, Math.sin(t * 2.2))) },t,true);
  const aspect = canvas.clientWidth / canvas.clientHeight;
  const radius = 7.25 / Math.min(1, Math.max(.45, aspect / 1.27));
  const azimuth = yaw + (manual ? 0 : t * .24);
  const eye = [Math.sin(azimuth) * radius * Math.cos(pitch), .47 + Math.sin(pitch) * radius,
    Math.cos(azimuth) * radius * Math.cos(pitch)];
  canvas.dataset.orbitYaw = yaw.toFixed(3);
  r.frame([{eye,at:[0,.47,0],fov:.74}],[.04,.047,.057],[.44,.38,.30],.85);
  frames++;
 };
 const cancel=()=>{cancelAnimationFrame(raf);raf=0;lastTick=0;lastDraw=0};
 const animate=ts=>{raf=0;if(dead||!visible||document.hidden||reduced())return;if(lastTick)t+=Math.min(.1,(ts-lastTick)/1000);lastTick=ts;if(!lastDraw||ts-lastDraw>=48){lastDraw=ts;draw()}raf=requestAnimationFrame(animate)};
 const sync=()=>{if(dead)return;if(!visible||document.hidden){cancel();return}if(reduced()){cancel();draw();return}if(!raf)raf=requestAnimationFrame(animate)};
 const orbit = (horizontal, vertical) => {
  manual = true;
  yaw += horizontal;
  pitch = Math.max(.18, Math.min(1.22, pitch + vertical));
  if (reduced()) draw();
 };
 canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('orbit-dragging');
 }, listen);
 canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  orbit((drag.x - event.clientX) * .012, (event.clientY - drag.y) * .009);
  drag.x = event.clientX;
  drag.y = event.clientY;
 }, listen);
 const release = event => {
  if (drag?.id !== event.pointerId) return;
  drag = undefined;
  canvas.classList.remove('orbit-dragging');
 };
 for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, release, listen);
 canvas.addEventListener('keydown', event => {
  const step = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, .13], ArrowDown: [0, -.13] }[event.key];
  if (step) orbit(...step);
  else if (event.key === 'Home') { yaw = .66; pitch = .46; orbit(0, 0); }
  else return;
  event.preventDefault();
 }, listen);
 const intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()}):null;intersection?.observe(canvas);
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(visible&&!document.hidden&&reduced())draw()}):null;resize?.observe(canvas);
 const mutation=new MutationObserver(sync);mutation.observe(document.documentElement,{attributes:true,attributeFilter:['class']});mutation.observe(document.body,{attributes:true,attributeFilter:['class']});
 const scrollFallback=()=>{const box=canvas.getBoundingClientRect();visible=box.bottom>0&&box.top<innerHeight;sync()};
 if(!intersection)window.addEventListener('scroll',scrollFallback,{passive:true});
 document.addEventListener('visibilitychange',sync);media.addEventListener?.('change',sync);sync();
 return {kind:r.kind,get running(){return !!raf},get frames(){return frames},dispose(){if(dead)return;dead=true;cancel();listeners.abort();intersection?.disconnect();resize?.disconnect();mutation.disconnect();document.removeEventListener('visibilitychange',sync);media.removeEventListener?.('change',sync);window.removeEventListener('scroll',scrollFallback);r.dispose()}};
}
