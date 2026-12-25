const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { User } = require('./models');
const { seedDatabase } = require('./seed');

async function start() {
  try {
    await connectDB();

    // Auto-seed when using local in-memory dev DB and collections are empty
    if (env.USE_IN_MEMORY_DB) {
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('Empty in-memory MongoDB detected. Running initial seed...');
        await seedDatabase({ closeConnection: false });
      }
    }
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    console.error('Check MONGODB_URI in server/.env or set USE_IN_MEMORY_DB=true for local preview.');
  }

  const server = app.listen(env.PORT, () => {
    console.log(`HerNest Market API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    console.log('Shutting down HerNest Market API...');
    server.close();
    await disconnectDB();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
