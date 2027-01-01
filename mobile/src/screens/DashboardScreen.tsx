import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { mqttService, TOPIC_RELAY_STATUS, TOPIC_SENSORS } from '../api/mqttService';

export const DashboardScreen = () => {
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [relay1, setRelay1] = useState(false);
  const [sensorData, setSensorData] = useState({ temp: 24, humidity: 50 });

  useEffect(() => {
    mqttService.init(
      (connected) => setIsCloudConnected(connected),
      (topic, payload) => {
        if (topic === TOPIC_RELAY_STATUS) {
          setRelay1(payload === 'ON');
        } else if (topic === TOPIC_SENSORS) {
          try {
            const data = JSON.parse(payload);
            setSensorData(data);
          } catch (e) {}
        }
      }
    );
  }, []);

  const handleToggle = () => {
    mqttService.toggleRelay(relay1);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>خانه هوشمند رضا 🏠</Text>

      <View style={styles.statusBadge}>
        <View style={[styles.dot, { backgroundColor: isCloudConnected ? '#10B981' : '#EF4444' }]} />
        <Text style={styles.statusText}>
          {isCloudConnected ? 'متصل به سرور ابری (EMQX)' : 'در حال اتصال به سرور...'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>رله روشنایی پذیرایی</Text>
        <Switch
          value={relay1}
          onValueChange={handleToggle}
          trackColor={{ false: '#4B5563', true: '#3B82F6' }}
          thumbColor={relay1 ? '#93C5FD' : '#9CA3AF'}
        />
      </View>

      <View style={styles.sensorRow}>
        <View style={styles.sensorCard}>
          <Text style={styles.sensorLabel}>دما</Text>
          <Text style={styles.sensorValue}>{sensorData.temp} °C</Text>
        </View>
        <View style={styles.sensorCard}>
          <Text style={styles.sensorLabel}>رطوبت</Text>
          <Text style={styles.sensorValue}>{sensorData.humidity} %</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 24, justifyContent: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#F8FAFC', textAlign: 'center', marginBottom: 20 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  statusText: { color: '#94A3B8', fontSize: 14 },
  card: { backgroundColor: '#1E293B', padding: 20, borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cardTitle: { color: '#F1F5F9', fontSize: 18, fontWeight: '600' },
  sensorRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sensorCard: { backgroundColor: '#1E293B', padding: 20, borderRadius: 16, flex: 0.48, alignItems: 'center' },
  sensorLabel: { color: '#94A3B8', fontSize: 14, marginBottom: 8 },
  sensorValue: { color: '#38BDF8', fontSize: 22, fontWeight: 'bold' },
});
