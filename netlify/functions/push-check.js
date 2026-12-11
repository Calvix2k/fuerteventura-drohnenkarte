const webpush = require('web-push');
const { getStore, connectLambda } = require('@netlify/blobs');

const PUB = process.env.VAPID_PUBLIC_KEY;
const PRIV = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT || 'mailto:calvinhebben1@gmail.com';

function json(code, obj) {
  return {
    statusCode: code,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(obj)
  };
}

async function fetchWarnings() {
  const r = await fetch('https://feeds.meteoalarm.org/api/v1/warnings/feeds-spain');
  if (!r.ok) throw new Error('feed ' + r.status);
  const j = await r.json();
  const items = [];
  (j.warnings || []).forEach(function (w) {
    const info = (w.alert && w.alert.info) || [];
    info.forEach(function (inf) {
      const sev = inf.severity || '';
      if (!/moderate|severe|extreme/i.test(sev)) return;
      if (inf.language && inf.language !== 'es-ES') return;
      const fv = (inf.area || []).map(function (a) { return a.areaDesc || ''; })
        .filter(function (a) { return /fuerteventura/i.test(a); });
      if (!fv.length) return;
      items.push({
        event: inf.event,
        severity: sev,
        headline: inf.headline || inf.event,
        onset: inf.onset || '',
        expires: inf.expires || '',
        areas: fv.join(' · ')
      });
    });
  });
  const seen = {};
  return items.filter(function (x) {
    const k = x.headline + '|' + x.onset;
    if (seen[k]) return false;
    seen[k] = 1;
    return true;
  });
}

exports.handler = async function (event) {
  try {
    connectLambda(event);
    if (!PUB || !PRIV) return json(500, { error: 'VAPID keys missing' });
    webpush.setVapidDetails(SUBJECT, PUB, PRIV);

    const q = (event && event.queryStringParameters) || {};
    const isTest = q.test === '1';

    const items = isTest
      ? [{ event: 'Testwarnung', severity: 'Minor', headline: 'Test: Push funktioniert', onset: String(Date.now()), expires: '', areas: 'Fuerteventura' }]
      : await fetchWarnings();
    if (!items.length) return json(200, { sent: 0, warnings: 0 });

    const store = getStore('fv-push');
    const sig = items.map(function (x) { return [x.event, x.onset, x.severity].join('|'); }).sort().join(';');
    let last = null;
    if (!isTest) {
      try { last = await store.get('last-signature', { type: 'text' }); } catch (e) {}
      if (last === sig) return json(200, { sent: 0, unchanged: true, warnings: items.length });
    }

    const payload = JSON.stringify({
      title: '⚠ ' + items[0].event,
      body: String(items[0].headline + ' · ' + items[0].areas).slice(0, 180),
      url: './'
    });

    let sent = 0, pruned = 0, failed = 0, subs = 0;
    let idx = [];
    try {
      const v = await store.get('index', { type: 'json' });
      if (Array.isArray(v)) idx = v;
    } catch (e) {}
    subs = idx.length;

    const keep = [];
    for (const key of idx) {
      let rec = null;
      try { rec = await store.get(key, { type: 'json' }); } catch (e) {}
      if (!rec || !rec.subscription) continue;
      try {
        await webpush.sendNotification(rec.subscription, payload);
        sent++;
        keep.push(key);
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) {
          try { await store.delete(key); pruned++; } catch (err) {}
        } else {
          failed++;
          keep.push(key);
        }
      }
    }
    if (keep.length !== idx.length) {
      try { await store.setJSON('index', keep); } catch (e) {}
    }

    if (!isTest) await store.set('last-signature', sig);
    return json(200, { sent: sent, pruned: pruned, failed: failed, subs: subs, warnings: items.length, test: isTest });
  } catch (e) {
    return json(500, { error: String(e && e.message || e) });
  }
};
