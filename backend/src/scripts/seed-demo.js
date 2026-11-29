import 'dotenv/config';
import { resetDemo } from '../utils/demo.js';
import pool from '../config/db.js';

await resetDemo();
await pool.end();
console.log('Demo data is ready. Set DEMO_MODE=true in .env to show the demo buttons.');
