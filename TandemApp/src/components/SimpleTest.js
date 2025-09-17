// Simple test to verify anonymous auth works
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import firebaseService from '../services/firebaseService';

const SimpleTest = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Auto sign in on app start
    const autoSignIn = async () => {
      try {
        const currentUser = await firebaseService.signInAnonymously();
        setUser(currentUser);
        console.log('Auto signed in:', currentUser.uid);
      } catch (error) {
        console.error('Auto sign-in failed:', error);
        Alert.alert('Error', 'Failed to sign in: ' + error.message);
      }
    };

    autoSignIn();
  }, []);

  const handleTestSave = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      await firebaseService.saveUserText(user.uid, 'Test message from app');
      Alert.alert('Success', 'Text saved to Firestore!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase Test</Text>
      
      <Text style={styles.status}>
        Status: {user ? 'Signed In' : 'Not Signed In'}
      </Text>
      
      {user && (
        <Text style={styles.userId}>
          User ID: {user.uid}
        </Text>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={handleTestSave}
        disabled={!user || isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Saving...' : 'Test Save to Firestore'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  status: {
    fontSize: 18,
    marginBottom: 10,
    color: '#333',
  },
  userId: {
    fontSize: 12,
    marginBottom: 30,
    color: '#666',
    fontFamily: 'monospace',
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default SimpleTest;
