const crypto = require('crypto');
const { getStore, connectLambda } = require('@netlify/blobs');

function keyOf(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 48);
}

function json(code, obj) {
  return {
    statusCode: code,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(obj)
  };
}

async function readIndex(store) {
  try {
    const idx = await store.get('index', { type: 'json' });
    return Array.isArray(idx) ? idx : [];
  } catch (e) {
    return [];
  }
}

exports.handler = async function (event) {
  try {
    connectLambda(event);
    const store = getStore('fv-push');

    if (event.httpMethod === 'GET') {
      const idx = await readIndex(store);
      return json(200, { count: idx.length });
    }

    let body = {};
    try { body = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'bad json' }); }
    const sub = body.subscription;
    if (!sub || !sub.endpoint) return json(400, { error: 'no subscription' });

    const key = keyOf(sub.endpoint);
    const idx = await readIndex(store);

    if (event.httpMethod === 'DELETE') {
      try { await store.delete(key); } catch (e) {}
      const rest = idx.filter(function (k) { return k !== key; });
      await store.setJSON('index', rest);
      return json(200, { ok: true, removed: true, count: rest.length });
    }
    if (event.httpMethod !== 'POST') return json(405, { error: 'method' });

    await store.setJSON(key, { subscription: sub, ts: Date.now() });
    if (idx.indexOf(key) === -1) {
      idx.push(key);
      await store.setJSON('index', idx);
    }
    return json(200, { ok: true, count: idx.length });
  } catch (e) {
    return json(500, { error: String(e && e.message || e) });
  }
};
