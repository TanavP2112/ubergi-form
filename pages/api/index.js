// pages/api/index.js
import { getCollection } from '../../../lib/mongo';
import { withCors } from '../../../lib/cors';

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const coll = await getCollection();
    const items = await coll.find({}, { sort: { timestamp: -1 } }).toArray();
    const data = items.map(it => ({ ...it, _id: String(it._id) }));
    return res.status(200).json({ data, count: data.length, status: 'success' });
  } catch (e) {
    console.error('Error retrieving data:', e);
    return res.status(500).json({ error: 'Failed to retrieve data from MongoDB', message: String(e) });
  }
}

export default withCors(handler, { methods: ['GET', 'OPTIONS'] });