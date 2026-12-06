/* globals describe, it, expect */

const zapier = require('zapier-platform-core');

const App = require('../index');
const appTester = zapier.createAppTester(App);

// Needs a real key; the live API rejects placeholder keys with 401.
const itWithKey = process.env.MULTIMAIL_API_KEY ? it : it.skip;

describe('custom auth', () => {
  itWithKey('passes authentication and returns json', async () => {
    const bundle = {
      authData: {
        apiKey: process.env.MULTIMAIL_API_KEY,
      },
    };

    const response = await appTester(App.authentication.test, bundle);
    // connectionLabel renders {{json.account.name}}.
    expect(response.data).toHaveProperty('account');
  });

  it('fails on bad auth', async () => {
    const bundle = {
      authData: {
        apiKey: 'bad',
      },
    };

    try {
      await appTester(App.authentication.test, bundle);
    } catch (error) {
      expect(error.message).toContain('The API Key you supplied is incorrect');
      return;
    }
    throw new Error('appTester should have thrown');
  });
});
