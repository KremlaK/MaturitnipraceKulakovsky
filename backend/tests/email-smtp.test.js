const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');

test('with SMTP_HOST set, emails go through SMTP with TLS and the configured sender', async (t) => {
  const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM', 'RESEND_API_KEY', 'FRONTEND_URL'];
  const original = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  t.after(() => {
    for (const k of keys) {
      if (original[k] === undefined) delete process.env[k]; else process.env[k] = original[k];
    }
  });
  Object.assign(process.env, {
    SMTP_HOST: 'ssl0.example.net', SMTP_PORT: '465', SMTP_USER: 'app@example.cz', SMTP_PASS: 'test-pass',
    EMAIL_FROM: 'AutoApp <app@example.cz>', RESEND_API_KEY: 're_should_not_be_used', FRONTEND_URL: 'https://autoapp.example',
  });

  let options;
  const sent = [];
  t.mock.method(nodemailer, 'createTransport', (opts) => {
    options = opts;
    return { sendMail: async (msg) => { sent.push(msg); return { messageId: 'x' }; } };
  });

  const { sendPasswordResetEmail } = require('../utils/email');
  await sendPasswordResetEmail('someone@example.org', 'tok123');

  assert.equal(options.host, 'ssl0.example.net');
  assert.equal(options.port, 465);
  assert.equal(options.secure, true);
  assert.deepEqual(options.auth, { user: 'app@example.cz', pass: 'test-pass' });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'someone@example.org');
  assert.equal(sent[0].from, 'AutoApp <app@example.cz>');
  assert.match(sent[0].html, /https:\/\/autoapp.example\/reset-password\?token=tok123/);
});
