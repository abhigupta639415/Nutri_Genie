require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const {
  sanitizeMongoUri,
  maskMongoUri,
  hasDatabaseName,
  CONNECTION_HINT,
} = require('../config/db');

const run = async () => {
  const uri = sanitizeMongoUri(process.env.MONGODB_URI);

  if (!uri) {
    console.error('❌ MONGODB_URI is not set');
    console.error(`   ${CONNECTION_HINT}`);
    process.exit(1);
  }

  if (!hasDatabaseName(uri)) {
    console.warn(
      '⚠️ MONGODB_URI does not specify a database name in the path (e.g. /nutrigenie). MongoDB will default to "test".'
    );
  }

  console.log(`Testing connection to: ${maskMongoUri(uri)}`);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4,
    });

    const userCount = await User.countDocuments();
    console.log(`CONNECTED to ${conn.connection.host}/${conn.connection.name}`);
    console.log(`Users count: ${userCount}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Connection failed for ${maskMongoUri(uri)}`);
    console.error(`   Error Name: ${error.name}`);
    console.error(`   Error Message: ${error.message}`);
    console.error(`   ${CONNECTION_HINT}`);
    try {
      await mongoose.disconnect();
    } catch (_) {
      // ignore disconnect error on failed connect
    }
    process.exit(1);
  }
};

run();
