require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const { startServer } = require('./backend/server');

const PORT = process.env.PORT || 3000;
startServer(PORT);
