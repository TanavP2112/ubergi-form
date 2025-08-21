import { MongoClient } from 'mongodb';

// Build URI from separate environment variables
const buildMongoUri = () => {
  if (process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }
  
  const { MONGO_USER, MONGO_PASSWORD, MONGO_CLUSTER, MONGO_DB } = process.env;
  
  if (!MONGO_USER || !MONGO_PASSWORD || !MONGO_CLUSTER || !MONGO_DB) {
    throw new Error('Missing MongoDB environment variables. Please set MONGO_USER, MONGO_PASSWORD, MONGO_CLUSTER, and MONGO_DB in .env.local');
  }
  
  return `mongodb+srv://${MONGO_USER}:${MONGO_PASSWORD}@${MONGO_CLUSTER}/${MONGO_DB}?retryWrites=true&w=majority`;
};

const uri = buildMongoUri();
const options = {};

let client;
let clientPromise;

if (process.env.NODE_ENV === 'development') {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise;

// Helper function to get collection
export async function getCollection(collectionName) {
  const client = await clientPromise;
  const dbName = process.env.MONGO_DB;
  const collectionName_final = collectionName || process.env.MONGO_COLLECTION || 'gi_data';
  
  const db = client.db(dbName);
  return db.collection(collectionName_final);
}