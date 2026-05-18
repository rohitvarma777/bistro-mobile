// FILE: bistro-mobile/app/(main)/_layout.tsx

import { useEffect, useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuthStore, useCartStore } from '@/store';
import { C } from '@/lib/theme';

function TabIcon({
  emoji,
  focused,
}: {
  emoji: string;
  focused: boolean;
}) {
  return (
    <Text
      style={{
        fontSize: focused ? 22 : 20,
        opacity: focused ? 1 : 0.45,
      }}
    >
      {emoji}
    </Text>
  );
}

function CartTabIcon({ focused }: { focused: boolean }) {
  const { items } = useCartStore();
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <View>
      <Text
        style={{
          fontSize: focused ? 22 : 20,
          opacity: focused ? 1 : 0.45,
        }}
      >
        🛒
      </Text>
      {count > 0 && (
        <View style={s.badge}>
          <Text style={s.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </View>
  );
}

export default function MainLayout() {
  const { user, accessToken, refreshTokens } = useAuthStore();
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      if (accessToken && !user) {
        try {
          await refreshTokens();
        } catch {
          // Refresh failed — store handles logout
        }
      }
      setLoading(false);
    }
    checkAuth();
  }, [accessToken]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/(auth)/login');
    }
  }, [user, loading]);

  if (loading || !user) {
    return (
      <View style={s.loader}>
        <ActivityIndicator size="large" color={C.gold} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: s.tabBar,
        tabBarActiveTintColor: C.gold,
        tabBarInactiveTintColor: '#5A4A3A',
        tabBarLabelStyle: s.tabLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Menu',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🍝" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Carrello',
          tabBarIcon: ({ focused }) => <CartTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Ordini',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📋" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const s = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: C.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    backgroundColor: '#120C06',
    borderTopColor: C.border,
    borderTopWidth: 1,
    height: 64,
    paddingBottom: 10,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: -2,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: C.red,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
