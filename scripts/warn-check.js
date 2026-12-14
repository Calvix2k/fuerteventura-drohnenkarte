// Prüft AEMET-Warnungen und den Wind für Fuerteventura und schickt Push via ntfy.
// Läuft alle 30 Minuten über GitHub Actions – ohne eigenen Server.
const fs = require('fs');

const TOPIC = process.env.NTFY_TOPIC;
const STATE = 'state/warn.json';
const MAP_URL = 'https://calvix2k.github.io/fuerteventura-drohnenkarte/';
const GUST_LIMIT = 38.5;            // DJI Lito 1: 10,7 m/s
const GUST_WARN = 30;               // Vorsicht ab 30 km/h
const GUST_LIMIT_TEXT = '38,5';     // Anzeige in der Push-Nachricht
const LAT = 28.73, LON = -13.87;    // Corralejo

async function http(url, opts, ms) {
  const ctrl = new AbortController();
  const id = setTimeout(function () { ctrl.abort(); }, ms || 20000);
  try {
    const o = Object.assign({}, opts || {});
    o.signal = ctrl.signal;
    o.headers = Object.assign({ 'User-Agent': 'fv-drohnenkarte/1.0' }, o.headers || {});
    return await fetch(url, o);
  } finally {
    clearTimeout(id);
  }
}

function nowLocal() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Atlantic/Canary' });
}

async function fetchWarnings() {
  const r = await http('https://feeds.meteoalarm.org/api/v1/warnings/feeds-spain', {}, 25000);
  if (!r.ok) throw new Error('feed ' + r.status);
  const j = await r.json();
  const items = [];

  (j.warnings || []).forEach(function (w) {
    const info = (w.alert && w.alert.info) || [];
    info.forEach(function (inf) {
      const sev = inf.severity || '';
      if (!/moderate|severe|extreme/i.test(sev)) return;
      if (inf.language && inf.language !== 'es-ES') return;
      const areas = (inf.area || []).map(function (a) { return a.areaDesc || ''; })
        .filter(function (a) { return /fuerteventura/i.test(a); });
      if (!areas.length) return;
      items.push({
        event: inf.event || 'Warnung',
        severity: sev,
        headline: inf.headline || '',
        onset: inf.onset || '',
        expires: inf.expires || '',
        areas: areas.join(' · ')
      });
    });
  });

  const seen = {};
  return items.filter(function (x) {
    const k = x.event + '|' + x.onset;
    if (seen[k]) return false;
    seen[k] = 1;
    return true;
  });
}

async function fetchWind() {
  const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
    '&hourly=wind_gusts_10m,precipitation&timezone=Atlantic%2FCanary&forecast_days=2';
  const r = await http(u, {}, 15000);
  if (!r.ok) throw new Error('wind ' + r.status);
  return r.json();
}

async function publish(title, body, priority, tags) {
  const r = await http('https://ntfy.sh/' + TOPIC, {
    method: 'POST',
    headers: {
      'Title': title,
      'Priority': priority,
      'Tags': tags,
      'Click': MAP_URL
    },
    body: body
  }, 15000);
  console.log('ntfy:', r.status, title, (await r.text()).slice(0, 100));
}

function score(gust, rain) {
  if (gust >= GUST_LIMIT || rain >= 1) return 0;
  if (gust >= GUST_WARN || rain >= 0.2) return 1;
  return 2;
}

