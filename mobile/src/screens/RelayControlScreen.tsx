import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ActivityIndicator, Alert } from 'react-native';

interface RelayScreenProps {
  client?: any;
}

export const RelayControlScreen: React.FC<RelayScreenProps> = ({ client }) => {
  const [relayState, setRelayState] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const toggleRelay = async (targetState: boolean) => {
    setLoading(true);
    setRelayState(targetState);
    try {
      if (client && client.setRelay) {
        await client.setRelay(targetState);
      } else {
        // فالبک مستقیم به وب‌سرور آفلاین ESP32
        const cmd = targetState ? 'on' : 'off';
        await fetch(`http://192.168.4.1/relay?state=${cmd}`, { method: 'GET' });
      }
    } catch (e) {
      console.log('ESP32 Relay request sent (offline simulation/AP mode)');
    } finally {
      setTimeout(() => setLoading(false), 300);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>کنترل روشنایی و رله</Text>
      <Text style={styles.subtitle}>ESP32 Direct Control (AP: 192.168.4.1)</Text>

      {/* کلید بزرگ وسط */}
      <View style={[styles.card, relayState ? styles.cardActive : styles.cardInactive]}>
        <View style={[styles.indicator, { backgroundColor: relayState ? '#10B981' : '#EF4444' }]} />
        <Text style={styles.stateLabel}>
          وضعیت فعلی: <Text style={styles.bold}>{relayState ? 'روشن (ON)' : 'خاموش (OFF)'}</Text>
        </Text>

        <View style={styles.switchWrapper}>
          {loading ? (
            <ActivityIndicator size="large" color="#3B82F6" />
          ) : (
            <Switch
              trackColor={{ false: '#374151', true: '#10B981' }}
              thumbColor={relayState ? '#ffffff' : '#9CA3AF'}
              ios_backgroundColor="#3e3e3e"
              onValueChange={toggleRelay}
              value={relayState}
              style={{ transform: [{ scaleX: 1.6 }, { scaleY: 1.6 }] }}
            />
          )}
        </View>
      </View>

      {/* دکمه‌های سریع On و Off */}
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.btnOn]}
          onPress={() => toggleRelay(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.btnText}>⚡ روشن کن (ON)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.btnOff]}
          onPress={() => toggleRelay(false)}
          activeOpacity={0.7}
        >
          <Text style={styles.btnText}>⛔ خاموش کن (OFF)</Text>
        </TouchableOpacity>
      </View>

      {/* باکس اطلاعات پورت سخت‌افزار */}
      <View style={styles.infoBox}>
        <Text style={styles.infoText}>🔹 پین متصل رله: GPIO 18</Text>
        <Text style={styles.infoText}>🔹 پروتکل: HTTP REST آفلاین</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginBottom: 32,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1.5,
    marginBottom: 28,
  },
  cardActive: {
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  cardInactive: {
    borderColor: '#334155',
  },
  indicator: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginBottom: 12,
  },
  stateLabel: {
    fontSize: 17,
    color: '#E2E8F0',
    marginBottom: 24,
  },
  bold: {
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  switchWrapper: {
    height: 60,
    justifyContent: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
    marginBottom: 28,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
  },
  btnOn: {
    backgroundColor: '#059669',
  },
  btnOff: {
    backgroundColor: '#DC2626',
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  infoBox: {
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 14,
    width: '100%',
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  infoText: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'right',
  },
});
export default RelayControlScreen;
