exports.handler = async function () {
  try {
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
          headline: inf.headline,
          onset: inf.onset,
          expires: inf.expires,
          areas: fv.join(' · ')
        });
      });
    });
    const seen = {};
    const unique = items.filter(function (x) {
      const k = x.headline + '|' + x.onset;
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=1800' },
      body: JSON.stringify({ items: unique })
    };
  } catch (e) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [], error: 'feed unavailable' })
    };
  }
};
