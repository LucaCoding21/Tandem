# Tandem Development Log

## Project Overview

Expo app with Firebase backend using Anonymous Authentication for iOS only.

## Firebase Configuration

- Project ID: tandem-bbb7c
- Auth Domain: tandem-bbb7c.firebaseapp.com
- Storage Bucket: tandem-bbb7c.firebasestorage.app
- Using Firebase Anonymous Auth (no user signup required)

## Setup Progress

- [x] Created development log
- [x] Initialize Expo project structure
- [x] Install Firebase dependencies for Expo
- [x] Create Firebase configuration file
- [x] Set up Firebase Anonymous Auth
- [x] Create basic Firebase service module

## Expo Firebase Setup Complete

- Expo project initialized with blank template
- Firebase v9+ SDK installed for Expo compatibility
- Firebase configuration files created
- Anonymous authentication service implemented
- Example component created to test Firebase functionality
- Web-compatible Firebase setup

## Project Structure

```
TandemApp/
├── src/
│   ├── components/
│   │   └── FirebaseExample.js    # Test component for Firebase
│   └── services/
│       └── firebaseService.js    # Firebase service module
├── firebase.config.js            # Firebase configuration
└── App.js                        # Main app component
```

## Homepage MVP Implementation Complete

- Auto-login on app start (Anonymous Auth)
- 4 photo picker boxes for date memories
- Title input for date entries
- Native Expo ImagePicker integration
- Firebase Storage for photo uploads
- Firestore integration for date entries
- Clean, minimal design with 2x2 photo grid

## Homepage UI Overhaul (Mock 1:1)

- Replaced `src/components/HomePage.js` UI to match provided mock
- Added header brand, featured card, three thumbnails, and segmented control
- Added two composer sections with hero slot and three thumbs
- Implemented "Print Photos" buttons that alert "Coming"
- Updated background to `#F4EEE6` to match mock

### Data Structure

- USER -> DATES -> { title, photos[], createdAt, userId }
- Photos stored in Firebase Storage with user-specific paths
- 80% JPEG quality for optimal storage/performance balance

## Photo Upload Bug Fixes (Latest)

- Fixed Firebase Storage bucket mismatch (.appspot.com → .firebasestorage.app)
- Fixed Firebase duplicate app initialization error with proper getApps() check
- Reverted ImagePicker API to MediaTypeOptions.Images (MediaType was undefined)
- Improved error handling with better user-friendly messages
- Added authentication checks before upload attempts
- Enhanced error reporting for storage permission and connection issues
- Fixed Firebase initialization to prevent duplicate app errors

## Next Steps

- Test the app with Expo Go
- Verify photo picker and upload functionality works correctly
- Test date entry saving to Firestore
- Deploy to iOS if needed

## Notes

- Expo development (iOS focused)
- No .env file usage
- Anonymous authentication only
- Simple, non-overengineered solutions preferred
- Uses Firebase v9+ modular SDK for better Expo compatibility
