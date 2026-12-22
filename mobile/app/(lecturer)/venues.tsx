import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useVenues } from '@/hooks/useLecturer';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

export default function VenuesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const venues = useVenues();
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <ScreenHeader title="Venues" fallback="/(lecturer)/profile" />
      </View>
      {venues.isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={venues.data ?? []}
          keyExtractor={(v: any) => String(v.id)}
          contentContainerStyle={[styles.list, { paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }]}
          refreshControl={<RefreshControl refreshing={venues.isRefetching} onRefresh={() => venues.refetch()} tintColor={colors.primary} />}
          ListHeaderComponent={
            <Text style={[styles.lead, { color: colors.textSecondary }]}>Students must be inside the radius to check in.</Text>
          }
          ListEmptyComponent={
            <EmptyState
              title={venues.isError ? 'Could not load venues' : 'No venues yet'}
              message={venues.isError ? 'Pull down to try again.' : undefined}
            />
          }
          ListFooterComponent={
            <Text style={[styles.sub, styles.note, { color: colors.textMuted }]}>
              Need another venue? Ask your school admin to add it.
            </Text>
          }
          renderItem={({ item }: { item: any }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.icon, { backgroundColor: colors.goldSoft }]}>
                <MapPin size={20} color={colors.goldInk} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                {item.building_name || item.building ? (
                  <Text style={[styles.sub, { color: colors.textMuted }]}>{item.building_name || item.building}</Text>
                ) : null}
              </View>
              <Text style={[styles.radius, { color: colors.textSecondary }]}>{item.verification_radius} m</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24 },
  list: { paddingHorizontal: 24, gap: 10 },
  lead: { fontSize: 14, fontFamily: Fonts.lexend.regular, marginBottom: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderRadius: radius.card },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontFamily: Fonts.lexend.semiBold },
  sub: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  radius: { fontSize: 14, fontFamily: Fonts.lexend.bold },
  note: { textAlign: 'center', marginTop: 8 },
});
