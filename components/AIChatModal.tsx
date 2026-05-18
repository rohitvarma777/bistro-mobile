import { useState, useRef, useEffect } from 'react';
import {
  View, Text, Modal, TextInput, Pressable,
  ActivityIndicator, StyleSheet, FlatList, KeyboardAvoidingView, Platform,
} from 'react-native';
import { api } from '@/lib/apiClient';
import { useCartStore } from '@/store';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

const SUGGESTIONS = [
  "What's on the menu?",
  'Add 2 burgers',
  'Remove the pasta',
  'Clear my cart',
];

const WELCOME: Message = {
  id: 'welcome',
  role: 'assistant',
  text: "Hey! 👋 I'm your Bistro assistant. Tell me what you'd like to order, change, or ask about the menu!",
};

export default function AIChatModal({ visible, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { syncCart } = useCartStore();
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (visible) setMessages([WELCOME]);
  }, [visible]);

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const send = async (text: string) => {
    const userText = text.trim();
    if (!userText || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    scrollToBottom();

    try {
      const res = await api.post('/ai/chat', { message: userText });

      // Sync cart only when an action modified it (not for list queries)
      const isListOnly = res.data.actions?.length === 1 && res.data.actions[0]?.action === 'list';
      if (!isListOnly) await syncCart();

      const aiText =
        res.data.message ||
        (res.data.actions?.length
          ? `Applied ${res.data.actions.length} action(s) to your cart! 🛒`
          : "I couldn't understand that. Try: \"Add 2 burgers\" or \"Remove the salad\"");

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: aiText,
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: err?.response?.status === 401
          ? 'Session expired — please log in again.'
          : 'Something went wrong. Please try again.',
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={s.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={s.backdrop} onPress={onClose} />

        <View style={s.sheet}>
          {/* Header */}
          <View style={s.header}>
            <View style={s.headerLeft}>
              <View style={s.avatar}>
                <Text style={s.avatarIcon}>✨</Text>
              </View>
              <View>
                <Text style={s.headerTitle}>Bistro Assistant</Text>
                <Text style={s.headerSub}>AI-powered ordering</Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={s.closeBtn}>
              <Text style={s.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Messages */}
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={m => m.id}
            style={s.messageList}
            contentContainerStyle={s.messageContent}
            onContentSizeChange={scrollToBottom}
            renderItem={({ item }) => (
              <View style={[s.bubble, item.role === 'user' ? s.userBubble : s.aiBubble]}>
                <Text style={[s.bubbleText, item.role === 'user' ? s.userText : s.aiText]}>
                  {item.text}
                </Text>
              </View>
            )}
          />

          {/* Typing indicator */}
          {loading && (
            <View style={s.typingRow}>
              <View style={s.aiBubble}>
                <ActivityIndicator size="small" color="#7c3aed" style={{ paddingHorizontal: 4 }} />
              </View>
            </View>
          )}

          {/* Suggestion chips (only shown when conversation is fresh) */}
          {messages.length <= 1 && !loading && (
            <View style={s.suggestions}>
              {SUGGESTIONS.map(suggestion => (
                <Pressable key={suggestion} style={sug.chip} onPress={() => send(suggestion)}>
                  <Text style={sug.chipText}>{suggestion}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Input row */}
          <View style={s.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Message Bistro Assistant…"
              placeholderTextColor="#475569"
              style={s.input}
              multiline
              returnKeyType="send"
              onSubmitEditing={() => send(input)}
              blurOnSubmit={false}
            />
            <Pressable
              onPress={() => send(input)}
              disabled={loading || !input.trim()}
              style={[s.sendBtn, (loading || !input.trim()) && s.sendDisabled]}
            >
              <Text style={s.sendIcon}>↑</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '80%',
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIcon: { fontSize: 20 },
  headerTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  headerSub: { color: '#64748b', fontSize: 12, marginTop: 1 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: { color: '#94a3b8', fontSize: 14, fontWeight: '600' },
  messageList: { flexGrow: 0 },
  messageContent: { paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  aiBubble: {
    backgroundColor: '#1e293b',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: '#7c3aed',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 15, lineHeight: 21 },
  aiText: { color: '#e2e8f0' },
  userText: { color: '#fff' },
  typingRow: { paddingHorizontal: 16, paddingBottom: 4 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    margin: 12,
    backgroundColor: '#1e293b',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 100,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  sendDisabled: { backgroundColor: '#4c1d95' },
  sendIcon: { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: -1 },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});

const sug = StyleSheet.create({
  chip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipText: { color: '#94a3b8', fontSize: 13, fontWeight: '500' },
});
