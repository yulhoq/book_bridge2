// Vercel serverless entrypoint. Vercel treats any file under /api as a
// serverless function; exporting the Express app directly lets Vercel's
// Node runtime handle each request without needing app.listen().
const app = require('../src/app');

module.exports = app;
