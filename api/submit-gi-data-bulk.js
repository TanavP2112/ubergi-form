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

    // Check if it's a single record or array of records
    let records;
    if (Array.isArray(data)) {
      records = data;
    } else if (typeof data === 'object') {
      records = [data];
    } else {
      return res.status(400).json({ error: 'Invalid data format. Expected object or array' });
    }

    if (!records.length) {
      return res.status(400).json({ error: 'No records provided' });
    }

    // Add timestamps to all records
    const currentTime = new Date();
    const currentTimeIso = currentTime.toISOString();

    for (const record of records) {
      record.timestamp = currentTime;
      record.created_at = currentTimeIso;
    }

    // Insert all records into MongoDB
    let insertedIds;
    if (records.length === 1) {
      const result = await collection.insertOne(records[0]);
      insertedIds = [result.insertedId.toString()];
    } else {
      const result = await collection.insertMany(records);
      insertedIds = result.insertedIds.map(id => id.toString());
    }

    await client.close();

    return res.status(201).json({
      message: `Successfully stored ${records.length} GI bleeding data record(s) in MongoDB`,
      ids: insertedIds,
      count: records.length,
      status: 'success'
    });

  } catch (error) {
    console.error('Error storing bulk data:', error);
    return res.status(500).json({
      error: 'Failed to store bulk data in MongoDB',
      message: error.message
    });
  }
}

