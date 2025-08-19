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

  if (req.method !== 'POST') {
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

    const db = client.db(databaseName);
    const collection = db.collection(collectionName);

    const data = req.body;

    if (!data) {
      return res.status(400).json({ error: 'No data provided' });
    }

    // Add timestamp to the data
    const currentTime = new Date();
    data.timestamp = currentTime;
    data.created_at = currentTime.toISOString();

    // Insert the data into MongoDB
    const result = await collection.insertOne(data);
    await client.close();

    return res.status(201).json({
      message: 'GI bleeding data successfully stored in MongoDB',
      id: result.insertedId.toString(),
      status: 'success'
    });

  } catch (error) {
    console.error('Error storing data:', error);
    return res.status(500).json({
      error: 'Failed to store data in MongoDB',
      message: error.message
    });
  }
}
