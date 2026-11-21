// Vercel serverless entry point: every /api/* request is routed here (see vercel.json)
// and handled by the same Express app that `npm run server` runs locally.
import app from '../server.js';

export default app;
