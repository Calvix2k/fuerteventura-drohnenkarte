// Schickt eine Test-Benachrichtigung an alle angemeldeten Geräte.
// Aufruf: https://<site>/api/push-test
exports.handler = async function (event) {
  const e = Object.assign({}, event, {
    queryStringParameters: Object.assign({}, event.queryStringParameters, { test: '1' })
  });
  return require('./push-check').handler(e);
};
