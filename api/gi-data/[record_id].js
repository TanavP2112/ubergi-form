import { MongoClient, ObjectId } from 'mongodb';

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
    const { record_id } = req.query;

    if (!record_id) {
      return res.status(400).json({ error: 'Record ID is required' });
    }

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

    // Find the specific record by ID
    const item = await collection.findOne({ _id: new ObjectId(record_id) });

    await client.close();

    if (!item) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Convert ObjectId to string
    const formattedItem = {
      ...item,
      _id: item._id.toString()
    };

    return res.status(200).json({
      data: formattedItem,
      status: 'success'
    });

  } catch (error) {
    console.error('Error retrieving record:', error);
    return res.status(500).json({
      error: 'Failed to retrieve record',
      message: error.message
    });
  }
}
