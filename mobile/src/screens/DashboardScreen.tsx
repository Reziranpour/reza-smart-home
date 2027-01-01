import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Switch,
  ActivityIndicator,
  Platform
} from 'react-native';
import { mqttService } from '../api/mqttService';

export function DashboardScreen() {
  const [isConnected, setIsConnected] = useState(false);
  const [relayState, setRelayState] = useState(false);
  const [temperature, setTemperature] = useState('--');
  const [humidity, setHumidity] = useState('--');
  const [loadingRelay, setLoadingRelay] = useState(false);

  useEffect(() => {
    mqttService.setOnStatusChange((connected) => {
      setIsConnected(connected);
    });

    mqttService.setOnMessage((topic, message) => {
      if (topic === 'reza_home/relay1/status') {
        setRelayState(message === 'ON');
        setLoadingRelay(false);
      } else if (topic === 'reza_home/sensors') {
        try {
          const data = JSON.parse(message);
          if (data.temperature !== undefined) setTemperature(data.temperature.toString());
          if (data.humidity !== undefined) setHumidity(data.humidity.toString());
        } catch (e) {
          console.log('JSON parse error:', e);
        }
      }
    });

    mqttService.connect();
  }, []);

  const toggleRelay = (value: boolean) => {
    setLoadingRelay(true);
    const command = value ? 'ON' : 'OFF';
    mqttService.publish('reza_home/relay1/set', command);
    // تایم‌اوت محافظتی در صورت عدم دریافت تاییدیه رله
    setTimeout(() => {
      setLoadingRelay(false);
    }, 4000);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B132B" />
      
      {/* هدر مدرن با نشانگر پالس اتصال */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>خانه هوشمند رضا</Text>
          <Text style={styles.headerSubtitle}>کنترل مرکزی و پایش محیط</Text>
        </View>
        <View style={styles.statusBadge}>
          <View style={[styles.statusDot, { backgroundColor: isConnected ? '#10B981' : '#EF4444' }]} />
          <Text style={styles.statusText}>{isConnected ? 'آنلاین' : 'آفلاین'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* کارت‌های شیشه‌ای وضعیت اقلیم و سنسورها */}
        <View style={styles.sensorRow}>
          <View style={[styles.sensorCard, styles.tempGlow]}>
            <Text style={styles.sensorIcon}>🌡️</Text>
            <Text style={styles.sensorLabel}>دمای اتاق</Text>
            <View style={styles.valueRow}>
              <Text style={styles.sensorValue}>{temperature}</Text>
              <Text style={styles.unitText}>°C</Text>
            </View>
          </View>

          <View style={[styles.sensorCard, styles.humGlow]}>
            <Text style={styles.sensorIcon}>💧</Text>
            <Text style={styles.sensorLabel}>رطوبت هوا</Text>
            <View style={styles.valueRow}>
              <Text style={styles.sensorValue}>{humidity}</Text>
              <Text style={styles.unitText}>%</Text>
            </View>
          </View>
        </View>

        {/* کلید کنترل رله / روشنایی */}
        <View style={styles.controlCard}>
          <View style={styles.controlInfo}>
            <View style={styles.deviceTitleRow}>
              <Text style={styles.deviceIcon}>💡</Text>
              <Text style={styles.controlTitle}>روشنایی و کلید اصلی (رله)</Text>
            </View>
            <Text style={styles.controlSubtitle}>
              {relayState ? 'در مدار و فعال' : 'خاموش و غیرفعال'}
            </Text>
          </View>
          
          <View style={styles.controlAction}>
            {loadingRelay ? (
              <ActivityIndicator size="small" color="#38BDF8" />
            ) : (
              <Switch
                trackColor={{ false: '#334155', true: '#10B981' }}
                thumbColor={relayState ? '#FFFFFF' : '#94A3B8'}
                ios_backgroundColor="#334155"
                onValueChange={toggleRelay}
                value={relayState}
                disabled={!isConnected}
              />
            )}
          </View>
        </View>

        {/* کارت وضعیت سیستمی و راهنما */}
        <View style={styles.systemCard}>
          <Text style={styles.systemTitle}>وضعیت ماژول سخت‌افزاری</Text>
          <View style={styles.systemItem}>
            <Text style={styles.systemKey}>پروتکل ارتباطی:</Text>
            <Text style={styles.systemVal}>MQTT WSS (SSL/TLS)</Text>
          </View>
          <View style={styles.systemItem}>
            <Text style={styles.systemKey}>پین کنترل فرمان:</Text>
            <Text style={styles.systemVal}>GPIO 18 (Active-Low)</Text>
          </View>
          <View style={styles.systemItem}>
            <Text style={styles.systemKey}>سنسور اقلیمی:</Text>
            <Text style={styles.systemVal}>DHT11 (GPIO 4)</Text>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070D1E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 20,
  },
  sensorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  sensorCard: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  tempGlow: {
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  humGlow: {
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  sensorIcon: {
    fontSize: 24,
    marginBottom: 10,
  },
  sensorLabel: {
    color: '#94A3B8',
    fontSize: 13,
    marginBottom: 8,
    fontWeight: '500',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  sensorValue: {
    color: '#F8FAFC',
    fontSize: 30,
    fontWeight: '800',
  },
  unitText: {
    color: '#64748B',
    fontSize: 15,
    marginLeft: 4,
    fontWeight: '600',
  },
  controlCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  deviceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  deviceIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  controlInfo: {
    flex: 1,
  },
  controlTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  controlSubtitle: {
    color: '#64748B',
    fontSize: 13,
  },
  controlAction: {
    minWidth: 50,
    alignItems: 'flex-end',
  },
  systemCard: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  systemTitle: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  systemItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  systemKey: {
    color: '#64748B',
    fontSize: 12,
  },
  systemVal: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
});
