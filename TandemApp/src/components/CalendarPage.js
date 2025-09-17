// Calendar page component
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Modal, Dimensions, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import firebaseService from '../services/firebaseService';

const monthLabel = (date) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
};

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const toId = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const normalizePhotos = (photos) => {
  const normalized = [null, null, null, null];
  if (!Array.isArray(photos)) return normalized;
  for (let i = 0; i < 4; i += 1) {
    const value = photos[i];
    if (typeof value === 'string') normalized[i] = value;
    else if (value && typeof value === 'object') normalized[i] = value.url || null;
  }
  return normalized;
};

const DayThumb = ({ uri }) => (
  <View style={styles.dayThumbWrap}>
    {uri ? (
      <Image source={{ uri }} style={styles.dayThumbImg} />
    ) : (
      <View style={styles.dayEmpty} />
    )}
  </View>
);

const CalendarPage = ({ user }) => {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dates, setDates] = useState([]);
  const [viewer, setViewer] = useState({ visible: false, entry: null, photos: [] });

  const loadDates = useCallback(async () => {
    if (!user) return;
    try {
      const all = await firebaseService.getUserDates(user.uid);
      setDates(all || []);
    } catch (e) {
      console.log('Failed loading dates for calendar', e);
    }
  }, [user]);

  useEffect(() => {
    loadDates();
  }, [loadDates]);

  const entryMap = useMemo(() => {
    const map = {};
    dates.forEach((entry) => {
      map[entry.id] = entry;
    });
    return map;
  }, [dates]);

  const grid = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const first = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0).getDate();
    const startOffset = first.getDay(); // 0..6 (Sun..Sat)
    const cells = [];
    // Leading blanks
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    // Days
    for (let day = 1; day <= lastDay; day += 1) {
      cells.push(new Date(year, month, day));
    }
    // Pad to full weeks
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [currentMonth]);

  const openViewer = (entry) => {
    if (!entry) return;
    const photos = normalizePhotos(entry.photos);
    setViewer({ visible: true, entry, photos });
  };

  const closeViewer = () => setViewer({ visible: false, entry: null, photos: [] });

  const changeMonth = (delta) => {
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    setCurrentMonth(new Date(y, m + delta, 1));
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#444" />
        </TouchableOpacity>
        <Text style={styles.title}>{monthLabel(currentMonth)}</Text>
        <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-forward" size={22} color="#444" />
        </TouchableOpacity>
      </View>

      <View style={styles.weekRow}>
        {['S','M','T','W','T','F','S'].map((d, index) => (
          <Text key={`weekday-${index}`} style={styles.weekLabel}>{d}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {grid.map((cell, idx) => {
          if (!cell) return <View key={`blank-${idx}`} style={styles.cellBlank} />;
          const id = toId(cell);
          const entry = entryMap[id];
          const photos = normalizePhotos(entry?.photos || []);
          const thumb = photos.find((p) => !!p) || null;
          return (
            <TouchableOpacity key={`day-${idx}-${id}`} style={styles.cell} onPress={() => entry && openViewer(entry)} activeOpacity={entry ? 0.8 : 1}>
              <Text style={styles.dayNum}>{cell.getDate()}</Text>
              <DayThumb uri={thumb} />
            </TouchableOpacity>
          );
        })}
      </View>

      <Modal visible={viewer.visible} animationType="fade" onRequestClose={closeViewer}>
        <View style={styles.viewerContainer}>
          <TouchableOpacity 
            style={styles.viewerCloseArea} 
            onPress={closeViewer}
            activeOpacity={1}
          >
            <View style={styles.viewerContent}>
              {/* Large main photo */}
              <View style={styles.viewerMainPhoto}>
                {viewer.photos[0] ? (
                  <Image source={{ uri: viewer.photos[0] }} style={styles.viewerImage} resizeMode="cover" />
                ) : (
                  <View style={styles.viewerEmpty}>
                    <Text style={styles.viewerEmptyText}>No photo</Text>
                  </View>
                )}
              </View>
              
              {/* Small circular thumbnails */}
              <View style={styles.viewerThumbnails}>
                {viewer.photos.map((uri, i) => (
                  <TouchableOpacity 
                    key={`thumb-${i}`} 
                    style={[styles.viewerThumb, i === 0 && styles.viewerThumbActive]}
                    onPress={() => {
                      const newPhotos = [...viewer.photos];
                      [newPhotos[0], newPhotos[i]] = [newPhotos[i], newPhotos[0]];
                      setViewer({ ...viewer, photos: newPhotos });
                    }}
                    activeOpacity={0.7}
                  >
                    {uri ? (
                      <Image source={{ uri }} style={styles.viewerThumbImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.viewerThumbEmpty} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 100,
    backgroundColor: '#F4EEE6',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthBtn: {
    padding: 6,
    borderRadius: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#b85c6d',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginTop: 8,
  },
  weekLabel: {
    width: `${100/7}%`,
    textAlign: 'center',
    color: '#777',
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  cell: {
    width: `${100/7}%`,
    aspectRatio: 1,
    padding: 4,
  },
  cellBlank: {
    width: `${100/7}%`,
    aspectRatio: 1,
    padding: 4,
  },
  dayNum: {
    fontSize: 12,
    color: '#555',
    marginBottom: 4,
    textAlign: 'left',
  },
  dayThumbWrap: {
    flex: 1,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#EFEDE9',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  dayThumbImg: {
    width: '100%',
    height: '100%',
  },
  dayEmpty: {
    flex: 1,
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  viewerCloseArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  viewerMainPhoto: {
    width: Dimensions.get('window').width * 0.85,
    height: Dimensions.get('window').width * 0.85,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 30,
  },
  viewerImage: {
    width: '100%',
    height: '100%',
  },
  viewerEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#333',
  },
  viewerEmptyText: {
    color: '#fff',
    fontSize: 16,
  },
  viewerThumbnails: {
    flexDirection: 'row',
    gap: 12,
  },
  viewerThumb: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  viewerThumbActive: {
    borderColor: '#b85c6d',
  },
  viewerThumbImage: {
    width: '100%',
    height: '100%',
  },
  viewerThumbEmpty: {
    flex: 1,
    backgroundColor: '#444',
  },
});

export default CalendarPage;
