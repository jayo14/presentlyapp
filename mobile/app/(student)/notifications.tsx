import { View, Text, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator, StyleSheet } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/services/api';
import { useTheme } from '@/hooks/useTheme';
import { Segmented } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

const when = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)} h ago`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export default function NotificationsScreen() {
  return <Notifications fallback="/(student)" />;
}

export function Notifications({ fallback }: { fallback: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const data: any = await api.notifications.list();
      setItems(Array.isArray(data) ? data : data.results || []);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const read = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    try {
      await api.notifications.read(id);
    } catch {
      load();
    }
  };

  const readAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await api.notifications.markAllRead();
    } catch {
      load();
    }
  };

  const unread = items.filter((n) => !n.is_read).length;
  const shown = filter === 'unread' ? items.filter((n) => !n.is_read) : items;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={{ paddingHorizontal: 24 }}>
        <ScreenHeader
          title=""
          fallback={fallback}
          right={
            unread > 0 ? (
              <TouchableOpacity style={styles.markAll} onPress={readAll} accessibilityRole="button">
                <Text style={[styles.markAllText, { color: colors.goldInk }]}>Mark all read</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      </View>
      <View style={styles.head}>
        <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
        <Segmented
          options={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: unread > 0 ? `Unread (${unread})` : 'Unread' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(n) => String(n.id)}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24, gap: 10, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              title={failed ? 'Could not load notifications' : filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
              message={failed ? 'Pull down to try again.' : undefined}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => !item.is_read && read(item.id)}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: item.is_read ? colors.border : colors.primary }]}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.is_read ? '' : 'Unread. '}Tap to mark as read`}
            >
              {!item.is_read ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.cardBody, { color: colors.textSecondary }]}>{item.message}</Text>
                <Text style={[styles.time, { color: colors.textMuted }]}>{when(item.created_at)}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  head: { paddingHorizontal: 24, gap: 16, paddingBottom: 16 },
  title: { fontSize: 28, letterSpacing: -0.5, fontFamily: Fonts.lexend.extraBold },
  markAll: { minHeight: 44, justifyContent: 'center' },
  markAllText: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  card: { borderRadius: radius.card, borderWidth: 1, padding: 16, flexDirection: 'row', gap: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  cardTitle: { fontSize: 15, fontFamily: Fonts.lexend.bold },
  cardBody: { fontSize: 14, lineHeight: 20, fontFamily: Fonts.lexend.regular },
  time: { fontSize: 12, fontFamily: Fonts.lexend.regular, marginTop: 4 },
});
