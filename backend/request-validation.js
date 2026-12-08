exports.parseOptionalPositiveId = (val) => { if (val === undefined || val === null || val === '') return null; const n = Number(val); if (!Number.isSafeInteger(n) || n <= 0) return null; return n; };
exports.isValidIsoDate = (str) => { if (typeof str !== 'string') return false; const m = str.match(/^\d{4}-\d{2}-\d{2}$/); if (!m) return false; const d = new Date(str + 'T00:00:00'); return d.toISOString().startsWith(str); };
exports.isValidTime = (str) => { if (typeof str !== 'string') return false; return /^([01]\d|2[0-3]):[0-5]\d$/.test(str); };
