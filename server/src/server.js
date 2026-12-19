const env = require('./config/env');
const connectDb = require('./config/db');
const app = require('./app');

connectDb(env.mongoUri)
  .then(() => {
    app.listen(env.port, () => console.log(`API listening on port ${env.port}`));
  })
  .catch((err) => {
    console.error('Could not start the server:', err.message);
    process.exit(1);
  });
