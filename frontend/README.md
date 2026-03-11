# Ragath Frontend

React application built with TypeScript and Craco.

## Getting Started

### Install Dependencies

```bash
npm install
```

### Environment Variables

Create a `.env` file in the frontend directory with the following variable:

```bash
REACT_APP_SERVICE_ENDPOINT=https://your-api-gateway-url.execute-api.region.amazonaws.com/stage
# or for localhost testing, use the deployed api id against localstack
# (app id can change between deployments, list apis in localstack container with: awslocal apigateway get-rest-apis
# export APP_ID=aof2ocsr7j
# export REACT_APP_SERVICE_ENDPOINT=http://localhost.localstack.cloud:4566/restapis/$APP_ID/local
```

This should point to your AWS API Gateway endpoint for the backend service.

### Start Development Server

```bash
npm start
```

This will start the development server using Craco. The app will be available at [http://localhost:3000](http://localhost:3000).

### Build for Production

```bash
npm run build
```

### Run Tests

```bash
npm test
```

## Project Structure

- `src/App.tsx` - Main application component with text input and send button
- `src/config.ts` - Configuration file that reads `REACT_APP_SERVICE_ENDPOINT` environment variable
- `src/index.tsx` - Application entry point
- `craco.config.js` - Craco configuration
- `package.json` - Dependencies and scripts

## API Configuration

The app uses `REACT_APP_SERVICE_ENDPOINT` environment variable to configure the backend API endpoint. You can access it via:

```typescript
import { config, getApiUrl } from './config';

// Get the base endpoint
const endpoint = config.serviceEndpoint;

// Get a full URL for an API path
const queryUrl = getApiUrl('/query');
```
