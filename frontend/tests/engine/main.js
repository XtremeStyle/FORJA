
const params = new URLSearchParams(location.search);
const renderer = params.get('renderer') || 'playcanvas';
const physics = params.get('physics') || 'rapier';
const repetitions = Math.max(60, Number(params.get('seconds') || 60));
const warmupSeconds = Math.max(15, Number(params.get('warmup') || 15));
const canvas = document.querySelector('#arena');
const hud = document.querySelector('#hud');
const loading = document.querySelector('#loading');
const fixedDt = 1 / 60;
const robotCount = 2;
const staticBumpers = 28;
let draw;
let disposeRenderer;
let rendererStats = () => null;
let step;
let bodies;

function material(color, metalness = .65, roughness = .32) {
  return { color, metalness, roughness };
}

async function setupRapier(RAPIER) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = fixedDt;
  const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -.22, 0));
  world.createCollider(RAPIER.ColliderDesc.cuboid(18, .2, 18).setFriction(.8), ground);
  const walls = [[0,1,-17,18,1,.25],[0,1,17,18,1,.25],[-17,1,0,.25,1,18],[17,1,0,.25,1,18]];
  for (const [x,y,z,hx,hy,hz] of walls) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,y,z));
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setFriction(.6), body);
  }
  for (let i=0;i<staticBumpers;i++) {
    const angle = i / staticBumpers * Math.PI * 2;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(Math.cos(angle)*11,.5,Math.sin(angle)*11));
    world.createCollider(RAPIER.ColliderDesc.ball(.42).setRestitution(.55).setFriction(.5), body);
  }
  bodies = [];
  for (let i=0;i<robotCount;i++) {
    const x = i ? 4 : -4;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,.8,0).setLinearDamping(.12).setAngularDamping(.4).setCcdEnabled(true));
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.05,.38,.8).setDensity(8).setFriction(.7).setRestitution(.18),body);
    bodies.push(body);
  }
  step = (t) => {
    if (Math.floor(t*2) % 8 === 0 && Math.abs((t*2)%8) < .02) {
      bodies[0].applyImpulse({x:34,y:7,z:0},true);
      bodies[1].applyImpulse({x:-34,y:5,z:0},true);
    }
    world.step();
    return bodies.map(b=>({p:b.translation(),r:b.rotation()}));
  };
  return () => world.free();
}

function setupThree(THREE) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#090d12');
  const camera = new THREE.PerspectiveCamera(42, innerWidth/innerHeight,.1,100); camera.position.set(20,19,24); camera.lookAt(0,0,0);
  const gl = new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}); gl.setPixelRatio(Math.min(devicePixelRatio,1.5)); gl.setSize(innerWidth,innerHeight,false); gl.shadowMap.enabled=false;
  scene.add(new THREE.HemisphereLight('#b9d2e2','#202833',2));
  const key = new THREE.DirectionalLight('#fff0d6',3.2);key.position.set(-8,14,7);scene.add(key);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(36,.4,36),new THREE.MeshStandardMaterial(material('#29333b')));floor.position.y=-.22;scene.add(floor);
  const bumperGeometry = new THREE.SphereGeometry(.42,12,8), bumperMaterial = new THREE.MeshStandardMaterial(material('#7c8a8f'));
  for(let i=0;i<staticBumpers;i++){const a=i/staticBumpers*Math.PI*2;const m=new THREE.Mesh(bumperGeometry,bumperMaterial);m.position.set(Math.cos(a)*11,.5,Math.sin(a)*11);scene.add(m)}
  const robotMaterials=[new THREE.MeshStandardMaterial(material('#d9853d',.8,.24)),new THREE.MeshStandardMaterial(material('#5c9f9a',.8,.24))];
  const robots=bodies.map((_,i)=>{const g=new THREE.Group();const shell=new THREE.Mesh(new THREE.BoxGeometry(2.1,.76,1.6),robotMaterials[i]);g.add(shell);const turret=new THREE.Mesh(new THREE.BoxGeometry(.65,.18,.6),new THREE.MeshStandardMaterial(material('#cbd1ce',.9,.2)));turret.position.y=.47;g.add(turret);scene.add(g);return g});
  draw = (poses)=>{poses.forEach((p,i)=>{robots[i].position.set(p.p.x,p.p.y,p.p.z);robots[i].quaternion.set(p.r.x,p.r.y,p.r.z,p.r.w)});gl.render(scene,camera)};
  rendererStats=()=>({drawCalls:gl.info.render.calls,triangles:gl.info.render.triangles});
  const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();gl.setPixelRatio(Math.min(devicePixelRatio,1.5));gl.setSize(innerWidth,innerHeight,false)};window.addEventListener('resize',resize);
  disposeRenderer=()=>{window.removeEventListener('resize',resize);scene.traverse(o=>{o.geometry?.dispose?.();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose?.()});gl.dispose()};
}

