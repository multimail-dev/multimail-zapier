/* globals describe, it, expect */

const tls = require('tls');

const App = require('../index');

// Call every operation's perform() with a stub z that records the request URL
// instead of hitting the network.
const collectRequestUrls = async () => {
  const operations = [['authentication', App.authentication.test]];
  for (const kind of ['triggers', 'searches', 'creates']) {
    for (const [key, def] of Object.entries(App[kind])) {
      operations.push([`${kind}.${key}`, def.operation.perform]);
    }
  }

  const urls = [];
  for (const [name, perform] of operations) {
    const z = {
      request: async (options) => {
        urls.push({ name, url: typeof options === 'string' ? options : options.url });
        return { status: 200, json: {}, data: {} };
      },
    };
    const bundle = {
      authData: { apiKey: 'mm_test' },
      inputData: { email_id: 'email_1', thread_id: 'thread_1', mailbox: 'a@b.dev', tags: 'a,b' },
    };
    await perform(z, bundle);
  }
  return { operations, urls };
};

describe('transport policy', () => {
  it('sends every request over HTTPS to api.multimail.dev/v1', async () => {
    const { operations, urls } = await collectRequestUrls();

    // Each operation must issue at least one request we can inspect.
    expect(new Set(urls.map((u) => u.name)).size).toBe(operations.length);
    for (const { name, url } of urls) {
      const parsed = new URL(url);
      expect({ name, protocol: parsed.protocol }).toEqual({ name, protocol: 'https:' });
      expect({ name, host: parsed.host }).toEqual({ name, host: 'api.multimail.dev' });
      expect(parsed.pathname.startsWith('/v1/')).toBe(true);
    }
  });

  it('runs on OpenSSL >= 3.5', () => {
    const [major, minor] = process.versions.openssl.split('.').map(Number);
    expect(major > 3 || (major === 3 && minor >= 5)).toBe(true);
  });

  it('supports the X25519MLKEM768 hybrid TLS 1.3 key exchange', () => {
    // Capability probe only. Production requests never set ecdhCurve; Node's
    // OpenSSL >= 3.5 default group list already offers X25519MLKEM768 first.
    expect(() =>
      tls.createSecureContext({ minVersion: 'TLSv1.3', ecdhCurve: 'X25519MLKEM768' })
    ).not.toThrow();
  });
});
