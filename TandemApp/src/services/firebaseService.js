// Firebase service for Tandem app (Expo)
// Handles Firebase Anonymous Authentication

import { 
  signInAnonymously, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  query,
  where,
  orderBy,
  getDocs,
  setDoc
} from 'firebase/firestore';
import { 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from 'firebase/storage';
import { auth, db, storage } from '../../firebase.config';

class FirebaseService {
  constructor() {
    this.auth = auth;
    this.db = db;
    this.storage = storage;
  }

  // Initialize Firebase Anonymous Auth
  async signInAnonymously() {
    try {
      const userCredential = await signInAnonymously(this.auth);
      console.log('Anonymous user signed in:', userCredential.user.uid);
      return userCredential.user;
    } catch (error) {
      console.error('Anonymous sign-in failed:', error);
      throw error;
    }
  }

  // Get current user
  getCurrentUser() {
    return this.auth.currentUser;
  }

  // Check if user is signed in
  isSignedIn() {
    return this.auth.currentUser !== null;
  }

  // Sign out current user
  async signOut() {
    try {
      await signOut(this.auth);
      console.log('User signed out');
    } catch (error) {
      console.error('Sign out failed:', error);
      throw error;
    }
  }

  // Listen to auth state changes
  onAuthStateChanged(callback) {
    return onAuthStateChanged(this.auth, callback);
  }

  // Firestore methods
  getFirestore() {
    return this.db;
  }

  // Create a document in Firestore
  async createDocument(collectionName, data) {
    try {
      const docRef = await addDoc(collection(this.db, collectionName), data);
      console.log('Document created with ID:', docRef.id);
      return docRef;
    } catch (error) {
      console.error('Error creating document:', error);
      throw error;
    }
  }

  // Save user text (auto-save functionality)
  async saveUserText(userId, text) {
    try {
      const data = {
        text: text,
        userId: userId,
        timestamp: new Date().toISOString(),
      };
      
      const docRef = await addDoc(collection(this.db, 'userTexts'), data);
      console.log('User text saved with ID:', docRef.id);
      return docRef;
    } catch (error) {
      console.error('Error saving user text:', error);
      throw error;
    }
  }

  // Read a document from Firestore
  async getDocument(collectionName, docId) {
    try {
      const docRef = doc(this.db, collectionName, docId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      } else {
        console.log('No such document!');
        return null;
      }
    } catch (error) {
      console.error('Error getting document:', error);
      throw error;
    }
  }

  // Update a document in Firestore
  async updateDocument(collectionName, docId, data) {
    try {
      const docRef = doc(this.db, collectionName, docId);
      await updateDoc(docRef, data);
      console.log('Document updated');
    } catch (error) {
      console.error('Error updating document:', error);
      throw error;
    }
  }

  // Delete a document from Firestore
  async deleteDocument(collectionName, docId) {
    try {
      const docRef = doc(this.db, collectionName, docId);
      await deleteDoc(docRef);
      console.log('Document deleted');
    } catch (error) {
      console.error('Error deleting document:', error);
      throw error;
    }
  }

  // Listen to a collection
  listenToCollection(collectionName, callback) {
    return onSnapshot(collection(this.db, collectionName), callback);
  }

  // Listen to a document
  listenToDocument(collectionName, docId, callback) {
    const docRef = doc(this.db, collectionName, docId);
    return onSnapshot(docRef, callback);
  }

  // Upload photo to Firebase Storage with deterministic slot path
  async uploadPhotoToSlot(userId, photoUri, slotIndex) {
    try {
      // Check if user is authenticated
      if (!this.auth.currentUser) {
        throw new Error('User not authenticated');
      }

      // Fetch the image as blob
      const blob = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.onload = function () {
          resolve(xhr.response);
        };
        xhr.onerror = function () {
          reject(new TypeError('Failed to fetch file for upload'));
        };
        xhr.responseType = 'blob';
        xhr.open('GET', photoUri, true);
        xhr.send(null);
      });
      
      const today = new Date().toISOString().split('T')[0];
      const fileName = `photos/${userId}/${today}/slot_${slotIndex}.jpg`;
      const storageRef = ref(this.storage, fileName);
      
      // Upload the blob to Firebase Storage
      await uploadBytes(storageRef, blob);
      
      // Clean up blob if it has close method
      if (blob && typeof blob.close === 'function') {
        blob.close();
      }
      
      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);
      
      console.log('Photo uploaded to slot:', slotIndex, downloadURL);
      return downloadURL;
    } catch (error) {
      const message = error?.message || 'Unknown error';
      const code = error?.code || 'no-code';
      const serverResponse = error?.serverResponse || error?.customData?.serverResponse;
      console.error('Error uploading photo to slot:', code, message, serverResponse || '');
      
      // Provide more specific error messages
      if (code === 'storage/unauthorized') {
        throw new Error('Storage permission denied. Please check your Firebase Storage rules.');
      } else if (code === 'storage/unknown') {
        throw new Error('Storage upload failed. Please check your internet connection and try again.');
      } else {
        throw new Error(`Upload failed: ${message}`);
      }
    }
  }

  // Legacy method for backward compatibility
  async uploadPhoto(userId, photoUri, photoIndex) {
    return this.uploadPhotoToSlot(userId, photoUri, photoIndex);
  }

  // Create today's date entry (lazy creation)
  async createTodaysDateEntry(userId, data) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const docRef = doc(this.db, 'users', userId, 'days', today);
      await setDoc(docRef, data);
      console.log('Date entry created for:', today);
      return docRef;
    } catch (error) {
      console.error('Error creating date entry:', error);
      throw error;
    }
  }

  // Update today's date entry (for title changes)
  async updateTodaysDateEntry(userId, updateData) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const docRef = doc(this.db, 'users', userId, 'days', today);
      await updateDoc(docRef, updateData);
      console.log('Date entry updated for:', today);
      return docRef;
    } catch (error) {
      console.error('Error updating date entry:', error);
      throw error;
    }
  }

  // Update photo slot in today's entry
  async updatePhotoSlot(userId, dayId, slotIndex, photoData) {
    try {
      const targetDay = dayId || new Date().toISOString().split('T')[0];
      const docRef = doc(this.db, 'users', userId, 'days', targetDay);
      
      // Get current document to update photos array
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        throw new Error('Document does not exist');
      }
      
      const currentData = docSnap.data();
      const existing = Array.isArray(currentData.photos) ? currentData.photos.slice(0, 4) : [];
      
      // Normalize to fixed length with no undefined values
      const normalized = [null, null, null, null];
      for (let i = 0; i < 4; i += 1) {
        const value = existing[i];
        normalized[i] = typeof value === 'undefined' ? null : value;
      }
      
      // Update the specific slot
      normalized[slotIndex] = photoData || null;
      
      // Calculate photo count (non-null entries)
      const photoCount = normalized.filter((photo) => photo !== null).length;
      
      await updateDoc(docRef, {
        photos: normalized,
        photoCount: photoCount,
        updatedAt: new Date(),
      });
      
      console.log('Photo slot updated:', slotIndex);
      return docRef;
    } catch (error) {
      console.error('Error updating photo slot:', error);
      throw error;
    }
  }

  // Legacy method for backward compatibility
  async saveDateEntry(userId, title, photos) {
    const data = {
      title: title || '',
      photos: photos,
      photoCount: photos.length,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return this.createTodaysDateEntry(userId, data);
  }

  // Get user's date entries (all days)
  async getUserDates(userId) {
    try {
      const daysRef = collection(this.db, 'users', userId, 'days');
      const q = query(daysRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const dates = [];
      querySnapshot.forEach((doc) => {
        dates.push({ id: doc.id, ...doc.data() });
      });
      
      return dates;
    } catch (error) {
      console.error('Error getting user dates:', error);
      throw error;
    }
  }

  // Get today's date entry
  async getTodaysDateEntry(userId) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const docRef = doc(this.db, 'users', userId, 'days', today);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      } else {
        return null;
      }
    } catch (error) {
      console.error('Error getting today\'s date entry:', error);
      throw error;
    }
  }
}

// Export singleton instance
export default new FirebaseService();
