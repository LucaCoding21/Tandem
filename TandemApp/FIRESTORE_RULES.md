# Firebase Security Rules Setup

## Issue

The app is getting "Missing or insufficient permissions" errors when trying to save to Firestore and upload photos to Storage.

## Solution

You need to configure both Firestore and Storage security rules in your Firebase Console.

## Steps to Fix:

### 1. Firestore Rules

1. **Go to Firebase Console**

   - Visit: https://console.firebase.google.com/
   - Select your project: `tandem-bbb7c`

2. **Navigate to Firestore Database**

   - Click on "Firestore Database" in the left sidebar
   - Click on the "Rules" tab

3. **Update Firestore Security Rules**
   Replace the existing rules with this:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow anonymous users to read and write to userTexts collection
    match /userTexts/{document} {
      allow read, write: if request.auth != null;
    }

    // Allow anonymous users to read and write to test collection
    match /test/{document} {
      allow read, write: if request.auth != null;
    }

    // Allow users to access their own profile and days
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      // Allow users to access their own days
      match /days/{dayId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

4. **Publish the Firestore Rules**
   - Click "Publish" button
   - Wait for the rules to be deployed

### 2. Storage Rules

1. **Navigate to Storage**

   - Click on "Storage" in the left sidebar
   - Click on the "Rules" tab

2. **Update Storage Security Rules**
   Replace the existing rules with this:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow authenticated users to upload photos to their own folder
    match /photos/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

3. **Publish the Storage Rules**
   - Click "Publish" button
   - Wait for the rules to be deployed

## What These Rules Do:

**Firestore:**

- Allow any authenticated user (including anonymous) to read and write to the `userTexts`, `test`, and `dates` collections

**Storage:**

- Allow authenticated users to upload photos only to their own user folder (`photos/{userId}/`)
- Prevent users from accessing other users' photos

## Alternative (Less Secure - Development Only):

If you want to allow all access for development:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

⚠️ **Warning**: The alternative rules allow anyone to read/write your entire database. Only use for development!

## After Updating Rules:

1. Save and publish the rules
2. Restart your Expo app
3. The permission errors should be resolved
