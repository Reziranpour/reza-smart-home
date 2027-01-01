import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { AppNavigation } from './navigation';
import { SmartHomeClient } from './api/client';
import { dbManager } from './utils/database';
import { AppSettings } from './utils/settings';

export default function App() {
  const [client, setClient] = useState<SmartHomeClient | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        // Initialize database
        await dbManager.init();
        
        // Create API client
        const baseUrl = AppSettings.getBaseUrl();
        const apiClient = new SmartHomeClient(baseUrl);
        setClient(apiClient);
      } catch (error) {
        console.error('Failed to initialize app:', error);
      } finally {
        setInitializing(false);
      }
    };

    init();
  }, []);

  if (initializing || !client) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>در حال راه‌اندازی...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <AppNavigation client={client} />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: { fontSize: 16, color: '#666' },
});
