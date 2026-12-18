const mongoose = require('mongoose');

const RETRY_INTERVAL_MS = 5000;
const CONNECTION_HINT =
  'Hint: Check Atlas Network Access (0.0.0.0/0), DB user/password, URL-encoding of special characters in the password, and that the cluster is not paused.';
const SRV_HINT =
  'Use the non-SRV standard connection string (mongodb://host1:27017,host2:27017,host3:27017/...) from Atlas > Connect > Drivers > Node.js 2.2.12 or later.';

const INVISIBLE_CHARS_RE = /[\u200B-\u200D\uFEFF\u00A0\u0000-\u001F\u007F]/g;

let retryTimer = null;

const sanitizeMongoUri = (raw = '') =>
  String(raw)
    .replace(INVISIBLE_CHARS_RE, '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(INVISIBLE_CHARS_RE, '')
    .trim();

const extractHostnamePart = (uri = '') => {
  const afterScheme = uri.replace(/^mongodb(?:\+srv)?:\/\//i, '');
  const authority = afterScheme.split(/[/?#]/)[0] || '';
  const lastAt = authority.lastIndexOf('@');
  return lastAt >= 0 ? authority.slice(lastAt + 1) : authority;
};

const getUriScheme = (uri = '') => {
  if (uri.startsWith('mongodb+srv://')) return 'mongodb+srv://';
  if (uri.startsWith('mongodb://')) return 'mongodb://';
  return 'unknown';
};

const maskMongoUri = (uri = '') => {
  if (!uri) return '(empty)';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:/?#\s]+:)(.+)(@[^/?#\s]+)/i, '$1****$3');
};

const hasDatabaseName = (uri = '') => {
  // Match path segment after the authority (host[:port]), before any query string
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/?#\s]+(?:\/([^?#\s]*))?/i);
  if (!match) return false;
  const dbPath = (match[1] || '').trim();
  return dbPath.length > 0;
};

const scheduleRetry = () => {
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    connectDB();
  }, RETRY_INTERVAL_MS);
};

// Connection lifecycle logging (registered once at module load)
mongoose.connection.on('connected', () => {
  console.log(
    `✅ MongoDB Connected: ${mongoose.connection.host}/${mongoose.connection.name}`
  );
});

mongoose.connection.on('error', (error) => {
  console.error(`❌ MongoDB connection event error [${error.name}]: ${error.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ MongoDB disconnected.');
});

const connectDB = async () => {
  const rawUri = process.env.MONGODB_URI || '';
  const hadInvisibleChars = /[\u200B-\u200D\uFEFF\u00A0\r\n\t]/.test(rawUri);
  const uri = sanitizeMongoUri(rawUri);

  if (!uri) {
    console.error('❌ MONGODB_URI is not set');
    console.error(`   ${CONNECTION_HINT}`);
    scheduleRetry();
    return;
  }

  if (hadInvisibleChars) {
    console.warn('⚠️ Removed invisible characters/newlines/tabs from MONGODB_URI.');
  }

  const hostnamePart = extractHostnamePart(uri);
  if (/[^\x21-\x7E]/.test(hostnamePart)) {
    console.warn(
      '⚠️ MONGODB_URI hostname contains unexpected whitespace or invisible characters.'
    );
  }

  console.log(`🔌 Connecting to MongoDB (scheme: ${getUriScheme(uri)})`);

  if (!hasDatabaseName(uri)) {
    console.warn(
      '⚠️ MONGODB_URI does not specify a database name in the path (e.g. /nutrigenie). MongoDB will default to "test".'
    );
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4,
    });
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  } catch (error) {
    console.error(`❌ MongoDB connection failed for ${maskMongoUri(uri)}`);
    console.error(`   Error Name: ${error.name}`);
    console.error(`   Error Message: ${error.message}`);
    const errText = `${error.code || ''} ${error.message || ''}`;
    if (/ENOTFOUND|querySrv/i.test(errText)) {
      console.error(`   ${SRV_HINT}`);
    }
    console.error(`   ${CONNECTION_HINT}`);
    console.error(`   Retrying in ${RETRY_INTERVAL_MS / 1000}s...`);
    scheduleRetry();
  }
};

connectDB.sanitizeMongoUri = sanitizeMongoUri;
connectDB.maskMongoUri = maskMongoUri;
connectDB.hasDatabaseName = hasDatabaseName;
connectDB.getUriScheme = getUriScheme;
connectDB.CONNECTION_HINT = CONNECTION_HINT;
connectDB.SRV_HINT = SRV_HINT;

module.exports = connectDB;
