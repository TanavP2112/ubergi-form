// pages/api/health.js
import { getCollection } from '../../lib/mongo';
import { withCors } from '../../lib/cors';

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    await getCollection(); // ensures connection ok
    return res.status(200).json({ status: 'healthy', message: 'Backend is running and connected to MongoDB' });
  } catch (e) {
    return res.status(500).json({ status: 'unhealthy', message: 'MongoDB connection failed', error: String(e) });
  }
}

export default withCors(handler, { methods: ['GET', 'OPTIONS'] });