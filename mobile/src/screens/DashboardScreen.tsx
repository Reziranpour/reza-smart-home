import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

// Polyfill برای سازگاری Paho در React Native
if (typeof (global as any).window === 'undefined') {
  (global as any).window = global;
}
if (typeof (global as any).location === 'undefined') {
  (global as any).location = { hostname: 'localhost', port: '80' };
}

import { mqttService, SensorData } from '../api/mqttService';

const MQTT_USER = "rez";
// توجه: رمز عبور EMQX خود را در خط زیر جایگزین کنید
const MQTT_PASS = "رمز_ساخته_شده_در_EMQX";

export const DashboardScreen: React.FC = () => {
  const [data, setData] = useState<SensorData>({
    temperature: 0,
    humidity: 0,
    gas: 0,
    relay: false,
  });
  const [connected, setConnected] = useState<boolean>(false);

  useEffect(() => {
    mqttService.setOnStatusChange((status) => setConnected(status));
    mqttService.setOnData((incomingData) => {
      setData((prev) => ({ ...prev, ...incomingData }));
    });
    mqttService.setOnRelayState((state) => {
      setData((prev) => ({ ...prev, relay: state }));
    });

    mqttService.connect(MQTT_USER, MQTT_PASS);
  }, []);

  const handleToggleRelay = () => {
    mqttService.toggleRelay(!data.relay);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>خانه هوشمند رضا</Text>
        <View style={styles.statusBadge}>
          <View style={[styles.dot, { backgroundColor: connected ? '#10B981' : '#EF4444' }]} />
          <Text style={styles.statusText}>{connected ? 'متصل به بروکر' : 'در حال اتصال...'}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>دما</Text>
          <Text style={styles.cardValue}>{data.temperature}°C</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>رطوبت</Text>
          <Text style={styles.cardValue}>{data.humidity}%</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>سنسور گاز (MQ2)</Text>
          <Text style={styles.cardValue}>{data.gas}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>وضعیت رله</Text>
          <Text style={[styles.cardValue, { color: data.relay ? '#10B981' : '#9CA3AF' }]}>
            {data.relay ? 'روشن' : 'خاموش'}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.relayButton, { backgroundColor: data.relay ? '#EF4444' : '#3B82F6' }]}
        onPress={handleToggleRelay}
      >
        <Text style={styles.relayButtonText}>
          {data.relay ? 'خاموش کردن رله' : 'روشن کردن رله'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 20 },
  header: { marginTop: 40, marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#F8FAFC' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { color: '#94A3B8', fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  card: { width: '48%', backgroundColor: '#1E293B', padding: 18, borderRadius: 16, marginBottom: 14 },
  cardLabel: { color: '#94A3B8', fontSize: 13, marginBottom: 8 },
  cardValue: { color: '#F8FAFC', fontSize: 24, fontWeight: 'bold' },
  relayButton: { paddingVertical: 16, borderRadius: 14, alignItems: 'center', marginTop: 10 },
  relayButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});
