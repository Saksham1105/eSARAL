import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { purgeTempUploadDir } from './middleware/uploadMiddleware.js';
import { seedDemoAccounts } from './scripts/seedDemoAccounts.js';

async function startServer() {
  try {
    purgeTempUploadDir();
    await connectDB();
    if (env.useInMemoryDb && env.nodeEnv !== 'production') {
      await seedDemoAccounts({ quiet: false });
    }
    app.listen(env.port, () => {
      console.log(`eSaral backend running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start eSaral server:', err.message);
    process.exit(1);
  }
}

startServer();
