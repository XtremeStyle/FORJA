import assert from 'node:assert/strict';
import { test } from 'node:test';
import { StorySync } from '../public/arena/story-sync.js';

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('guest checkpoints survive reloading and never transfer to a signed-in pilot', async () => {
  const cache = storage();
  const guestRequest = async () => new Response(null, { status: 401 });
  const guest = new StorySync(guestRequest, cache);
  assert.equal(await guest.load(), 0);
  guest.record(2);
  assert.equal(guest.completed, 0);
  guest.record(1);
  assert.equal(await new StorySync(guestRequest, cache).load(), 1);
  const pilot = new StorySync(async () => Response.json({ pilot: 'alpha', completed: 0 }), cache);
  assert.equal(await pilot.load(), 0);
});

test('failed saves persist by pilot; retries advance without skipping and reject session changes', async () => {
  const cache = storage();
  let pilot = 'alpha';
  let available = false;
  let completed = 0;
  const posts = [];
  const request = async (_url, options) => {
    if (options.method === 'POST') {
      const body = JSON.parse(options.body);
      posts.push(body);
      if (!available || body.expectedPilot !== pilot) return new Response(null, { status: 409 });
      completed = Number(body.chapter);
    }
    return Response.json({ pilot, completed });
  };
  const first = new StorySync(request, cache);
  await first.load();
  first.record(1);
  first.record(2);
  await first.save();
  assert.equal(first.state, 'pending');
  pilot = 'beta';
  available = true;
  assert.equal(await new StorySync(request, cache).load(), 0);
  await first.save();
  assert.equal(first.state, 'pending');
  pilot = 'alpha';
  const retry = new StorySync(request, cache);
  assert.equal(await retry.load(), 2);
  const save = retry.save();
  assert.equal(retry.save(), save);
  await save;
  assert.deepEqual(posts.slice(-2).map(body => body.chapter), ['1', '2']);
  assert.equal(retry.state, 'connected');
});
