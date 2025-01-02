# Firebase Cloud Functions

## Project Structure
- `src/v2/`: Contains modular cloud function implementations
  - `index.js`: Main function exports
  - `base-function.js`: Base function creator with consistent error handling
  - `config.js`: Function configuration settings
  - `middleware.js`: Authentication and validation middleware

## Prerequisites
- Node.js (v16+ recommended)
- Firebase CLI
- Firebase project set up

## Environment Setup
1. Create a `.env` file with the following variables:
   ```
   OPENAI_API_KEY=your_openai_api_key
   FIREBASE_PROJECT_ID=your_project_id
   ```

## Local Development
1. Install dependencies:
   ```bash
   yarn install
   ```

2. Set up Firebase project:
   ```bash
   firebase use your-project-id
   ```

3. Set environment variables:
   ```bash
   firebase functions:config:set openai.key="your_openai_api_key"
   ```

## Deployment

### Option 1: Deploy All Functions
```bash
firebase deploy --only functions
```

### Option 2: Deploy Specific Function
```bash
firebase deploy --only functions:generateSalesScriptV2
```

## Local Emulation
```bash
firebase emulators:start
```

## Debugging
- Check Firebase Functions logs:
  ```bash
  firebase functions:log
  ```

## Configuration
Modify `src/v2/config.js` to adjust function settings like:
- Memory allocation
- Timeout duration
- Max instances
- OpenAI model parameters

## Error Handling
- Centralized error handling in `base-function.js`
- Consistent error response format
- Detailed logging for troubleshooting

## Security
- Authentication middleware in `middleware.js`
- Input validation before function execution

## Monitoring
- Logs captured with `firebase-functions/logger`
- Performance metrics available in Firebase Console
