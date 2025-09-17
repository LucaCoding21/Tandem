// HomePage component - Couples dating journal with photo picker
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
} from 'react-native';
import { useFonts } from 'expo-font';
import { DarumadropOne_400Regular } from '@expo-google-fonts/darumadrop-one';
import * as ImagePicker from 'expo-image-picker';
import firebaseService from '../services/firebaseService';
import { Ionicons } from '@expo/vector-icons';
import CalendarPage from './CalendarPage';

// UI helpers for the new homepage layout
const formatPrettyDate = (date) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
};

const PrintPhotosButton = ({ style }) => (
  <TouchableOpacity
    style={[styles.printButton, style]}
    onPress={() => Alert.alert('Coming soon!', 'Photo printing will be available shortly.')}
    activeOpacity={0.85}
  >
    <Image
      source={require('../../assets/photo.png')}
      style={styles.printImage}
      resizeMode="contain"
    />
    <Text style={styles.printText}>Print Photos</Text>
  </TouchableOpacity>
);

const FloatingNavBar = ({ currentPage, onPageChange }) => (
  <View style={styles.floatingNav}>
    <View style={styles.navPill}>
      <TouchableOpacity 
        style={[styles.navButton, currentPage === 'home' && styles.navButtonActive]}
        onPress={() => onPageChange('home')}
        activeOpacity={0.7}
      >
        <Ionicons name="home" size={20} color={currentPage === 'home' ? '#000' : '#777'} />
        <Text style={[styles.navLabel, currentPage === 'home' && styles.navLabelActive]}>Home</Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={[styles.navButton, currentPage === 'calendar' && styles.navButtonActive]}
        onPress={() => onPageChange('calendar')}
        activeOpacity={0.7}
      >
        <Ionicons name="calendar" size={20} color={currentPage === 'calendar' ? '#000' : '#777'} />
        <Text style={[styles.navLabel, currentPage === 'calendar' && styles.navLabelActive]}>Calendar</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const ImageSlot = ({ uri, onPick, large }) => (
  <TouchableOpacity style={[large ? styles.heroSlot : styles.thumbSlot]} onPress={onPick}>
    {uri ? (
      <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
    ) : (
      <View style={styles.plusWrap}>
        <Text style={styles.plus}>+</Text>
      </View>
    )}
  </TouchableOpacity>
);


const normalizePhotos = (photos) => {
  const normalized = [null, null, null, null];
  if (!Array.isArray(photos)) {
    return normalized;
  }

  for (let i = 0; i < normalized.length; i += 1) {
    const value = photos[i];
    if (typeof value === 'string') {
      normalized[i] = value;
    } else if (value && typeof value === 'object') {
      normalized[i] = value.url || null;
    }
  }

  return normalized;
};

const DateEntry = ({ entry, onPickImage, user }) => {
  const photos = normalizePhotos(entry.photos);
  const date = new Date(entry.id);
  const dateLabel = formatPrettyDate(date);

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitleInput}>{entry.title || 'Add title'}</Text>
      <Text style={styles.sectionDate}>{dateLabel}</Text>

      <ImageSlot uri={photos[0]} onPick={() => onPickImage(0)} large />

      <View style={styles.rowBetween}>
        <ImageSlot uri={photos[1]} onPick={() => onPickImage(1)} />
        <ImageSlot uri={photos[2]} onPick={() => onPickImage(2)} />
        <ImageSlot uri={photos[3]} onPick={() => onPickImage(3)} />
        <PrintPhotosButton />
      </View>
    </View>
  );
};

