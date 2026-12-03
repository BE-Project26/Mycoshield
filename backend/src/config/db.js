import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setDefaultResultOrder('ipv4first');

const MONGO_OPTS = { serverSelectionTimeoutMS: 10000 };

const isDnsError = (err) =>
  ['ECONNREFUSED', 'ESERVFAIL', 'ETIMEOUT', 'ENOTFOUND'].includes(err?.code) ||
  /querySrv/i.test(err?.message || '');

export function redactMongoHost(uri) {
  try {
    return new URL(uri).host;
  } catch {
    return '(invalid MONGO_URI)';
  }
}

/**
 * Connect to MongoDB. For `mongodb+srv://` URIs, prefer public DNS servers upfront
 * to avoid Windows/router `querySrv ECONNREFUSED` failures, falling back to the
 * system resolvers if needed.
 */
export async function connectMongo(uri) {
  if (uri.startsWith('mongodb+srv://')) {
    const previousServers = dns.getServers();
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    try {
      await mongoose.connect(uri, MONGO_OPTS);
      return;
    } catch (err) {
      if (!isDnsError(err)) throw err;
      dns.setServers(previousServers);
    }
  }
  await mongoose.connect(uri, MONGO_OPTS);
}
