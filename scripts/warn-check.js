// Holt AEMET/MeteoAlarm-Warnungen für Fuerteventura und schickt sie per ntfy.
// Läuft alle 30 Minuten über GitHub Actions – ohne eigenen Server.
const fs = require('fs');

const TOPIC = process.env.NTFY_TOPIC;
const STATE = 'state/warn.json';
const MAP_URL = 'https://calvix2k.github.io/fuerteventura-drohnenkarte/';

async function fetchWarnings() {
  const r = await fetch('https://feeds.meteoalarm.org/api/v1/warnings/feeds-spain', {
    headers: { 'User-Agent': 'fv-drohnenkarte/1.0' }
  });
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

async function publish(title, body, priority, tags) {
  const r = await fetch('https://ntfy.sh/' + TOPIC, {
    method: 'POST',
    headers: {
      'Title': title,
      'Priority': priority,
      'Tags': tags,
      'Click': MAP_URL
    },
    body: body
  });
  console.log('ntfy:', r.status, (await r.text()).slice(0, 120));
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

  const items = await fetchWarnings();
  const sig = items.map(function (x) {
    return [x.event, x.onset, x.severity].join('|');
  }).sort().join(';');

  let prev = '';
  try {
    prev = JSON.parse(fs.readFileSync(STATE, 'utf8')).sig || '';
  } catch (e) {}

  if (sig === prev) {
    console.log('unverändert (' + items.length + ' Warnungen)');
    return;
  }

  if (items.length) {
    const body = items.map(function (x) {
      return x.event + ': ' + (x.headline || '') + ' (' + x.severity + ', bis ' + (x.expires || '?') + ')';
    }).join('\n').slice(0, 900);

    await publish(
      'Wetterwarnung Fuerteventura',
      body,
      items.some(function (x) { return /severe|extreme/i.test(x.severity); }) ? 'urgent' : 'high',
      'warning,wind_face'
    );
  } else if (prev) {
    await publish('Entwarnung Fuerteventura', 'Keine aktiven AEMET-Warnungen mehr.', 'default', 'white_check_mark');
  }

  fs.mkdirSync('state', { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify({ sig: sig, at: new Date().toISOString(), count: items.length }, null, 2));
  console.log('Status gespeichert, ' + items.length + ' Warnungen');
})();
