// FILE: bistro-mobile/app/(main)/orders.tsx

import { useEffect, useState, useCallback } from 'react';
import {
  FlatList,
  Pressable,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/apiClient';
import { C } from '@/lib/theme';

type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

interface OrderItem {
  id: string;
  quantity: number;
  priceAtOrderTime: number;
  menuItem: { id: string; name: string };
}

interface Order {
  id: string;
  status: OrderStatus;
  total: number;
  notes?: string;
  createdAt: string;
  items: OrderItem[];
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  PENDING:   { label: 'In attesa',         color: '#F59E0B', bg: 'rgba(245,158,11,0.15)' },
  CONFIRMED: { label: 'Confermato',        color: '#60A5FA', bg: 'rgba(96,165,250,0.15)' },
  PREPARING: { label: 'In preparazione',   color: '#A78BFA', bg: 'rgba(167,139,250,0.15)' },
  READY:     { label: 'Pronto!',           color: '#34D399', bg: 'rgba(52,211,153,0.15)' },
  COMPLETED: { label: 'Completato',        color: C.dim,    bg: `rgba(138,112,96,0.15)` },
  CANCELLED: { label: 'Annullato',         color: C.red,    bg: 'rgba(196,28,54,0.15)' },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/orders');
      setOrders(res.data);
    } catch {
      // Handled by interceptor
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders(true);
  };

  if (loading) {
    return (
      <View style={[s.loader, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={C.gold} />
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.title}>I tuoi Ordini</Text>
        <Text style={s.subtitle}>
          {orders.length} {orders.length === 1 ? 'ordine' : 'ordini'}
        </Text>
      </View>

      {orders.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>📋</Text>
          <Text style={s.emptyTitle}>Nessun ordine ancora</Text>
          <Text style={s.emptySub}>
            I tuoi ordini completati appariranno qui.
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={C.gold}
            />
          }
          renderItem={({ item: order }) => {
            const cfg =
              STATUS_CONFIG[order.status] ?? STATUS_CONFIG.PENDING;
            const isOpen = expandedId === order.id;
            const shortId = `#${order.id.slice(-6).toUpperCase()}`;
            const totalItems = order.items.reduce(
              (sum, i) => sum + i.quantity,
              0
            );

            return (
              <Pressable
                style={({ pressed }) => [s.card, pressed && s.cardPressed]}
                onPress={() =>
                  setExpandedId(isOpen ? null : order.id)
                }
              >
                {/* Top row */}
                <View style={s.cardTop}>
                  <View style={s.orderIdBlock}>
                    <Text style={s.orderId}>{shortId}</Text>
                    <Text style={s.orderDate}>
                      {formatDate(order.createdAt)}
                    </Text>
                  </View>

                  <View style={s.cardTopRight}>
                    <View
                      style={[
                        s.statusBadge,
                        { backgroundColor: cfg.bg },
                      ]}
                    >
                      <Text
                        style={[s.statusText, { color: cfg.color }]}
                      >
                        {cfg.label}
                      </Text>
                    </View>
                    <Text style={s.chevron}>{isOpen ? '▲' : '▼'}</Text>
                  </View>
                </View>

                {/* Divider */}
                <View style={s.divider} />

                {/* Bottom summary row */}
                <View style={s.cardBottom}>
                  <Text style={s.itemCount}>
                    {totalItems}{' '}
                    {totalItems === 1 ? 'piatto' : 'piatti'}
                  </Text>
                  <Text style={s.orderTotal}>
                    ${order.total.toFixed(2)}
                  </Text>
                </View>

                {/* Expanded detail */}
                {isOpen && (
                  <View style={s.details}>
                    {order.items.map((item) => (
                      <View key={item.id} style={s.detailRow}>
                        <Text style={s.detailName} numberOfLines={2}>
                          {item.quantity}× {item.menuItem.name}
                        </Text>
                        <Text style={s.detailPrice}>
                          $
                          {(
                            item.quantity * item.priceAtOrderTime
                          ).toFixed(2)}
                        </Text>
                      </View>
                    ))}
                    {order.notes ? (
                      <Text style={s.notesText}>
                        Nota: {order.notes}
                      </Text>
                    ) : null}
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  loader: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Header
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#120C06',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.3,
  },
  subtitle: { fontSize: 12, color: C.dim, marginTop: 2 },

  // List
  list: { padding: 16, gap: 12, paddingBottom: 40 },

  // Empty
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  emptyIcon: { fontSize: 56, marginBottom: 8 },
  emptyTitle: { color: C.sub, fontSize: 20, fontWeight: '700' },
  emptySub: {
    color: C.dim,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Card
  card: {
    backgroundColor: C.s1,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardPressed: { opacity: 0.85 },

  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderIdBlock: { gap: 3 },
  orderId: {
    color: C.text,
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  orderDate: { color: C.dim, fontSize: 12 },
  cardTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusText: { fontSize: 12, fontWeight: '700' },
  chevron: {
    color: C.dim,
    fontSize: 11,
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 12,
  },

  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCount: { color: C.dim, fontSize: 13 },
  orderTotal: {
    color: C.gold,
    fontWeight: '800',
    fontSize: 18,
  },

  // Details
  details: {
    marginTop: 12,
    backgroundColor: C.s2,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailName: {
    color: C.sub,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  detailPrice: {
    color: C.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  notesText: {
    color: C.dim,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
});
