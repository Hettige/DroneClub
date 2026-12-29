import { config } from './config.ts';
import { initDb } from './db.ts';
import { seed } from './seed.ts';
import { createApp } from './app.ts';

try {
  await initDb();
} catch (e: any) {
  console.error(`\nCannot connect to MySQL at ${config.db.host}:${config.db.port} (${e.code ?? e.message}).`);
  console.error('Start WAMP (or your MySQL service) and check the settings in .env.\n');
  process.exit(1);
}
await seed();
createApp().listen(config.port, config.host, () => {
  console.log(`DroneClub is running at ${config.appUrl}`);
  if (config.demoData && !/\/\/(localhost|127\.0\.0\.1)([:/]|$)/.test(config.appUrl))
    console.warn('WARNING: DEMO_DATA is on. The administrator password is published. Do not use this setup for real trading.');
});