async function setupPlayCanvas(pc) {
  const device = await pc.createGraphicsDevice(canvas,{deviceTypes:[pc.DEVICETYPE_WEBGL2],antialias:false,powerPreference:'high-performance'});
  const options = new pc.AppOptions();options.graphicsDevice=device;options.componentSystems=[pc.RenderComponentSystem,pc.CameraComponentSystem,pc.LightComponentSystem];options.elementInput=new pc.ElementInput(canvas);
  const app = new pc.AppBase(canvas);app.init(options);
  app.setCanvasFillMode(pc.FILLMODE_NONE);app.setCanvasResolution(pc.RESOLUTION_AUTO);
  const camera = new pc.Entity('Camera');camera.addComponent('camera',{clearColor:new pc.Color(.035,.05,.07),fov:42,nearClip:.1,farClip:100});camera.setPosition(20,19,24);camera.lookAt(0,0,0);app.root.addChild(camera);
  const light = new pc.Entity('Key');light.addComponent('light',{type:'directional',color:new pc.Color(1,.88,.72),intensity:2.7});light.setEulerAngles(45,35,0);app.root.addChild(light);
  const fill = new pc.Entity('Fill');fill.addComponent('light',{type:'directional',color:new pc.Color(.55,.68,.8),intensity:1.1});fill.setEulerAngles(25,-145,0);app.root.addChild(fill);
  const addBox=(name,x,y,z,sx,sy,sz,color,metalness=.65)=>{const e=new pc.Entity(name);e.addComponent('render',{type:'box'});e.setPosition(x,y,z);e.setLocalScale(sx,sy,sz);const m=new pc.StandardMaterial();m.diffuse=new pc.Color(color[0],color[1],color[2]);m.metalness=metalness;m.gloss=50;m.update();e.render.material=m;app.root.addChild(e);return e};
  addBox('Arena floor',0,-.22,0,36,.4,36,[.16,.2,.23]);
  for(let i=0;i<staticBumpers;i++){const a=i/staticBumpers*Math.PI*2;const e=new pc.Entity('Bumper');e.addComponent('render',{type:'sphere'});e.setPosition(Math.cos(a)*11,.5,Math.sin(a)*11);e.setLocalScale(.84,.84,.84);const m=new pc.StandardMaterial();m.diffuse=new pc.Color(.48,.55,.57);m.metalness=.7;m.gloss=55;m.update();e.render.material=m;app.root.addChild(e)}
  const robotColors=[[.82,.38,.13],[.16,.5,.47]];
  const robots=bodies.map((_,i)=>{const base=addBox(`Robot ${i}`,0,0,0,2.1,.76,1.6,robotColors[i],.82);const crown=addBox(`Crown ${i}`,0,0,0,.65,.18,.6,[.78,.82,.8],.9);base.addChild(crown);crown.setLocalPosition(0,.47,0);return base});
  draw=(poses)=>{poses.forEach((p,i)=>{robots[i].setPosition(p.p.x,p.p.y,p.p.z);robots[i].setRotation(new pc.Quat(p.r.x,p.r.y,p.r.z,p.r.w))});app.render()};
  rendererStats=()=>({drawCalls:app.stats.drawCalls.total || null,triangles:app.stats.frame.triangles || null});
  disposeRenderer=()=>app.destroy();
}

