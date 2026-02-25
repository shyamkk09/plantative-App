import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../src/constants/theme';

export default function OfficerLayout() {
    return (
        <Tabs screenOptions={{
            tabBarActiveTintColor: COLORS.primary,
            tabBarInactiveTintColor: COLORS.textSecondary,
            headerShown: true,
            headerStyle: { backgroundColor: COLORS.white },
            headerTitleStyle: { fontWeight: '700', color: COLORS.primary },
        }}>
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Analytics',
                    tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart" size={size} color={color} />,
                }}
            />
            <Tabs.Screen
                name="queue"
                options={{
                    title: 'Review Queue',
                    tabBarIcon: ({ color, size }) => <Ionicons name="clipboard" size={size} color={color} />,
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
                }}
            />
        </Tabs>
    );
}
