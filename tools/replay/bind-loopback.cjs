// Forces every listen() onto 127.0.0.1 so the test relay is never reachable from the network.
const net = require('node:net');
const orig = net.Server.prototype.listen;
net.Server.prototype.listen = function (port, ...rest) {
  if (typeof port === 'number' || typeof port === 'string') {
    const cb = rest.find((a) => typeof a === 'function');
    return orig.call(this, Number(port), '127.0.0.1', cb);
  }
  return orig.call(this, port, ...rest);
};
