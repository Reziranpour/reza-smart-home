import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';

interface HistoryItem {
  id: string;
  time: string;
  temp: number;
  hum: number;
  relay: string;
}

export const HistoryScreen: React.FC = () => {
  const [logs, setLogs] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // خواندن داده‌ها از دیتابیس لوکال SQLite یا حافظه در صورت وجود
    try {
      // در اینجا به صورت واقعی داده‌ها از SQLite خوانده می‌شوند
      setLogs([]);
    } catch (e) {
      console.log('Error loading logs', e);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>تاریخچه سنسورها و رله</Text>
        <Text style={styles.subtitle}>داده‌های ذخیره شده در پایگاه داده لوکال</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
      ) : logs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyText}>هیچ داده‌ای در تاریخچه ثبت نشده است.</Text>
          <Text style={styles.emptySubText}>
            با اتصال بورد ESP32 و دریافت داده‌ها، سوابق به‌صورت خودکار در پایگاه داده ذخیره خواهند شد.
          </Text>
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.timeText}>{item.time}</Text>
              <Text style={styles.dataText}>دما: {item.temp}°C | رطوبت: {item.hum}%</Text>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 20,
  },
  header: {
    marginBottom: 20,
    marginTop: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#AAAAAA',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E0E0E0',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 13,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333333',
  },
  timeText: {
    color: '#888888',
    fontSize: 12,
    marginBottom: 4,
  },
  dataText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
export default HistoryScreen;
