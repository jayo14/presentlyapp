import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useState } from 'react';
import * as Location from 'expo-location';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LocateFixed, MapPin, Plus } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useVenues } from '@/hooks/useLecturer';
import { api } from '@/services/api';
import { Button } from '@/components/Button';
import { FilterChip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Input } from '@/components/Input';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Sheet } from '@/components/Sheet';
import Fonts from '@/constants/fonts';
import { radius, TAB_BAR_HEIGHT } from '@/constants/layout';

const RADII = [30, 50, 80, 100];

export default function VenuesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const venues = useVenues();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [building, setBuilding] = useState('');
  const [size, setSize] = useState(50);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (saving) return;
    setOpen(false);
    setName('');
    setBuilding('');
    setSize(50);
    setCoords(null);
    setError(null);
  };

  const locate = async () => {
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Allow location access to set where this venue is.');
        return;
      }
      const { coords: c } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoords({ latitude: Number(c.latitude.toFixed(6)), longitude: Number(c.longitude.toFixed(6)) });
    } catch {
      setError('Could not read your location. Try again.');
    } finally {
      setLocating(false);
    }
  };

  const save = async () => {
    if (!name.trim()) {
      setError('Enter the venue name');
      return;
    }
    if (!coords) {
      setError('Use your current location while standing inside the room');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.venues.create({
        name: name.trim(),
        building_name: building.trim(),
        ...coords,
        verification_radius: size,
        gps_radius: size,
      });
      await queryClient.invalidateQueries({ queryKey: ['venues'] });
      setSaving(false);
      setOpen(false);
      setName('');
      setBuilding('');
      setCoords(null);
    } catch (e: any) {
      setSaving(false);
      setError(
        e?.response?.status === 403
          ? 'Your account cannot add venues. Ask your school admin to add it.'
          : 'Could not save the venue. Try again.'
      );
    }
  };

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
            <Button title="Add venue" variant="outline" icon={<Plus size={18} color={colors.text} />} onPress={() => setOpen(true)} style={{ marginTop: 6 }} />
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

      <Sheet visible={open} title="New venue" onClose={close}>
        <View style={styles.form}>
          <Input label="Venue" value={name} onChangeText={(t) => { setName(t); setError(null); }} placeholder="LT-04" />
          <Input label="Building" value={building} onChangeText={setBuilding} placeholder="Engineering Block" />
          <Button
            title={coords ? 'Location captured' : 'Use my current location'}
            variant="outline"
            icon={<LocateFixed size={18} color={colors.text} />}
            onPress={locate}
            loading={locating}
          />
          <Text style={[styles.sub, { color: colors.textMuted }]}>Stand inside the room first.</Text>
          <Text style={[styles.name, { color: colors.text }]}>Radius</Text>
          <View style={styles.chips}>
            {RADII.map((r) => (
              <FilterChip key={r} label={`${r} m`} selected={size === r} onPress={() => setSize(r)} />
            ))}
          </View>
          {error ? <Text style={[styles.sub, { color: colors.error }]} accessibilityLiveRegion="polite">{error}</Text> : null}
          <Button title="Save venue" onPress={save} loading={saving} />
        </View>
      </Sheet>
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
  form: { gap: 12, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