async function setupBabylon(BABYLON, HavokPhysics) {
  const engine = new BABYLON.Engine(canvas, true, { antialias: false, preserveDrawingBuffer: false, disableWebGL2Support: false, powerPreference: 'high-performance' });
  const scene = new BABYLON.Scene(engine);
  const instrumentation = new BABYLON.SceneInstrumentation(scene);
  scene.clearColor = new BABYLON.Color4(.035, .05, .07, 1);
  const camera = new BABYLON.ArcRotateCamera('Camera', -Math.PI / 4, Math.PI / 3.1, 34, BABYLON.Vector3.Zero(), scene);
  camera.fov = 42 * Math.PI / 180;
  camera.detachControl();
  const key = new BABYLON.DirectionalLight('Key', new BABYLON.Vector3(.45, -1, -.35), scene);
  key.intensity = 2.7;
  const fill = new BABYLON.HemisphericLight('Fill', new BABYLON.Vector3(0, 1, 0), scene);
  fill.intensity = 1.1;
  const makeMaterial = (name, color, metallic = .65, roughness = .32) => {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = BABYLON.Color3.FromHexString(color);
    m.metallic = metallic;
    m.roughness = roughness;
    return m;
  };
  const ground = BABYLON.MeshBuilder.CreateBox('Arena floor', { width: 36, height: .4, depth: 36 }, scene);
  ground.position.y = -.22;
  ground.material = makeMaterial('Floor', '#29333b');
  const havok = await HavokPhysics();
  const plugin = new BABYLON.HavokPlugin(true, havok);
  scene.enablePhysics(new BABYLON.Vector3(0, -9.81, 0), plugin);
  const physics = scene.getPhysicsEngine();
  physics.setTimeStep(fixedDt);
  const aggregates = [];
  const addAggregate = (mesh, shape, options) => {
    const aggregate = new BABYLON.PhysicsAggregate(mesh, shape, options, scene);
    aggregates.push(aggregate);
    return aggregate;
  };
  addAggregate(ground, BABYLON.PhysicsShapeType.BOX, { mass: 0, friction: .8 });
  for (const [x, z, sx, sy, sz] of [[0,-17,36,2,.5],[0,17,36,2,.5],[-17,0,.5,2,36],[17,0,.5,2,36]]) {
    const wall = BABYLON.MeshBuilder.CreateBox('Boundary', { width: sx, height: sy, depth: sz }, scene);
    wall.position.set(x, 1, z);
    wall.material = makeMaterial('Boundary', '#37434b');
    addAggregate(wall, BABYLON.PhysicsShapeType.BOX, { mass: 0, friction: .6 });
  }
  const bumperMaterial = makeMaterial('Bumper', '#7c8a8f');
  const bumperPhysics = [];
  for (let i = 0; i < staticBumpers; i++) {
    const a = i / staticBumpers * Math.PI * 2;
    const mesh = BABYLON.MeshBuilder.CreateSphere('Bumper', { diameter: .84, segments: 12 }, scene);
    mesh.position.set(Math.cos(a) * 11, .5, Math.sin(a) * 11);
    mesh.material = bumperMaterial;
    bumperPhysics.push(addAggregate(mesh, BABYLON.PhysicsShapeType.SPHERE, { mass: 0, restitution: .55, friction: .5 }));
  }
  const robotMats = [makeMaterial('ATLAS', '#d9853d', .8, .24), makeMaterial('LYNX', '#5c9f9a', .8, .24)];
  const robots = bodies.map((_, i) => {
    const mesh = BABYLON.MeshBuilder.CreateBox(`Robot ${i}`, { width: 2.1, height: .76, depth: 1.6 }, scene);
    mesh.position.set(i ? 4 : -4, .8, 0);
    mesh.rotationQuaternion = BABYLON.Quaternion.Identity();
    mesh.material = robotMats[i];
    const aggregate = addAggregate(mesh, BABYLON.PhysicsShapeType.BOX, { mass: 5, restitution: .18, friction: .7 });
    aggregate.body.setLinearDamping(.12);
    aggregate.body.setAngularDamping(.4);
    return aggregate;
  });
  const poses = () => robots.map(({ transformNode }) => ({
    p: { x: transformNode.position.x, y: transformNode.position.y, z: transformNode.position.z },
    r: { x: transformNode.rotationQuaternion.x, y: transformNode.rotationQuaternion.y, z: transformNode.rotationQuaternion.z, w: transformNode.rotationQuaternion.w },
  }));
  step = (t) => {
    if (Math.floor(t * 2) % 8 === 0 && Math.abs((t * 2) % 8) < .02) {
      robots[0].body.applyImpulse(new BABYLON.Vector3(34, 7, 0), robots[0].transformNode.getAbsolutePosition());
      robots[1].body.applyImpulse(new BABYLON.Vector3(-34, 5, 0), robots[1].transformNode.getAbsolutePosition());
    }
    const started = performance.now();
    plugin.executeStep(fixedDt, physics.getBodies());
    const elapsed = performance.now() - started;
    return { poses: poses(), physicsMs: elapsed };
  };
  draw = (robotPoses) => {
    robotPoses.forEach((p, i) => {
      robots[i].transformNode.position.set(p.p.x, p.p.y, p.p.z);
      robots[i].transformNode.rotationQuaternion.set(p.r.x, p.r.y, p.r.z, p.r.w);
    });
    scene.render();
  };
  rendererStats = () => ({ drawCalls: instrumentation.drawCallsCounter.current, meshes: scene.meshes.length });
  const resize = () => engine.resize();
  window.addEventListener('resize', resize);
  disposeRenderer = () => {
    window.removeEventListener('resize', resize);
    aggregates.forEach(a => a.dispose());
    instrumentation.dispose();
    scene.dispose();
    engine.dispose();
  };
}

