// FILE: bistro-mobile/app/(auth)/login.tsx

import { useState, useRef, useEffect } from 'react';
import {
  TextInput,
  Pressable,
  ScrollView,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import { C } from '@/lib/theme';

function useSlideIn(delay = 0, fromY = 20, duration = 600) {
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

function useFadeIn(delay = 0, duration = 500) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration, delay, useNativeDriver: true }).start();
  }, []);
  return opacity;
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, isLoading } = useAuthStore();
  const router = useRouter();

  const logo = useSlideIn(0, 30, 600);
  const heading = useSlideIn(150, 20, 600);
  const form = useSlideIn(300, 20, 600);
  const dividerOpacity = useFadeIn(500, 500);
  const linkOpacity = useFadeIn(600, 500);

  const handleLogin = async () => {
    if (!email.trim() || !password) return;
    setError('');
    try {
      await login(email.trim(), password);
      router.replace('/(main)');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Accesso fallito. Controlla le credenziali.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={s.container}
        contentContainerStyle={[
          s.content,
          {
            paddingTop: insets.top + 40,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Logo area ── */}
        <Animated.View
          style={[s.logoArea, { opacity: logo.opacity, transform: [{ translateY: logo.translateY }] }]}
        >
          <View style={s.logoCircle}>
            <Text style={s.logoEmoji}>🍝</Text>
          </View>
          <Text style={s.brandName}>La Bistro</Text>
          <Text style={s.brandSub}>RISTORANTE</Text>
        </Animated.View>

        {/* ── Heading ── */}
        <Animated.View
          style={[s.headingArea, { opacity: heading.opacity, transform: [{ translateY: heading.translateY }] }]}
        >
          <Text style={s.heading}>Bentornato</Text>
          <Text style={s.subHeading}>Accedi al tuo account</Text>
        </Animated.View>

        {/* ── Form ── */}
        <Animated.View
          style={[s.form, { opacity: form.opacity, transform: [{ translateY: form.translateY }] }]}
        >
          <Text style={s.label}>Email</Text>
          <TextInput
            placeholder="tu@esempio.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholderTextColor={C.dim}
            style={s.input}
            returnKeyType="next"
          />

          <Text style={s.label}>Password</Text>
          <TextInput
            placeholder="La tua password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholderTextColor={C.dim}
            style={s.input}
            returnKeyType="done"
            onSubmitEditing={handleLogin}
          />

          {error ? (
            <View style={s.errorBox}>
              <Text style={s.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleLogin}
            disabled={isLoading || !email || !password}
            style={({ pressed }) => [
              s.submitBtn,
              (isLoading || !email || !password) && s.submitBtnDisabled,
              pressed && s.pressed,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={s.submitBtnText}>Accedi →</Text>
            )}
          </Pressable>
        </Animated.View>

        {/* ── Divider ── */}
        <Animated.View style={[s.dividerRow, { opacity: dividerOpacity }]}>
          <View style={s.dividerLine} />
        </Animated.View>

        {/* ── Register link ── */}
        <Animated.View style={{ opacity: linkOpacity }}>
          <Pressable
            onPress={() => router.push('/(auth)/register')}
            style={s.linkBtn}
          >
            <Text style={s.linkText}>
              Non hai un account?{' '}
              <Text style={s.linkHighlight}>Registrati</Text>
            </Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1 },
  content: { paddingHorizontal: 24 },

  logoArea: { alignItems: 'center', marginBottom: 32, gap: 6 },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: C.gold,
    backgroundColor: 'rgba(212,175,55,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoEmoji: { fontSize: 32 },
  brandName: { fontSize: 28, fontWeight: '900', color: C.text, letterSpacing: -0.5 },
  brandSub: { fontSize: 10, color: C.gold, letterSpacing: 4, fontWeight: '700' },

  headingArea: { marginBottom: 28 },
  heading: { fontSize: 32, fontWeight: '800', color: C.text, marginBottom: 4 },
  subHeading: { fontSize: 15, color: C.dim },

  form: { gap: 4, marginBottom: 24 },
  label: {
    color: C.goldDim,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 12,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: C.s2,
    color: C.text,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: `rgba(212,175,55,0.4)`,
  },
  errorBox: {
    backgroundColor: 'rgba(139,18,32,0.35)',
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: C.redDim,
  },
  errorText: { color: '#FCA5A5', fontSize: 14 },
  submitBtn: {
    backgroundColor: C.red,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: C.red,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  submitBtnDisabled: { backgroundColor: C.s3, shadowOpacity: 0, elevation: 0 },
  submitBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  pressed: { opacity: 0.8 },

  dividerRow: { alignItems: 'center', marginBottom: 20 },
  dividerLine: {
    width: 48,
    height: 1,
    backgroundColor: `rgba(212,175,55,0.25)`,
    borderRadius: 1,
  },

  linkBtn: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.dim, fontSize: 15 },
  linkHighlight: { color: C.gold, fontWeight: '700' },
});
