import * as RAPIER from '@dimforge/rapier3d';

const HALF_HEIGHT = 0.38;
const BODY_HALF_EXTENTS = { x: 0.88, y: HALF_HEIGHT, z: 0.92 };

function multiply(a, b) {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function yawRotation(face) { return { x: 0, y: Math.sin(face / 2), z: 0, w: Math.cos(face / 2) }; }

function relativeTilt(rotation, face) {
  const yaw = yawRotation(face), relative = multiply({ x: -yaw.x, y: -yaw.y, z: -yaw.z, w: yaw.w }, rotation);
  return {
    pitch: Math.atan2(2 * (relative.w * relative.x + relative.y * relative.z), 1 - 2 * (relative.x ** 2 + relative.y ** 2)),
    roll: Math.atan2(2 * (relative.w * relative.z + relative.x * relative.y), 1 - 2 * (relative.y ** 2 + relative.z ** 2)),
  };
}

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
        .setLinearDamping(1.15).setAngularDamping(1.6).enabledRotations(true, true, true);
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
    body.setRotation(yawRotation(bot.face), true);
    body.setLinvel({ x: bot.vx, y: bot.vy, z: bot.vz }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
  return {
    reset(bots) { for (const bot of bots) { bot.y = 0; bot.vy = bot.vx = bot.vz = 0; setPose(bot); } },
    drive(bot, vx, vz, gain) {
      const body = bodyFor(bot), velocity = body.linvel();
      body.setLinvel({ x: velocity.x + (vx - velocity.x) * gain, y: velocity.y, z: velocity.z + (vz - velocity.z) * gain }, true);
      const pitch = bot.flip / 2, roll = bot.roll / 2;
      const tilt = { x: Math.sin(pitch) * Math.cos(roll), y: -Math.sin(pitch) * Math.sin(roll), z: Math.cos(pitch) * Math.sin(roll), w: Math.cos(pitch) * Math.cos(roll) };
      body.setRotation(multiply(yawRotation(bot.face), tilt), true);
    },
    tip(bot, dx, dz) {
      const body = bodyFor(bot), strength = bot.m.kind === 'flipper' ? 7.5 : 5.2;
      body.applyTorqueImpulse({ x: dz * strength, y: 0, z: -dx * strength }, true);
    },
    recover(bot) {
      const body = bodyFor(bot), tilt = relativeTilt(body.rotation(), bot.face), velocity = body.angvel();
      const localX = -tilt.pitch * 3.2, localZ = -tilt.roll * 3.2, c = Math.cos(bot.face), s = Math.sin(bot.face);
      body.setAngvel({ x: velocity.x + c * localX + s * localZ, y: velocity.y, z: velocity.z - s * localX + c * localZ }, true);
    },
    step() { world.step(); },
    sync(bots) {
      for (const bot of bots) {
        const body = bodyFor(bot), p = body.translation(), v = body.linvel();
        bot.x = p.x; bot.y = Math.max(0, p.y - HALF_HEIGHT); bot.z = p.z;
        bot.vx = v.x; bot.vy = v.y; bot.vz = v.z;
        const tilt = relativeTilt(body.rotation(), bot.face);
        bot.flip = Math.max(-Math.PI, Math.min(Math.PI, tilt.pitch));
        bot.roll = Math.max(-Math.PI, Math.min(Math.PI, tilt.roll));
      }
    },
    reconcile(bots) {
      for (const bot of bots) {
        const body = bodyFor(bot);
        body.setTranslation({ x: bot.x, y: bot.y + HALF_HEIGHT, z: bot.z }, true);
        body.setLinvel({ x: bot.vx, y: bot.vy, z: bot.vz }, true);
      }
    },
    dispose() { world.free(); bodies.clear(); },
  };
}
