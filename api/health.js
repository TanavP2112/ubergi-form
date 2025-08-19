import { MongoClient } from 'mongodb';

export default async function handler(req, res) {
  // Handle CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,DELETE,PATCH,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // MongoDB connection
    const username = encodeURIComponent(process.env.MONGO_USER);
    const password = encodeURIComponent(process.env.MONGO_PASSWORD);
    const clusterUrl = 'cluster0.oz8vjaf.mongodb.net';
    const databaseName = 'gi_bleeding_db';
    const collectionName = 'patient_records';

    const mongoUri = `mongodb+srv://${username}:${password}@${clusterUrl}/?retryWrites=true&w=majority&appName=Cluster0`;

    const client = new MongoClient(mongoUri);
    await client.connect();

    // Test the connection
    await client.db('admin').command({ ping: 1 });
    await client.close();

    return res.status(200).json({
      status: 'healthy',
      message: 'Backend is running and connected to MongoDB'
    });

  } catch (error) {
    console.error('Health check failed:', error);
    return res.status(500).json({
      status: 'unhealthy',
      message: 'MongoDB connection failed'
    });
  }
}
