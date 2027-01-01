import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DashboardScreen } from '../screens/DashboardScreen';
import { RelayControlScreen } from '../screens/RelayControlScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { SmartHomeClient } from './api/client';

const Tab = createBottomTabNavigator();

interface AppNavigationProps {
  client: SmartHomeClient;
}

export const AppNavigation: React.FC<AppNavigationProps> = ({ client }) => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#1976D2',
        tabBarInactiveTintColor: '#757575',
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        options={{ tabBarLabel: 'داشبورد' }}
      >
        {() => <DashboardScreen client={client} />}
      </Tab.Screen>
      <Tab.Screen 
        name="Relay" 
        options={{ tabBarLabel: 'کنترل رله' }}
      >
        {() => <RelayControlScreen client={client} />}
      </Tab.Screen>
      <Tab.Screen 
        name="History" 
        options={{ tabBarLabel: 'تاریخچه' }}
      >
        {() => <HistoryScreen client={client} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
};
