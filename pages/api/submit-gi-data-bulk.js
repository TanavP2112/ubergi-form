// import { getCollection } from '../../lib/mongo';
// import { withCors } from '../../lib/cors';

// async function handler(req, res) {
//   if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
//   try {
//     const data = req.body;
//     if (!data) return res.status(400).json({ error: 'No data provided' });

//     let records = [];
//     if (Array.isArray(data)) records = data;
//     else if (typeof data === 'object') records = [data];
//     else return res.status(400).json({ error: 'Invalid data format. Expected object or array' });

//     if (records.length === 0) return res.status(400).json({ error: 'No records provided' });

//     const now = new Date();
//     const nowIso = now.toISOString();
//     records = records.map(r => ({
//       ...r,
//       timestamp: now,
//       created_at: nowIso,
//     }));

//     const coll = await getCollection();
//     let insertedIds = [];
//     if (records.length === 1) {
//       const result = await coll.insertOne(records[0]);
//       insertedIds = [String(result.insertedId)];
//     } else {
//       const result = await coll.insertMany(records);
//       insertedIds = Object.values(result.insertedIds).map(id => String(id));
//     }

//     return res.status(201).json({
//       message: `Successfully stored ${records.length} GI bleeding data record(s) in MongoDB`,
//       ids: insertedIds,
//       count: records.length,
//       status: 'success',
//     });
//   } catch (e) {
//     console.error('Error storing bulk data:', e);
//     return res.status(500).json({ error: 'Failed to store bulk data in MongoDB', message: String(e) });
//   }
// }

// export default withCors(handler, { methods: ['POST', 'OPTIONS'] });Console.log("");

import { getCollection } from '../../lib/mongo';
import { withCors } from '../../lib/cors';

async function handler(req, res) {
  console.log('=== API Route Debug Start ===');
  console.log('Request method:', req.method);
  console.log('Environment variables check:');
  console.log('MONGODB_URI exists:', !!process.env.MONGODB_URI);
  console.log('MONGO_USER exists:', !!process.env.MONGO_USER);
  console.log('MONGO_PASSWORD exists:', !!process.env.MONGO_PASSWORD);
  console.log('MONGO_CLUSTER exists:', !!process.env.MONGO_CLUSTER);
  console.log('MONGO_DB exists:', !!process.env.MONGO_DB);
  
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  
  try {
    console.log('Attempting to get collection...');
    const coll = await getCollection();
    console.log('Collection obtained successfully');
    
    const data = req.body;
    console.log('Request body received, type:', typeof data);
    console.log('Is array:', Array.isArray(data));
    console.log('Data length/keys:', Array.isArray(data) ? data.length : Object.keys(data || {}).length);
    
    if (!data) return res.status(400).json({ error: 'No data provided' });

    let records = [];
    if (Array.isArray(data)) records = data;
    else if (typeof data === 'object') records = [data];
    else return res.status(400).json({ error: 'Invalid data format. Expected object or array' });

    if (records.length === 0) return res.status(400).json({ error: 'No records provided' });

    console.log('Processing', records.length, 'records');

    const now = new Date();
    const nowIso = now.toISOString();
    records = records.map(r => ({
      ...r,
      timestamp: now,
      created_at: nowIso,
    }));

    console.log('Attempting database insert...');
    let insertedIds = [];
    if (records.length === 1) {
      const result = await coll.insertOne(records[0]);
      insertedIds = [String(result.insertedId)];
      console.log('Single record inserted, ID:', result.insertedId);
    } else {
      const result = await coll.insertMany(records);
      insertedIds = Object.values(result.insertedIds).map(id => String(id));
      console.log('Multiple records inserted, count:', insertedIds.length);
    }

    console.log('=== Success ===');
    return res.status(201).json({
      message: `Successfully stored ${records.length} GI bleeding data record(s) in MongoDB`,
      ids: insertedIds,
      count: records.length,
      status: 'success',
    });
  } catch (e) {
    console.error('=== ERROR DETAILS ===');
    console.error('Error message:', e.message);
    console.error('Error name:', e.name);
    console.error('Error stack:', e.stack);
    console.error('=== END ERROR ===');
    return res.status(500).json({ error: 'Failed to store bulk data in MongoDB', message: String(e) });
  }
}

export default withCors(handler, { methods: ['POST', 'OPTIONS'] });