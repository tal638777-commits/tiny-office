require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const { app, server } = require('./backend/server');

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});