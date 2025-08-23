# UberGI Project

This is the UberGI project. This site will allow physicians to input a specific scenario, as well as different input values to simulate different test cases.

Disclaimer: There is some commented code that was initially AI generated. If the code is commented out you can assume it is unnecessary and delete as needed.

## 🚀 Getting Started

**All development and setup should be done from the `ubergi/` directory.**

### Quick Start

**Start the development environment:**

```bash
npm run dev
```

**Start the production environment:**

```bash
npm run build
```

## What's Inside

- **Frontend**: React application in `pages/`
- **Backend**: Next.js backend in `pages/api/` and `lib/`

### Project Structure

```
ubergi/
├── public/             # Static assets
└── package.json        # Node.js dependencies
```

### Development

The file structure MUST contain the `pages/` and `api/` folders for Next.js to recognize the app structure. Any other extra files added is okay.

## Environment Variables

In order for the mongodb connection to work on dev, you must input your own MongoDB credentials in a separate `.env` file and label them as follows:

```
MONGO_USER =
MONGO_PASSWORD =
MONGO_CLUSTER=
MONGO_DB=
MONGO_COLLECTION=
ALLOWED_ORIGINS=

MONGODB_URI=
```

If you want to label them differently, make sure to change the appropriate names in `lib/cors.js`, `lib/mongo.js`, and `pages/api/submit-gi-data-bulk.js`

## Deploying to Vercel

The app is already currently deployed on a Vercel server by me (TanavP2112). If you want to host it yourself, send me an email at tanavp2@illinois.edu requesting access. The environment variables above will now apply to your personal vercel deployment.

## 🔧 Current Issues and Bugs

There is currently and issue where the generated paragraph is not showing in the combination preview. The paragraph generator is also incomplete as all the input variables are currently not included. The tabulate button and respective functions should be removed as it is unnecessary for the final product. You may use its current state for any debugging purposes.
