// FILE: bistro-mobile/app/(main)/index.tsx

import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  FlatList,
  Pressable,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/apiClient';
import { useCartStore, useAuthStore } from '@/store';
import { C } from '@/lib/theme';
import AIChatModal from '@/components/AIChatModal';

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  categoryName: string;
  categoryId: string;
}

interface Category {
  id: string;
  name: string;
  image?: string;
  menuItems: Array<{
    id: string;
    name: string;
    description: string;
    price: number;
    image?: string;
    categoryId: string;
  }>;
}

export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tutti');
  const [chatVisible, setChatVisible] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  const { addItem } = useCartStore();
  const { logout, user } = useAuthStore();

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      const response = await api.get('/menu');
      setCategories(response.data);
    } catch {
      Alert.alert('Errore', 'Impossibile caricare il menu. Riprova.');
    } finally {
      setLoading(false);
    }
  };

  const allItems = useMemo<MenuItem[]>(
    () =>
      categories.flatMap((cat) =>
        cat.menuItems.map((item) => ({
          ...item,
          categoryName: cat.name,
        }))
      ),
    [categories]
  );

  const categoryNames = useMemo(
    () => ['Tutti', ...categories.map((c) => c.name)],
    [categories]
  );

  const filtered = useMemo(() => {
    let list = allItems;
    if (activeCategory !== 'Tutti') {
      list = list.filter((i) => i.categoryName === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allItems, activeCategory, search]);

  const handleAdd = useCallback(
    async (itemId: string) => {
      setAddingId(itemId);
      try {
        await addItem(itemId, 1);
      } catch {
        Alert.alert('Errore', 'Impossibile aggiungere il piatto. Riprova.');
      } finally {
        setAddingId(null);
      }
    },
    [addItem]
  );

  const firstName = user?.name?.split(' ')[0] ?? 'ospite';

  if (loading) {
    return (
      <View style={[s.loader, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={C.gold} />
        <Text style={s.loadingText}>Caricamento del menu...</Text>
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View>
          <Text style={s.logoLine}>🍝 La Bistro</Text>
          <Text style={s.greeting}>
            Buongiorno, {firstName}
          </Text>
        </View>
        <Pressable
          onPress={logout}
          style={({ pressed }) => [s.logoutBtn, pressed && s.pressed]}
        >
          <Text style={s.logoutBtnText}>Esci</Text>
        </Pressable>
      </View>

      {/* ── Search ── */}
      <View style={s.searchWrap}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cerca piatti..."
          placeholderTextColor={C.dim}
          style={s.searchInput}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      {/* ── Category pills ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterRow}
      >
        {categoryNames.map((cat) => (
          <Pressable
            key={cat}
            onPress={() => setActiveCategory(cat)}
            style={[
              s.filterPill,
              activeCategory === cat && s.filterPillActive,
            ]}
          >
            <Text
              style={[
                s.filterPillText,
                activeCategory === cat && s.filterPillTextActive,
              ]}
            >
              {cat}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* ── Items list ── */}
      {filtered.length === 0 ? (
        <View style={s.emptyState}>
          <Text style={s.emptyIcon}>🔍</Text>
          <Text style={s.emptyText}>Nessun piatto trovato</Text>
          <Text style={s.emptySubtext}>
            Prova una ricerca diversa o un'altra categoria
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={s.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isAdding = addingId === item.id;
            return (
              <View style={s.card}>
                {/* Food image */}
                <View style={s.imageContainer}>
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
                      style={s.cardImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={s.imagePlaceholder} />
                  )}
                </View>

                {/* Card body */}
                <View style={s.cardBody}>
                  <Text style={s.cardCategory}>
                    {item.categoryName.toUpperCase()}
                  </Text>
                  <Text style={s.cardName}>{item.name}</Text>
                  <Text style={s.cardDesc} numberOfLines={2}>
                    {item.description}
                  </Text>

                  {/* Footer row */}
                  <View style={s.cardFooter}>
                    <Text style={s.cardPrice}>
                      ${item.price.toFixed(2)}
                    </Text>
                    <Pressable
                      onPress={() => handleAdd(item.id)}
                      disabled={isAdding}
                      style={({ pressed }) => [
                        s.addBtn,
                        pressed && s.addBtnPressed,
                        isAdding && s.addBtnDisabled,
                      ]}
                    >
                      {isAdding ? (
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                        />
                      ) : (
                        <Text style={s.addBtnText}>+ Aggiungi</Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* ── AI FAB ── */}
      <Pressable
        style={({ pressed }) => [s.fab, pressed && s.fabPressed]}
        onPress={() => setChatVisible(true)}
      >
        <Text style={s.fabText}>✨ AI</Text>
      </Pressable>

      <AIChatModal
        visible={chatVisible}
        onClose={() => setChatVisible(false)}
      />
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
    gap: 12,
  },
  loadingText: { color: C.dim, fontSize: 15 },
  pressed: { opacity: 0.75 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#120C06',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  logoLine: {
    fontSize: 18,
    fontWeight: '800',
    color: C.gold,
    letterSpacing: 0.5,
  },
  greeting: {
    fontSize: 13,
    color: C.sub,
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: C.s2,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  logoutBtnText: { color: C.red, fontWeight: '700', fontSize: 13 },

  // Search
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: C.s1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `rgba(212,175,55,0.25)`,
    paddingHorizontal: 12,
  },
  searchIcon: { fontSize: 14, marginRight: 6 },
  searchInput: {
    flex: 1,
    color: C.text,
    paddingVertical: 11,
    fontSize: 15,
  },

  // Category filter
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: C.s2,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterPillActive: {
    backgroundColor: C.s3,
    borderColor: C.gold,
  },
  filterPillText: { color: C.dim, fontSize: 13, fontWeight: '600' },
  filterPillTextActive: { color: C.gold },

  // List
  listContent: { padding: 16, gap: 16, paddingBottom: 110 },

  // Card
  card: {
    backgroundColor: C.s1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 180,
    backgroundColor: C.s2,
  },
  cardImage: {
    width: '100%',
    height: 180,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  imagePlaceholder: {
    width: '100%',
    height: 180,
    backgroundColor: C.s2,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardBody: {
    padding: 14,
    gap: 4,
  },
  cardCategory: {
    fontSize: 10,
    color: C.gold,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  cardName: {
    fontSize: 17,
    fontWeight: '700',
    color: C.text,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: C.dim,
    lineHeight: 19,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardPrice: {
    fontSize: 19,
    fontWeight: '800',
    color: C.gold,
  },
  addBtn: {
    backgroundColor: C.red,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    minWidth: 88,
    alignItems: 'center',
  },
  addBtnPressed: { backgroundColor: C.redDim },
  addBtnDisabled: { backgroundColor: C.s3 },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
  },
  emptyIcon: { fontSize: 44, marginBottom: 4 },
  emptyText: { color: C.sub, fontSize: 17, fontWeight: '700' },
  emptySubtext: { color: C.dim, fontSize: 13, textAlign: 'center' },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    backgroundColor: C.red,
    borderWidth: 1.5,
    borderColor: C.gold,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.red,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 10,
  },
  fabPressed: { opacity: 0.85 },
  fabText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
