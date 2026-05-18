// FILE: bistro-mobile/app/(auth)/register.tsx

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

function useSlideIn(delay = 0, fromY = 24, duration = 550) {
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

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { register, isLoading } = useAuthStore();
  const router = useRouter();

  const back = useSlideIn(0, 0, 400);
  const heading = useSlideIn(100, 24, 550);
  const form = useSlideIn(220, 24, 550);
  const linkOpacity = useFadeIn(450, 500);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Compila tutti i campi per continuare.');
      return;
    }
    setError('');
    try {
      await register(name.trim(), email.trim(), password);
      router.replace('/(main)');
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          'Registrazione fallita. Riprova più tardi.'
      );
    }
  };

  const isValid =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    password.length >= 8;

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
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Back button ── */}
        <Animated.View style={{ opacity: back.opacity }}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [s.backBtn, pressed && s.pressed]}
          >
            <Text style={s.backText}>← Indietro</Text>
          </Pressable>
        </Animated.View>

        {/* ── Heading ── */}
        <Animated.View
          style={[s.headingArea, { opacity: heading.opacity, transform: [{ translateY: heading.translateY }] }]}
        >
          <Text style={s.heading}>Crea il tuo account</Text>
          <Text style={s.subHeading}>Unisciti alla famiglia Bistro</Text>
        </Animated.View>

        {/* ── Form ── */}
        <Animated.View
          style={[s.form, { opacity: form.opacity, transform: [{ translateY: form.translateY }] }]}
        >
          <Text style={s.label}>Nome Completo</Text>
          <TextInput
            placeholder="Mario Rossi"
            value={name}
            onChangeText={setName}
            autoComplete="name"
            placeholderTextColor={C.dim}
            style={s.input}
            returnKeyType="next"
          />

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
            placeholder="Min. 8 caratteri, 1 maiuscola, 1 cifra, 1 speciale"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholderTextColor={C.dim}
            style={s.input}
            returnKeyType="done"
            onSubmitEditing={handleRegister}
          />
          <Text style={s.hintText}>
            La password deve contenere almeno 8 caratteri.
          </Text>

          {error ? (
            <View style={s.errorBox}>
              <Text style={s.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleRegister}
            disabled={isLoading || !isValid}
            style={({ pressed }) => [
              s.submitBtn,
              (isLoading || !isValid) && s.submitBtnDisabled,
              pressed && s.pressed,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={s.submitBtnText}>Crea Account →</Text>
            )}
          </Pressable>
        </Animated.View>

        {/* ── Login link ── */}
        <Animated.View style={{ opacity: linkOpacity }}>
          <Pressable
            onPress={() => router.back()}
            style={s.linkBtn}
          >
            <Text style={s.linkText}>
              Hai già un account?{' '}
              <Text style={s.linkHighlight}>Accedi</Text>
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

  backBtn: { marginBottom: 20, alignSelf: 'flex-start' },
  backText: { color: C.gold, fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.75 },

  headingArea: { marginBottom: 28 },
  heading: { fontSize: 32, fontWeight: '800', color: C.text, marginBottom: 4 },
  subHeading: { fontSize: 15, color: C.dim },

  form: { gap: 4, marginBottom: 28 },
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
  hintText: { color: C.dim, fontSize: 11, marginTop: 4, marginLeft: 2 },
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

  linkBtn: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.dim, fontSize: 15 },
  linkHighlight: { color: C.gold, fontWeight: '700' },
});