const HomePage = () => {
  const [fontsLoaded] = useFonts({
    DarumadropOne_400Regular,
  });
  
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [slots, setSlots] = useState([null, null, null, null]);
  const [allDates, setAllDates] = useState([]);
  const [currentDateId, setCurrentDateId] = useState('');
  const [currentPage, setCurrentPage] = useState('home');
  const titleTimeoutRef = useRef(null);
  const versionRef = useRef(0);

  // Follow auth pattern from FirebaseExample: listen to auth changes
  useEffect(() => {
    const unsubscribe = firebaseService.onAuthStateChanged(async (current) => {
      setUser(current);
      if (!current) {
        try {
          await firebaseService.signInAnonymously();
        } catch (error) {
          console.error('Anonymous sign-in failed:', error);
          Alert.alert('Error', 'Failed to sign in: ' + error.message);
        }
      } else {
        setIsLoading(true);
        try {
          await initializeTodaysEntry(current.uid);
          await loadAllDates(current.uid);
        } catch (e) {
          console.log('Failed to load data', e);
        } finally {
          setIsLoading(false);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const initializeTodaysEntry = async (userId) => {
    const today = new Date().toISOString().split('T')[0];
    setCurrentDateId(today);
    
    // Check if today's entry already exists
    const existingEntry = await firebaseService.getTodaysDateEntry(userId);
    if (existingEntry) {
      setTitle(existingEntry.title || '');
      versionRef.current = existingEntry.version || 0;
      if (existingEntry.photos && existingEntry.photos.length > 0) {
        const updated = [null, null, null, null];
        existingEntry.photos.forEach((p, i) => {
          if (i < 4 && p) updated[i] = p.url || p;
        });
        setSlots(updated);
      }
    } else {
      // Create new entry for today
      setTitle('');
      setSlots([null, null, null, null]);
      versionRef.current = 0;
    }
  };

  const loadAllDates = async (userId) => {
    try {
      const dates = await firebaseService.getUserDates(userId);
      // Filter out today's date since we show it separately
      const today = new Date().toISOString().split('T')[0];
      const otherDates = dates.filter(date => date.id !== today);
      // Sort by date descending (newest first)
      otherDates.sort((a, b) => new Date(b.id) - new Date(a.id));
      setAllDates(otherDates);
    } catch (error) {
      console.error('Error loading all dates:', error);
    }
  };

  const ensureDoc = useCallback(async () => {
    if (!user) return null;
    const today = new Date().toISOString().split('T')[0];
    const existing = await firebaseService.getTodaysDateEntry(user.uid);
    if (!existing) {
      await firebaseService.createTodaysDateEntry(user.uid, {
        title: title || '',
        photos: [null, null, null, null],
        photoCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });
    }
    return today;
  }, [user, title]);

  const pickImage = async (index) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) {
        if (!user) return;
        const ensuredDay = await ensureDoc();
        const uri = result.assets[0].uri;
        const url = await firebaseService.uploadPhotoToSlot(user.uid, uri, index);
        const next = [...slots];
        next[index] = url;
        setSlots(next);
        const dayId = ensuredDay || currentDateId || new Date().toISOString().split('T')[0];
        await firebaseService.updatePhotoSlot(user.uid, dayId, index, {
          slot: index,
          url,
          uploadedAt: new Date(),
        });
        // Reload all dates to update the list
        await loadAllDates(user.uid);
      }
    } catch (e) {
      console.error('pickImage error', e);
      const errorMessage = e?.message || 'Failed to pick image.';
      Alert.alert('Upload Error', errorMessage);
    }
  };

  const debouncedTitleSave = useCallback(async (newTitle) => {
    if (!user) return;
    await ensureDoc();
    versionRef.current += 1;
    await firebaseService.updateTodaysDateEntry(user.uid, {
      title: newTitle,
      updatedAt: new Date(),
      version: versionRef.current,
    });
  }, [user, ensureDoc]);

  const handleTitleChange = useCallback((text) => {
    setTitle(text);
    if (titleTimeoutRef.current) clearTimeout(titleTimeoutRef.current);
    titleTimeoutRef.current = setTimeout(() => {
      debouncedTitleSave(text);
    }, 600);
  }, [debouncedTitleSave]);

  const handleDateImagePick = async (dateId, index) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) {
        if (!user) return;
        const uri = result.assets[0].uri;
        const url = await firebaseService.uploadPhotoToSlot(user.uid, uri, index);
        await firebaseService.updatePhotoSlot(user.uid, dateId, index, {
          slot: index,
          url,
          uploadedAt: new Date(),
        });
        // Reload all dates to update the list
        await loadAllDates(user.uid);
      }
    } catch (e) {
      console.error('pickImage error', e);
      const errorMessage = e?.message || 'Failed to pick image.';
      Alert.alert('Upload Error', errorMessage);
    }
  };

  if (!fontsLoaded || isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>
          {!fontsLoaded ? 'Loading fonts...' : 'Signing you in...'}
        </Text>
      </View>
    );
  }

  const renderCurrentPage = () => {
    if (currentPage === 'calendar') {
      return <CalendarPage user={user} />;
    }
    
    return (
      <ScrollView style={styles.container}>
        <View style={styles.brandContainer}>
          <Image source={require('../../assets/heart.png')} style={styles.heartImage} />
          <View style={styles.brandTextContainer}>
            <Text style={styles.brandLeft}>TAN</Text>
            <Text style={styles.brandMiddle}>DEM</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <TextInput
            style={styles.sectionTitleInput}
            placeholder="Boiling Point Date!"
            value={title}
            onChangeText={handleTitleChange}
          />
          <Text style={styles.sectionDate}>{formatPrettyDate(new Date())}</Text>

          <ImageSlot uri={slots[0]} onPick={() => pickImage(0)} large />

          <View style={styles.rowBetween}>
            <ImageSlot uri={slots[1]} onPick={() => pickImage(1)} />
            <ImageSlot uri={slots[2]} onPick={() => pickImage(2)} />
            <ImageSlot uri={slots[3]} onPick={() => pickImage(3)} />
            <PrintPhotosButton />
          </View>
        </View>

        {/* Show all existing dates */}
        {allDates.map((entry) => (
          <DateEntry
            key={entry.id}
            entry={entry}
            onPickImage={(index) => handleDateImagePick(entry.id, index)}
            user={user}
          />
        ))}
      </ScrollView>
    );
  };

  return (
    <View style={styles.pageContainer}>
      {renderCurrentPage()}
      
      <FloatingNavBar 
        currentPage={currentPage} 
        onPageChange={setCurrentPage} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  pageContainer: {
    flex: 1,
    backgroundColor: '#F4EEE6',
  },
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 100, // Space for floating nav
    backgroundColor: '#F4EEE6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  brandTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  brandLeft: {
    fontFamily: 'DarumadropOne_400Regular',
    fontSize: 48,
    letterSpacing: 1,
    color: '#000',
  },
  brandMiddle: {
    fontFamily: 'DarumadropOne_400Regular',
    fontSize: 48,
    letterSpacing: 1,
    color: '#000',
  },
  heartImage: {
    position: 'absolute',
    top: -2,
    left: '50%',
    marginLeft: -35, // Center the heart
    zIndex: 1,
    width: 70,
    height: 70,
    opacity: 0.9,
  },
  sectionCard: {
    backgroundColor: 'transparent',
    padding: 16,
    marginBottom: 22,
  },
  highlightTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#b85c6d',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#5b5b5b',
    marginBottom: 6,
  },
  sectionTitleInput: {
    fontSize: 18,
    fontWeight: '700',
    color: '#b85c6d',
    marginBottom: 6,
    paddingVertical: 2,
  },
  sectionDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
    marginBottom: 12,
  },
  heroSlot: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#EFEDE9',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    marginBottom: 12,
  },
  thumbSlot: {
    width: 70,
    height: 70,
    borderRadius: 10,
    backgroundColor: '#EFEDE9',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
  },
  plusWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    fontSize: 26,
    color: '#a7a7a7',
  },
  rowBetween: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  printButton: {
    width: 85,
    height: 85,
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E1E1',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  printImage: {
    width: 46,
    height: 46,
    marginBottom: 4,
  },
  printText: {
    fontSize: 12,
    color: '#777',
    fontFamily: 'DarumadropOne_400Regular',
  },
  segmentedWrap: {
    alignItems: 'center',
    marginBottom: 16,
  },
  segmentedInner: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 6,
    flexDirection: 'row',
    width: 240,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  segmentButton: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentActive: {
    backgroundColor: '#F2F2F2',
  },
  segmentLabel: {
    color: '#777',
    fontWeight: '600',
  },
  segmentActiveLabel: {
    color: '#000',
  },
  floatingNav: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  navPill: {
    backgroundColor: '#fff',
    borderRadius: 30,
    padding: 8,
    flexDirection: 'row',
    width: 280,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 8,
  },
  navButton: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  navButtonActive: {
    backgroundColor: '#F2F2F2',
  },
  navLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#777',
    fontFamily: 'DarumadropOne_400Regular',
  },
  navLabelActive: {
    color: '#000',
    fontFamily: 'DarumadropOne_400Regular',
  },
});

export default HomePage;
