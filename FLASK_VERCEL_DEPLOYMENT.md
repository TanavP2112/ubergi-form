# Flask Backend Deployment on Vercel

This guide explains how to deploy your Flask backend on Vercel.

## Configuration

Your project is now configured to use Flask as the backend API with Vercel hosting:

### Files Structure

```
ubergi/
├── backend/
│   ├── backend.py          # Flask application
│   ├── requirements.txt    # Python dependencies
│   └── ...
├── api/                    # Removed Node.js serverless functions
├── src/                    # React frontend
├── vercel.json            # Vercel configuration
└── ...
```

### Vercel Configuration (`vercel.json`)

```json
{
  "version": 2,
  "builds": [
    {
      "src": "backend/backend.py",
      "use": "@vercel/python"
    },
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": { "distDir": "build" }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/backend/backend.py"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ],
  "functions": {
    "backend/backend.py": {
      "runtime": "python3.9"
    }
  }
}
```

## Environment Variables

Make sure to set these environment variables in your Vercel project settings:

1. Go to your Vercel dashboard
2. Select your project
3. Go to Settings → Environment Variables
4. Add:
   - `MONGO_USER` - Your MongoDB username
   - `MONGO_PASSWORD` - Your MongoDB password

## API Endpoints

Your Flask backend provides these endpoints:

- `GET /api/health` - Health check
- `POST /api/submit-gi-data` - Submit single record
- `POST /api/submit-gi-data-bulk` - Submit multiple records
- `GET /api/gi-data` - Get all records
- `GET /api/gi-data/<id>` - Get specific record

## Testing

### Local Testing

1. Start the Flask backend:

   ```bash
   cd backend
   python backend.py
   ```

2. Test the endpoints:
   ```bash
   node test-flask-local.js
   ```

### Vercel Testing

After deployment, test the live endpoints:

```bash
node test-vercel-api.js
```

## Deployment Steps

1. **Commit your changes** to your repository
2. **Push to GitHub** (or your connected Git provider)
3. **Vercel will automatically deploy** the changes
4. **Set environment variables** in Vercel dashboard if not already done
5. **Test the deployment** using the test script

## Troubleshooting

### 405 Method Not Allowed Error

- Make sure you've removed all Node.js serverless functions from the `api/` folder
- Verify that `vercel.json` is correctly configured to route `/api/*` to `backend/backend.py`
- Check that your Flask app has the correct route decorators

### MongoDB Connection Issues

- Verify environment variables are set in Vercel
- Check that your MongoDB Atlas cluster allows connections from Vercel's IP ranges
- Ensure your MongoDB user has the correct permissions

### CORS Issues

- The Flask app is configured with CORS for both localhost and your Vercel domain
- If you change domains, update the CORS origins in `backend/backend.py`

## Benefits of Flask on Vercel

1. **Familiar Python syntax** - Use your existing Flask knowledge
2. **Full Flask features** - Access to all Flask extensions and middleware
3. **Easy debugging** - Standard Python error messages and logging
4. **Scalable** - Vercel handles the serverless scaling automatically
5. **Cost-effective** - Pay only for what you use

## Local Development

For local development, you can still run the Flask backend separately:

```bash
cd backend
python backend.py
```

The frontend will automatically detect if it's running locally and use `http://localhost:5000` for API calls, or use the Vercel URL when deployed.
