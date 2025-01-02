# Firestore Seed Data

This directory contains the initial data that will be loaded into your Firestore database when you first deploy the application.

## Structure

- `firestore-data.json`: Contains the initial data structure for your Firestore database
- `import-data.js`: Script to import the data into Firestore

## Data Format

The data is structured in a way that matches Firestore's hierarchical nature:

```json
{
  "__collections__": {
    "collectionName": {
      "documentId": {
        "field": "value",
        "__collections__": {
          // Optional nested collections
        }
      }
    }
  }
}
```

## Special Types

The import script handles special Firestore types:

- Timestamps: Use the following format:
  ```json
  {
    "__type__": "timestamp",
    "value": "2024-01-01T00:00:00Z"
  }
  ```

## Modifying Seed Data

To modify the seed data:

1. Edit `firestore-data.json`
2. Follow the existing structure
3. The changes will be applied on the next deployment

## Default Data

The seed data includes:
- An admin user
- An example sales script

This ensures that the application is immediately usable after deployment.
