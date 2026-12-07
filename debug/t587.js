const n = require('net');
const s = n.connect(587, '172.18.0.1', () => {
  console.log('CONNECT_OK');
  s.end();
  process.exit(0);
});
s.on('error', (e) => {
  console.log('CONNECT_FAIL', e.message);
  process.exit(1);
});
setTimeout(() => {
  console.log('CONNECT_TIMEOUT');
  process.exit(2);
}, 5000);
