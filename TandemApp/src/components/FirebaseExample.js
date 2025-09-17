// Example component demonstrating Firebase Anonymous Auth (Expo)
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import firebaseService from '../services/firebaseService';

const FirebaseExample = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Listen to auth state changes
    const unsubscribe = firebaseService.onAuthStateChanged((user) => {
      setUser(user);
      if (user) {
        console.log('User is signed in:', user.uid);
      } else {
        console.log('User is signed out');
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      setIsLoading(true);
      await firebaseService.signInAnonymously();
      Alert.alert('Success', 'Signed in anonymously!');
    } catch (error) {
      Alert.alert('Error', 'Failed to sign in: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      await firebaseService.signOut();
      Alert.alert('Success', 'Signed out successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to sign out: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestFirestore = async () => {
    try {
      setIsLoading(true);
      const testData = {
        message: 'Hello from Tandem Expo!',
        timestamp: new Date().toISOString(),
        userId: user?.uid || 'anonymous',
      };
      
      const docRef = await firebaseService.createDocument('test', testData);
      Alert.alert('Success', `Document created with ID: ${docRef.id}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to create document: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tandem Firebase Setup (Expo)</Text>
      
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Auth Status:</Text>
        <Text style={[styles.statusText, { color: user ? '#4CAF50' : '#F44336' }]}>
          {user ? 'Signed In' : 'Signed Out'}
        </Text>
      </View>

      {user && (
        <View style={styles.userInfo}>
          <Text style={styles.userLabel}>User ID:</Text>
          <Text style={styles.userId}>{user.uid}</Text>
        </View>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.signInButton]}
          onPress={handleSignIn}
          disabled={isLoading || user}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Signing In...' : 'Sign In Anonymously'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.signOutButton]}
          onPress={handleSignOut}
          disabled={isLoading || !user}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Signing Out...' : 'Sign Out'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.testButton]}
          onPress={handleTestFirestore}
          disabled={isLoading || !user}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Testing...' : 'Test Firestore'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  statusLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 10,
    color: '#333',
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userInfo: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  userLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
  },
  userId: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'monospace',
  },
  buttonContainer: {
    gap: 15,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  signInButton: {
    backgroundColor: '#4CAF50',
  },
  signOutButton: {
    backgroundColor: '#F44336',
  },
  testButton: {
    backgroundColor: '#2196F3',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default FirebaseExample;