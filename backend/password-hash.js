const bcrypt = require('bcryptjs');
exports.PASSWORD_HASH_PREFIX = '$2b$';
exports.hashPassword = async (password) => { const saltRounds = 12; return bcrypt.hash(password, saltRounds); };
exports.verifyPassword = async (password, hash) => { if (!hash || !hash.startsWith(exports.PASSWORD_HASH_PREFIX)) return false; return bcrypt.compare(password, hash); };