(async function main() {
  if (!TOPIC) {
    console.error('NTFY_TOPIC fehlt');
    process.exit(1);
  }

  if (process.env.TEST === 'true') {
    await publish('Testwarnung Fuerteventura', 'Wenn du das siehst, funktioniert der Alarm.', 'default', 'test_tube');
    return;
  }

  let state = { sig: '', briefing: '', windAt: 0 };
  try { Object.assign(state, JSON.parse(fs.readFileSync(STATE, 'utf8'))); } catch (e) {}
  let dirty = false;

  // ---------- AEMET ----------
  try {
    const items = await fetchWarnings();
    const sig = items.map(function (x) { return [x.event, x.onset, x.severity].join('|'); }).sort().join(';');
    if (sig !== state.sig) {
      if (items.length) {
        const body = items.map(function (x) {
          return x.event + ': ' + (x.headline || '') + ' (' + x.severity + ', bis ' + (x.expires || '?') + ')';
        }).join('\n').slice(0, 900);
        await publish('Wetterwarnung Fuerteventura', body,
          items.some(function (x) { return /severe|extreme/i.test(x.severity); }) ? 'urgent' : 'high',
          'warning,wind_face');
      } else if (state.sig) {
        await publish('Entwarnung Fuerteventura', 'Keine aktiven AEMET-Warnungen mehr.', 'default', 'white_check_mark');
      }
      state.sig = sig;
      dirty = true;
    }
  } catch (e) {
    console.log('AEMET: ' + e.message);
  }

  // ---------- Wind ----------
  try {
    const j = await fetchWind();
    const h = j.hourly;
    const local = nowLocal();
    const nowKey = local.slice(0, 13).replace(' ', 'T');
    const today = local.slice(0, 10);
    let i0 = h.time.findIndex(function (t) { return t.slice(0, 13) >= nowKey; });
    if (i0 < 0) i0 = 0;

    const next3 = h.wind_gusts_10m.slice(i0, i0 + 3).map(Math.round);
    const max3 = next3.length ? Math.max.apply(null, next3) : 0;

    // Tagesfenster 06-20 Uhr
    let bestStart = -1, bestLen = 0, runStart = -1, runLen = 0, maxDay = 0;
    for (let i = 0; i < h.time.length; i++) {
      const hh = parseInt(h.time[i].slice(11, 13), 10);
      if (h.time[i].slice(0, 10) !== today || hh < 6 || hh > 20) continue;
      const g = Math.round(h.wind_gusts_10m[i]);
      const rain = Number(h.precipitation[i] || 0);
      if (g > maxDay) maxDay = g;
      if (score(g, rain) === 2) {
        if (runStart < 0) { runStart = i; runLen = 0; }
        runLen++;
        if (runLen > bestLen) { bestLen = runLen; bestStart = runStart; }
      } else {
        runStart = -1; runLen = 0;
      }
    }

    // Morgen-Briefing um 07 Uhr
    const hour = parseInt(local.slice(11, 13), 10);
    if (hour >= 7 && hour <= 9 && state.briefing !== today) {
      let body;
      if (bestLen >= 2) {
        const a = h.time[bestStart].slice(11, 13);
        const b = h.time[Math.min(bestStart + bestLen, h.time.length - 1)].slice(11, 13);
        body = 'Böen heute bis ' + maxDay + ' km/h.\nBestes Fenster: ' + a + '–' + b + ' Uhr.';
      } else {
        body = 'Böen heute bis ' + maxDay + ' km/h.\nHeute kein gutes Flugfenster.';
      }
      await publish('Morgen-Check Fuerteventura', body + '\n' + MAP_URL, 'default', 'sunny');
      state.briefing = today;
      dirty = true;
    }

    // Böen-Warnung
    if (max3 >= GUST_LIMIT && (Date.now() - (state.windAt || 0)) > 3 * 3600 * 1000) {
      await publish('Starker Wind Fuerteventura',
        'In den nächsten 3 Stunden Böen bis ' + max3 + ' km/h in Corralejo – über dem Lito-1-Limit von ' + GUST_LIMIT_TEXT + ' km/h.\n' + MAP_URL,
        'high', 'wind_face');
      state.windAt = Date.now();
      dirty = true;
    }

    console.log('Wind: max3=' + max3 + ' maxDay=' + maxDay + ' bestLen=' + bestLen);
  } catch (e) {
    console.log('Wind: ' + e.message);
  }

  if (dirty) {
    fs.mkdirSync('state', { recursive: true });
    fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
    console.log('Status gespeichert');
  } else {
    console.log('nichts zu tun');
  }
})();
