const mongoose = require('mongoose');

let supportsTransactions;

/*
 * MongoDB transactions require a replica set (MongoDB Atlas is one). A
 * standalone server, such as Railway's MongoDB service, rejects them, so the
 * capability is detected once from the server's "hello" response.
 */
const serverSupportsTransactions = async () => {
  if (supportsTransactions === undefined) {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  }

  return supportsTransactions;
};

/**
 * Runs work(session) inside a transaction when the server supports it. On a
 * standalone server it runs the same operations with session = null.
 * Returns whatever work returns.
 */
const runInTransaction = async (work) => {
  if (!(await serverSupportsTransactions())) {
    return work(null);
  }

  return mongoose.connection.transaction(work);
};

module.exports = {
  runInTransaction,
};