async function setupAmmo() {
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=__AMMO_SCRIPT_URL__;script.onload=resolve;script.onerror=reject;document.head.append(script)});
  const Ammo=await globalThis.Ammo({locateFile:(file)=>new URL(`../../node_modules/ammojs-typed/ammo/${file}`,import.meta.url).href});
  const collisionConfig=new Ammo.btDefaultCollisionConfiguration();
  const dispatcher=new Ammo.btCollisionDispatcher(collisionConfig);
  const broadphase=new Ammo.btDbvtBroadphase();
  const solver=new Ammo.btSequentialImpulseConstraintSolver();
  const gravity=new Ammo.btVector3(0,-9.81,0);
  const world=new Ammo.btDiscreteDynamicsWorld(dispatcher,broadphase,solver,collisionConfig);world.setGravity(gravity);
  const retained=[];
  const addBody=(shape,x,y,z,mass)=>{const transform=new Ammo.btTransform();transform.setIdentity();const origin=new Ammo.btVector3(x,y,z);transform.setOrigin(origin);const motion=new Ammo.btDefaultMotionState(transform);const inertia=new Ammo.btVector3(0,0,0);if(mass)shape.calculateLocalInertia(mass,inertia);const info=new Ammo.btRigidBodyConstructionInfo(mass,motion,shape,inertia);const body=new Ammo.btRigidBody(info);world.addRigidBody(body);retained.push(shape,motion,body);Ammo.destroy(info);Ammo.destroy(inertia);Ammo.destroy(origin);Ammo.destroy(transform);return body};
  const makeBox=(x,y,z,hx,hy,hz,mass)=>{const halfExtents=new Ammo.btVector3(hx,hy,hz);const shape=new Ammo.btBoxShape(halfExtents);Ammo.destroy(halfExtents);return addBody(shape,x,y,z,mass)};
  makeBox(0,-.22,0,18,.2,18,0);for(const p of [[0,1,-17,18,1,.25],[0,1,17,18,1,.25],[-17,1,0,.25,1,18],[17,1,0,.25,1,18]])makeBox(...p,0);
  for(let i=0;i<staticBumpers;i++){const a=i/staticBumpers*Math.PI*2;addBody(new Ammo.btSphereShape(.42),Math.cos(a)*11,.5,Math.sin(a)*11,0)}
  bodies=[makeBox(-4,.8,0,1.05,.38,.8,5),makeBox(4,.8,0,1.05,.38,.8,5)];
  const transform=new Ammo.btTransform();
  const impulseA=new Ammo.btVector3(6.8,1.4,0),impulseB=new Ammo.btVector3(-6.8,1,0);
  step=(t)=>{if(Math.abs((t*2)%8)<.02){bodies[0].applyCentralImpulse(impulseA);bodies[1].applyCentralImpulse(impulseB)}world.stepSimulation(fixedDt,1,fixedDt);return bodies.map(b=>{b.getMotionState().getWorldTransform(transform);const p=transform.getOrigin(),r=transform.getRotation();return {p:{x:p.x(),y:p.y(),z:p.z()},r:{x:r.x(),y:r.y(),z:r.z(),w:r.w()}}})};
  return ()=>{for(let i=2;i<retained.length;i+=3)world.removeRigidBody(retained[i]);for(const o of [transform,impulseA,impulseB,gravity])Ammo.destroy(o);Ammo.destroy(world);for(let i=retained.length-1;i>=0;i--)Ammo.destroy(retained[i]);Ammo.destroy(solver);Ammo.destroy(broadphase);Ammo.destroy(dispatcher);Ammo.destroy(collisionConfig)};
}

