// Production entry point: serves the API and the built client on one port,
// so the whole app deploys as a single service (used on Render).
const path = require('path');
const express = require('express');
const app = require('./src/app');
const { getDb } = require('./src/db');

getDb(); // create tables + seed on boot

const dist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(dist));

// SPA fallback: anything that is not an API route gets the client page
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'));
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Production Order Dashboard running on port ${PORT}`));
