# GI Bleeding Backend

This is the backend API for the GI Bleeding Decision Support System.

## Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Environment Variables

Copy the example environment file and configure your MongoDB credentials:

```bash
cp env.example .env
```

Edit `.env` and add your actual MongoDB credentials:

```
MONGO_USER=your_actual_username
MONGO_PASSWORD=your_actual_password
```

### 3. Run the Backend

```bash
python run_backend.py
```

## Security Notes

- **Never commit your `.env` file to Git**
- The `.env` file is already in `.gitignore`
- Use `env.example` as a template for required environment variables
- All sensitive credentials are loaded from environment variables

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/submit-gi-data` - Submit single GI data record
- `POST /api/submit-gi-data-bulk` - Submit multiple GI data records
- `GET /api/gi-data` - Get all GI data records
- `GET /api/gi-data/<id>` - Get specific GI data record by ID
