const app = require('./app');
const {
  connectDatabase,
  disconnectDatabase,
} = require('./config/database');
const config = require('./config/environment');

let server;
let shuttingDown = false;

const startServer = async () => {
  await connectDatabase();

  server = app.listen(config.port, () => {
    console.log(
      `AppCenar API listening at ${config.apiBaseUrl} (${config.environment}).`,
    );
    console.log(`Swagger available at ${config.apiBaseUrl}/api-docs.`);
  });

  return server;
};

const shutdown = async (signal) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log(`${signal} received. Closing AppCenar API.`);

  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }

  await disconnectDatabase();
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`AppCenar API failed to start: ${error.message}`);
    process.exitCode = 1;
  });

  ['SIGINT', 'SIGTERM'].forEach((signal) => {
    process.once(signal, () => {
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch((error) => {
          console.error(`AppCenar API shutdown failed: ${error.message}`);
          process.exitCode = 1;
        });
    });
  });
}

module.exports = {
  shutdown,
  startServer,
};
