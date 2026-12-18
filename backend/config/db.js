const mongoose = require('mongoose');

const RETRY_INTERVAL_MS = 5000;
const CONNECTION_HINT =
  'Hint: Check Atlas Network Access (0.0.0.0/0), DB user/password, URL-encoding of special characters in the password, and that the cluster is not paused.';

let retryTimer = null;

const sanitizeMongoUri = (raw = '') =>
  String(raw)
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();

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
  const uri = sanitizeMongoUri(process.env.MONGODB_URI);

  if (!uri) {
    console.error('❌ MONGODB_URI is not set');
    console.error(`   ${CONNECTION_HINT}`);
    scheduleRetry();
    return;
  }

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
    console.error(`   ${CONNECTION_HINT}`);
    console.error(`   Retrying in ${RETRY_INTERVAL_MS / 1000}s...`);
    scheduleRetry();
  }
};

connectDB.sanitizeMongoUri = sanitizeMongoUri;
connectDB.maskMongoUri = maskMongoUri;
connectDB.hasDatabaseName = hasDatabaseName;
connectDB.CONNECTION_HINT = CONNECTION_HINT;

module.exports = connectDB;
