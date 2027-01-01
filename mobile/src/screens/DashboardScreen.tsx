import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import { mqttService } from '../api/mqttService';

// نام کاربری و رمز عبوری که در پنل EMQX ساختی را اینجا قرار بده
const MQTT_USER = "rez";
const MQTT_PASS = "1234567890";

export const DashboardScreen = () => {
  const [connected, setConnected] = useState(false);
  const [temp, setTemp] = useState<number | null>(null);
  const [hum, setHum] = useState<number | null>(null);
  const [relay, setRelay] = useState(false);

  useEffect(() => {
    mqttService.setOnStatusChange((status) => {
      setConnected(status);
    });

    mqttService.setOnData((data) => {
      setTemp(data.temp);
      setHum(data.hum);
    });

    mqttService.setOnRelayState((state) => {
      setRelay(state);
    });

    mqttService.connect(MQTT_USER, MQTT_PASS);
  }, []);

  const toggleRelay = () => {
    const newState = !relay;
    setRelay(newState);
    mqttService.setRelay(newState);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.title}>خانه هوشمند رضا</Text>
        <View style={styles.statusBadge}>
          <View style={[styles.statusDot, { backgroundColor: connected ? '#10B981' : '#EF4444' }]} />
          <Text style={styles.statusText}>{connected ? 'آنلاین (MQTT)' : 'در حال اتصال...'}</Text>
        </View>
      </View>

      <View style={styles.cardContainer}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>دما</Text>
          <Text style={styles.cardValue}>{temp !== null ? `${temp} °C` : '--'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>رطوبت</Text>
          <Text style={styles.cardValue}>{hum !== null ? `${hum} %` : '--'}</Text>
        </View>
      </View>

      <View style={styles.controlSection}>
        <Text style={styles.sectionTitle}>کنترل رله</Text>
        <TouchableOpacity
          style={[styles.relayButton, { backgroundColor: relay ? '#10B981' : '#374151' }]}
          onPress={toggleRelay}
          disabled={!connected}
        >
          <Text style={styles.relayButtonText}>
            {relay ? 'روشن (خاموش کردن)' : 'خاموش (روشن کردن)'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F9FAFB',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    color: '#D1D5DB',
    fontSize: 12,
  },
  cardContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 15,
  },
  card: {
    flex: 0.48,
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  cardLabel: {
    color: '#9CA3AF',
    fontSize: 14,
    marginBottom: 8,
  },
  cardValue: {
    color: '#F9FAFB',
    fontSize: 28,
    fontWeight: 'bold',
  },
  controlSection: {
    marginTop: 20,
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 16,
  },
  sectionTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  relayButton: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  relayButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