async function main(){
  const valid = renderer === 'babylon' ? physics === 'havok' : ['three','playcanvas'].includes(renderer) && ['rapier','ammo'].includes(physics) && !(renderer === 'three' && physics === 'ammo');
  if (!valid) throw new Error('Unknown engine candidate');
  const initStart = performance.now();
  const [renderEngine, physicsEngine] = renderer === 'babylon'
    ? await Promise.all([import('@babylonjs/core'), import('@babylonjs/havok')])
    : await Promise.all([renderer === 'three' ? import('three') : import('playcanvas'), physics === 'rapier' ? import('@dimforge/rapier3d-compat') : Promise.resolve(null)]);
  let freePhysics;
  if (renderer === 'babylon') {
    bodies = Array.from({ length: robotCount }, () => ({}));
    await setupBabylon(renderEngine, physicsEngine.default);
    freePhysics = () => {};
  } else {
    if (physics === 'rapier') freePhysics = await setupRapier(physicsEngine.default);
    else freePhysics = await setupAmmo();
    if (renderer === 'three') setupThree(renderEngine);
    else await setupPlayCanvas(renderEngine);
  }
  const initMs = performance.now() - initStart;
  let simTime = 0, last = 0, frames = 0, acc = 0, frameSamples = [], physicsMs = 0;
  const start = performance.now();
  let measurementStart = null;
  let poses = renderer === 'babylon' ? [] : step(0);

  function finish(now) {
    frameSamples.sort((a, b) => a - b);
    const seconds = (now - measurementStart) / 1000;
    const gl = canvas.getContext('webgl2');
    const debugInfo = gl?.getExtension('WEBGL_debug_renderer_info');
    const report = {
      renderer, physics, seconds, warmupSeconds, initializationMs: initMs, frames,
      fps: frames / seconds,
      frameMsP50: frameSamples[Math.floor(frameSamples.length * .5)],
      frameMsP95: frameSamples[Math.floor(frameSamples.length * .95)],
      frameMsP99: frameSamples[Math.floor(frameSamples.length * .99)],
      physicsMsPerStep: physicsMs / Math.max(1, Math.round(simTime / fixedDt)),
      rendererStats: rendererStats(),
      jsHeapBytes: performance.memory?.usedJSHeapSize ?? null,
      simulatedSeconds: simTime,
      scene: { robots: robotCount, staticBumpers },
      webgl: gl ? 'WebGL2' : 'unknown',
      glVendor: debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : null,
      glRenderer: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : null,
      userAgent: navigator.userAgent,
    };
    let disposeError = null;
    try {
      disposeRenderer?.();
      freePhysics?.();
    } catch (error) {
      disposeError = error?.stack || String(error);
    }
    report.disposeError = disposeError;
    window.__BENCH_RESULT__ = report;
    hud.textContent = JSON.stringify(report, null, 2);
  }

  function frame(now) {
    if (!last) last = now;
    const delta = Math.min(.1, (now - last) / 1000);
    last = now;
    acc += delta;
    let substeps = 0;
    while (acc >= fixedDt && substeps < 6) {
      simTime += fixedDt;
      const mark = performance.now();
      const result = step(simTime);
      if (renderer === 'babylon') {
        poses = result.poses;
        physicsMs += result.physicsMs;
      } else {
        poses = result;
        physicsMs += performance.now() - mark;
      }
      acc -= fixedDt;
      substeps++;
    }
    draw(poses);
    if (now - start >= warmupSeconds * 1000 && !measurementStart) {
      measurementStart = now;
      frameSamples = [];
      frames = 0;
      physicsMs = 0;
      simTime = 0;
    }
    if (measurementStart) {
      frames++;
      frameSamples.push(delta * 1000);
    }
    if (measurementStart && now - measurementStart >= repetitions * 1000) {
      finish(now);
      return;
    }
    requestAnimationFrame(frame);
  }
  loading.textContent='Running benchmark…';requestAnimationFrame(frame);
}
main().catch(e=>{loading.id='err';loading.textContent=`${e.stack||e}`;window.__BENCH_ERROR__=e.stack||String(e)});
