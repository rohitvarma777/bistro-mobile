// FILE: bistro-mobile/app/(main)/cart.tsx

import { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useCartStore } from '@/store';
import { api } from '@/lib/apiClient';
import { C } from '@/lib/theme';

const SERVICE_RATE = 0.1;

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { items, total, syncCart, removeItem, updateQuantity } = useCartStore();
  const [checkingOut, setCheckingOut] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    syncCart();
  }, []);

  const subtotal = total;
  const service = subtotal * SERVICE_RATE;
  const grandTotal = subtotal + service;

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setCheckingOut(true);
    try {
      await api.post('/orders', { notes: notes.trim() || undefined });
      await syncCart();
      setNotes('');
      Alert.alert(
        'Ordine Confermato!',
        'Il tuo ordine è stato ricevuto con successo. Benvenuto a La Bistro!'
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        'Impossibile confermare l\'ordine. Riprova.';
      Alert.alert('Errore', msg);
    } finally {
      setCheckingOut(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={[s.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.title}>Il tuo Carrello</Text>
          <Text style={s.subtitle}>0 articoli</Text>
        </View>

        {/* Empty state */}
        <View style={s.emptyState}>
          <Text style={s.emptyIcon}>🍽️</Text>
          <Text style={s.emptyText}>Il tuo carrello è vuoto</Text>
          <Text style={s.emptySubtext}>
            Sfoglia il menu e aggiungi i tuoi piatti preferiti
          </Text>
          <Pressable
            style={({ pressed }) => [s.goMenuBtn, pressed && s.pressed]}
            onPress={() => router.replace('/(main)')}
          >
            <Text style={s.goMenuBtnText}>Vai al Menu</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.title}>Il tuo Carrello</Text>
        <Text style={s.subtitle}>
          {itemCount} {itemCount === 1 ? 'articolo' : 'articoli'}
        </Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.menuItemId}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const unitPrice = item.priceAtAddTime || item.menuItem?.price || 0;
          const lineTotal = unitPrice * item.quantity;

          return (
            <View style={s.cartItem}>
              {/* Gold left border accent */}
              <View style={s.goldAccent} />

              {/* Item info */}
              <View style={s.cartItemInfo}>
                <Text style={s.cartItemName} numberOfLines={2}>
                  {item.menuItem?.name ?? 'Piatto'}
                </Text>
                <Text style={s.cartItemUnit}>
                  ${unitPrice.toFixed(2)} cad.
                </Text>
              </View>

              {/* Right side */}
              <View style={s.cartItemRight}>
                <Text style={s.cartItemTotal}>
                  ${lineTotal.toFixed(2)}
                </Text>

                {/* Quantity stepper */}
                <View style={s.stepper}>
                  <Pressable
                    style={({ pressed }) => [
                      s.stepperBtn,
                      pressed && s.stepperBtnPressed,
                    ]}
                    onPress={() =>
                      updateQuantity(item.menuItemId, item.quantity - 1)
                    }
                  >
                    <Text style={s.stepperBtnText}>−</Text>
                  </Pressable>
                  <Text style={s.stepperQty}>{item.quantity}</Text>
                  <Pressable
                    style={({ pressed }) => [
                      s.stepperBtn,
                      pressed && s.stepperBtnPressed,
                    ]}
                    onPress={() =>
                      updateQuantity(item.menuItemId, item.quantity + 1)
                    }
                  >
                    <Text style={s.stepperBtnText}>+</Text>
                  </Pressable>
                </View>

                {/* Remove button */}
                <Pressable
                  style={({ pressed }) => [
                    s.removeBtn,
                    pressed && s.pressed,
                  ]}
                  onPress={() => removeItem(item.menuItemId)}
                >
                  <Text style={s.removeBtnText}>✕</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      {/* ── Footer ── */}
      <View style={[s.footer, { paddingBottom: insets.bottom + 16 }]}>
        {/* Notes */}
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Nota per la cucina..."
          placeholderTextColor={C.dim}
          style={s.notesInput}
          maxLength={200}
          multiline
        />

        {/* Subtotal */}
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>Subtotale</Text>
          <Text style={s.summaryValue}>${subtotal.toFixed(2)}</Text>
        </View>

        {/* Service */}
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>Servizio (10%)</Text>
          <Text style={s.summaryValue}>${service.toFixed(2)}</Text>
        </View>

        {/* Divider */}
        <View style={s.footerDivider} />

        {/* Grand total */}
        <View style={s.totalRow}>
          <Text style={s.totalLabel}>Totale</Text>
          <Text style={s.totalValue}>${grandTotal.toFixed(2)}</Text>
        </View>

        {/* Checkout button */}
        <Pressable
          onPress={handleCheckout}
          disabled={checkingOut}
          style={({ pressed }) => [
            s.checkoutBtn,
            checkingOut && s.checkoutBtnDisabled,
            pressed && s.pressed,
          ]}
        >
          {checkingOut ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={s.checkoutBtnText}>Conferma Ordine →</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  pressed: { opacity: 0.75 },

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
  list: { padding: 16, gap: 12, paddingBottom: 16 },

  // Cart item
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.s1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  goldAccent: {
    width: 3,
    alignSelf: 'stretch',
    backgroundColor: C.gold,
  },
  cartItemInfo: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 4,
  },
  cartItemName: {
    color: C.text,
    fontWeight: '700',
    fontSize: 15,
  },
  cartItemUnit: { color: C.dim, fontSize: 12 },
  cartItemRight: {
    alignItems: 'flex-end',
    paddingRight: 12,
    paddingVertical: 10,
    gap: 6,
  },
  cartItemTotal: {
    color: C.gold,
    fontWeight: '800',
    fontSize: 16,
  },

  // Stepper
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.s2,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnPressed: { backgroundColor: C.s3 },
  stepperBtnText: { color: C.gold, fontSize: 18, fontWeight: '700' },
  stepperQty: {
    color: C.text,
    fontSize: 14,
    fontWeight: '700',
    minWidth: 24,
    textAlign: 'center',
  },

  // Remove
  removeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(196,28,54,0.15)',
  },
  removeBtnText: { color: C.red, fontSize: 13, fontWeight: '700' },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyIcon: { fontSize: 60, marginBottom: 6 },
  emptyText: {
    color: C.sub,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtext: {
    color: C.dim,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  goMenuBtn: {
    marginTop: 8,
    backgroundColor: C.red,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 12,
  },
  goMenuBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },

  // Footer
  footer: {
    padding: 20,
    backgroundColor: C.s1,
    borderTopWidth: 1,
    borderTopColor: C.border,
    gap: 10,
  },
  notesInput: {
    backgroundColor: C.s2,
    color: C.text,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: C.border,
    minHeight: 40,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { color: C.dim, fontSize: 14 },
  summaryValue: { color: C.sub, fontSize: 14, fontWeight: '600' },
  footerDivider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    color: C.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  totalValue: {
    color: C.text,
    fontSize: 22,
    fontWeight: '800',
  },
  checkoutBtn: {
    backgroundColor: C.red,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: C.red,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  checkoutBtnDisabled: {
    backgroundColor: C.s3,
    shadowOpacity: 0,
    elevation: 0,
  },
  checkoutBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 17 },
});
