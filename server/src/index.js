const app = require('./app');
const { getDb } = require('./db');

const PORT = process.env.PORT || 4000;
getDb(); // create tables + seed on boot
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
