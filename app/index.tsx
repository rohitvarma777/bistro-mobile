// FILE: bistro-mobile/app/index.tsx

import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ImageBackground,
  Dimensions,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import { C } from '@/lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=85&fit=crop';

const FEATURE_PILLS = [
  { emoji: '🌿', label: 'Fresh Italian Ingredients' },
  { emoji: '👨‍🍳', label: 'Authentic Recipes' },
  { emoji: '✨', label: 'AI-Powered Ordering' },
];

function useFadeIn(delay = 0, duration = 600) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);
  return anim;
}

function useSlideIn(delay = 0, fromY = 30, duration = 600) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(fromY)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration, delay, useNativeDriver: true }),
    ]).start();
  }, []);
  return { opacity, translateY };
}

export default function LandingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthStore();

  useEffect(() => {
    if (user) {
      router.replace('/(main)');
    }
  }, [user]);

  const brand = useSlideIn(0, -20, 800);
  const dividerWidth = useRef(new Animated.Value(0)).current;
  const dividerOpacity = useRef(new Animated.Value(0)).current;
  const brandNameOpacity = useFadeIn(200, 800);
  const ristoranteOpacity = useFadeIn(500, 600);
  const taglineOpacity = useFadeIn(650, 600);
  const cta = useSlideIn(1100, 50, 500);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(dividerWidth, { toValue: 80, duration: 600, delay: 400, useNativeDriver: false }),
      Animated.timing(dividerOpacity, { toValue: 1, duration: 600, delay: 400, useNativeDriver: false }),
    ]).start();
  }, []);

  const pillAnims = FEATURE_PILLS.map((_, i) => ({
    opacity: useRef(new Animated.Value(0)).current,
    scale: useRef(new Animated.Value(0.85)).current,
  }));

  useEffect(() => {
    pillAnims.forEach((anim, i) => {
      Animated.parallel([
        Animated.timing(anim.opacity, { toValue: 1, duration: 400, delay: 900 + i * 150, useNativeDriver: true }),
        Animated.timing(anim.scale, { toValue: 1, duration: 400, delay: 900 + i * 150, useNativeDriver: true }),
      ]).start();
    });
  }, []);

  return (
    <ImageBackground
      source={{ uri: HERO_IMAGE }}
      style={s.heroImage}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <View style={s.overlay} />
      <View style={s.bottomGradient} />

      <View
        style={[
          s.container,
          {
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 32,
          },
        ]}
      >
        {/* ── Brand section ── */}
        <Animated.View
          style={[s.brandSection, { opacity: brand.opacity, transform: [{ translateY: brand.translateY }] }]}
        >
          <View style={s.logoCircle}>
            <Text style={s.logoEmoji}>🍝</Text>
          </View>

          <Animated.Text style={[s.brandName, { opacity: brandNameOpacity }]}>
            La Bistro
          </Animated.Text>

          <Animated.View style={[s.goldDivider, { width: dividerWidth, opacity: dividerOpacity }]} />

          <Animated.Text style={[s.ristorante, { opacity: ristoranteOpacity }]}>
            RISTORANTE ITALIANO
          </Animated.Text>

          <Animated.Text style={[s.tagline, { opacity: taglineOpacity }]}>
            Autentica cucina italiana,{'\n'}ordinare con l'intelligenza artificiale.
          </Animated.Text>
        </Animated.View>

        {/* ── Feature pills ── */}
        <View style={s.pillsRow}>
          {FEATURE_PILLS.map((pill, index) => (
            <Animated.View
              key={pill.label}
              style={[
                s.pill,
                {
                  opacity: pillAnims[index].opacity,
                  transform: [{ scale: pillAnims[index].scale }],
                },
              ]}
            >
              <Text style={s.pillEmoji}>{pill.emoji}</Text>
              <Text style={s.pillLabel}>{pill.label}</Text>
            </Animated.View>
          ))}
        </View>

        {/* ── CTA section ── */}
        <Animated.View
          style={[s.ctaSection, { opacity: cta.opacity, transform: [{ translateY: cta.translateY }] }]}
        >
          <Pressable
            style={({ pressed }) => [s.primaryBtn, pressed && s.pressed]}
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={s.primaryBtnText}>Prenota Ora →</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.secondaryBtn, pressed && s.pressed]}
            onPress={() => router.push('/(auth)/login')}
          >
            <Text style={s.secondaryBtnText}>Ho già un account</Text>
          </Pressable>

          <View style={s.ratingRow}>
            <Text style={s.ratingStars}>★★★★★</Text>
            <Text style={s.ratingText}>
              {'  '}4.9 · Oltre 1.200 ospiti soddisfatti
            </Text>
          </View>
        </Animated.View>
      </View>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  heroImage: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
    backgroundColor: 'rgba(11,8,4,0.8)',
  },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'space-between',
  },
  brandSection: { alignItems: 'center', gap: 10 },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(212,175,55,0.1)',
    marginBottom: 4,
  },
  logoEmoji: { fontSize: 38 },
  brandName: {
    fontSize: 52,
    fontWeight: '900',
    color: C.text,
    letterSpacing: -1,
  },
  goldDivider: {
    height: 2,
    backgroundColor: C.gold,
    borderRadius: 1,
  },
  ristorante: {
    fontSize: 11,
    color: C.gold,
    letterSpacing: 4,
    fontWeight: '700',
  },
  tagline: {
    fontSize: 14,
    color: C.sub,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 4,
  },
  pillsRow: { gap: 10, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(26,17,8,0.75)',
    borderWidth: 1,
    borderColor: `rgba(212,175,55,0.3)`,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 24,
    width: SCREEN_WIDTH - 56,
    justifyContent: 'center',
  },
  pillEmoji: { fontSize: 16 },
  pillLabel: { color: C.sub, fontSize: 14, fontWeight: '600' },
  ctaSection: { gap: 12 },
  primaryBtn: {
    backgroundColor: C.red,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: C.red,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 18, letterSpacing: 0.3 },
  secondaryBtn: {
    backgroundColor: 'transparent',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: `rgba(212,175,55,0.4)`,
  },
  secondaryBtnText: { color: C.sub, fontWeight: '600', fontSize: 16 },
  pressed: { opacity: 0.75 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  ratingStars: { color: C.gold, fontSize: 14 },
  ratingText: { color: C.dim, fontSize: 13 },
});
