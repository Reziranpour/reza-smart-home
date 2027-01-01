import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

interface DashboardProps {
  temperature?: number;
  humidity?: number;
  relayState?: boolean;
  isConnected?: boolean;
  onRefresh?: () => void;
  onNavigateToRelay?: () => void;
  onNavigateToHistory?: () => void;
}

export const DashboardScreen: React.FC<DashboardProps> = ({
  temperature = 0,
  humidity = 0,
  relayState = false,
  isConnected = false,
  onRefresh,
  onNavigateToRelay,
  onNavigateToHistory,
}) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* هدر و وضعیت اتصال */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>خانه هوشمند رضا</Text>
          <Text style={styles.subGreeting}>کنترلر مرکزی ESP32</Text>
        </View>
        <View style={[styles.statusBadge, isConnected ? styles.badgeConnected : styles.badgeDisconnected]}>
          <View style={[styles.dot, { backgroundColor: isConnected ? '#66BB6A' : '#EF5350' }]} />
          <Text style={styles.statusText}>{isConnected ? 'متصل' : 'آفلاین / AP'}</Text>
        </View>
      </View>

      {/* کارت‌های سنسورها (دما و رطوبت) */}
      <View style={styles.sensorRow}>
        <View style={styles.sensorCard}>
          <Text style={styles.sensorIcon}>🌡️</Text>
          <Text style={styles.sensorLabel}>دمای محیط</Text>
          <Text style={styles.sensorValue}>{temperature > 0 ? `${temperature}°C` : '--'}</Text>
          <Text style={styles.sensorSub}>سنسور DHT11 (GPIO4)</Text>
        </View>

        <View style={styles.sensorCard}>
          <Text style={styles.sensorIcon}>💧</Text>
          <Text style={styles.sensorLabel}>رطوبت هوا</Text>
          <Text style={styles.sensorValue}>{humidity > 0 ? `${humidity}%` : '--'}</Text>
          <Text style={styles.sensorSub}>محیط داخلی</Text>
        </View>
      </View>

      {/* کارت وضعیت رله */}
      <View style={[styles.relayCard, relayState ? styles.relayCardOn : styles.relayCardOff]}>
        <View style={styles.relayInfo}>
          <Text style={styles.relayTitle}>وضعیت رله (GPIO 18)</Text>
          <Text style={styles.relayStatusVal}>
            {relayState ? 'روشن (Active)' : 'خاموش (Inactive)'}
          </Text>
        </View>
        <View style={[styles.relayIndicatorDot, { backgroundColor: relayState ? '#66BB6A' : '#757575' }]} />
      </View>

      {/* دکمه‌های ناوبری سریع */}
      <View style={styles.actionContainer}>
        <TouchableOpacity style={styles.primaryButton} onPress={onNavigateToRelay} activeOpacity={0.8}>
          <Text style={styles.primaryButtonText}>⚡ ورود به پنل کنترل رله</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={onNavigateToHistory} activeOpacity={0.8}>
          <Text style={styles.secondaryButtonText}>📊 مشاهده لاگ‌ها و تاریخچه واقعی</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh} activeOpacity={0.8}>
          <Text style={styles.refreshButtonText}>🔄 بروزرسانی وضعیت</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 10,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subGreeting: {
    fontSize: 13,
    color: '#AAAAAA',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeConnected: {
    backgroundColor: 'rgba(102, 187, 106, 0.15)',
    borderColor: '#66BB6A',
  },
  badgeDisconnected: {
    backgroundColor: 'rgba(239, 83, 80, 0.15)',
    borderColor: '#EF5350',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sensorRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  sensorCard: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333333',
  },
  sensorIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  sensorLabel: {
    fontSize: 14,
    color: '#AAAAAA',
    marginBottom: 6,
  },
  sensorValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  sensorSub: {
    fontSize: 11,
    color: '#777777',
  },
  relayCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#333333',
  },
  relayCardOn: {
    borderColor: '#66BB6A',
  },
  relayCardOff: {
    borderColor: '#444444',
  },
  relayInfo: {
    flex: 1,
  },
  relayTitle: {
    fontSize: 14,
    color: '#AAAAAA',
    marginBottom: 4,
  },
  relayStatusVal: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  relayIndicatorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  actionContainer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#334155',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '600',
  },
  refreshButton: {
    backgroundColor: 'transparent',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#475569',
  },
  refreshButtonText: {
    color: '#94A3B8',
    fontSize: 14,
  },
});
export default DashboardScreen;
