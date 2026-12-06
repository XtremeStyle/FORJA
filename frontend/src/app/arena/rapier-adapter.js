import * as RAPIER from '@dimforge/rapier3d';

const HALF_HEIGHT = 0.38;
const BODY_HALF_EXTENTS = { x: 0.88, y: HALF_HEIGHT, z: 0.92 };

/** Optional fixed-step rigid-body adapter for the existing arcade rules. */
export async function createRapierAdapter(arena) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 60;
  const bodies = new Map();
  const fixed = RAPIER.RigidBodyDesc.fixed();
  world.createCollider(RAPIER.ColliderDesc.cuboid(11, 0.5, 9), world.createRigidBody(fixed.setTranslation(0, -0.5, 0)));
  for (const [x, z, w, d] of [[0, -9.5, 11, 0.5], [0, 9.5, 11, 0.5], [-10.5, 0, 0.5, 9], [10.5, 0, 0.5, 9]]) {
    world.createCollider(RAPIER.ColliderDesc.cuboid(w, 1.2, d), world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, 1.2, z)));
  }
  for (const [x, z, w, d] of arena.obstacles || []) {
    world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, 1, d / 2), world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, 1, z)));
  }
  function bodyFor(bot) {
    let body = bodies.get(bot.i);
    if (!body) {
      const desc = RAPIER.RigidBodyDesc.dynamic().setCanSleep(false).setCcdEnabled(true)
        .setLinearDamping(1.15).setAngularDamping(8).enabledRotations(false, true, false);
      body = world.createRigidBody(desc);
      world.createCollider(RAPIER.ColliderDesc.cuboid(BODY_HALF_EXTENTS.x, BODY_HALF_EXTENTS.y, BODY_HALF_EXTENTS.z)
        .setFriction(0.75).setRestitution(0.12), body);
      bodies.set(bot.i, body);
    }
    return body;
  }
  function setPose(bot) {
    const body = bodyFor(bot);
    body.setTranslation({ x: bot.x, y: bot.y + HALF_HEIGHT, z: bot.z }, true);
    body.setRotation({ x: 0, y: Math.sin(bot.face / 2), z: 0, w: Math.cos(bot.face / 2) }, true);
    body.setLinvel({ x: bot.vx, y: bot.vy, z: bot.vz }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
  return {
    reset(bots) { for (const bot of bots) { bot.y = 0; bot.vy = bot.vx = bot.vz = 0; setPose(bot); } },
    drive(bot, vx, vz, gain) {
      const body = bodyFor(bot), velocity = body.linvel();
      body.setLinvel({ x: velocity.x + (vx - velocity.x) * gain, y: velocity.y, z: velocity.z + (vz - velocity.z) * gain }, true);
      body.setRotation({ x: 0, y: Math.sin(bot.face / 2), z: 0, w: Math.cos(bot.face / 2) }, true);
    },
    step() { world.step(); },
    sync(bots) {
      for (const bot of bots) {
        const body = bodyFor(bot), p = body.translation(), v = body.linvel();
        bot.x = p.x; bot.y = Math.max(0, p.y - HALF_HEIGHT); bot.z = p.z;
        bot.vx = v.x; bot.vy = v.y; bot.vz = v.z;
      }
    },
    reconcile(bots) { for (const bot of bots) setPose(bot); },
    dispose() { world.free(); bodies.clear(); },
  };
}
