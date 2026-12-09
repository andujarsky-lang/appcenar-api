const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');

const modulePath = require.resolve('../src/database/transaction');

// Loads a fresh copy of the helper against a fake server "hello" response.
const loadWithServer = (hello) => {
  delete require.cache[modulePath];
  Object.defineProperty(mongoose.connection, 'db', {
    configurable: true,
    value: { admin: () => ({ command: async () => hello }) },
  });

  return require('../src/database/transaction');
};

test('a standalone server runs the work without a session', async () => {
  const { runInTransaction } = loadWithServer({ isWritablePrimary: true });

  const result = await runInTransaction(async (session) => {
    assert.equal(session, null);
    return 'done';
  });

  assert.equal(result, 'done');
});

test('a replica set runs the work inside a transaction', async () => {
  const original = mongoose.connection.transaction;
  let usedTransaction = false;
  mongoose.connection.transaction = async (work) => {
    usedTransaction = true;
    return work('session');
  };

  try {
    const { runInTransaction } = loadWithServer({ setName: 'atlas-rs' });
    const result = await runInTransaction(async (session) => session);

    assert.equal(usedTransaction, true);
    assert.equal(result, 'session');
  } finally {
    mongoose.connection.transaction = original;
  }
});
