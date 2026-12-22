import { View, Text, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { Button } from '@/components/Button';
import { ScreenHeader, goBackOr } from '@/components/ScreenHeader';
import { Sheet } from '@/components/Sheet';
import { initialsOf } from '@/components/CheckInList';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

const PICK: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };

export default function EditPhotoScreen() {
  return <EditPhoto fallback="/(student)/profile" />;
}

export function EditPhoto({ fallback }: { fallback: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, updateProfilePicture, refreshUser } = useAuth();
  const [sheet, setSheet] = useState(true);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const pick = async (source: 'camera' | 'library') => {
    const camera = source === 'camera';
    const { status } = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', camera ? 'Allow camera access to take a photo.' : 'Allow access to your photo library.');
      return;
    }
    const result = camera ? await ImagePicker.launchCameraAsync(PICK) : await ImagePicker.launchImageLibraryAsync(PICK);
    if (!result.canceled && result.assets[0]) {
      setPreview(result.assets[0].uri);
      setSheet(false);
    }
  };

  const upload = async () => {
    if (!preview) return;
    setUploading(true);
    try {
      const name = preview.split('/').pop() || 'avatar.jpg';
      const ext = /\.(\w+)$/.exec(name)?.[1];
      const formData = new FormData();
      formData.append('avatar', { uri: preview, name, type: ext ? `image/${ext}` : 'image/jpeg' } as any);
      const response: any = await api.auth.uploadAvatar(formData);
      if (!response?.avatar_url) throw new Error('No avatar returned');
      await updateProfilePicture(response.avatar_url);
      await refreshUser();
      goBackOr(router, fallback);
    } catch {
      Alert.alert('Upload failed', 'Could not save your photo. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const remove = () => {
    Alert.alert('Remove photo', 'Remove your current profile photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await updateProfilePicture('');
          await refreshUser();
        },
      },
    ]);
  };

  if (preview) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.pad}>
          <ScreenHeader title="Adjust photo" onBack={() => setPreview(null)} />
        </View>
        <View style={styles.center}>
          <Image source={{ uri: preview }} style={styles.preview} />
        </View>
        <View style={[styles.pad, styles.footer]}>
          <Button title="Use photo" onPress={upload} loading={uploading} />
          <Button title="Choose another" variant="ghost" size="sm" onPress={() => { setPreview(null); setSheet(true); }} disabled={uploading} />
        </View>
      </SafeAreaView>
    );
  }

  const options = [
    { label: 'Take a photo', Icon: Camera, onPress: () => pick('camera') },
    { label: 'Choose from library', Icon: ImageIcon, onPress: () => pick('library') },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.pad}>
        <ScreenHeader title="Profile" fallback={fallback} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {user?.profilePicture ? (
            <Image source={{ uri: user.profilePicture }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Text style={[styles.initials, { color: colors.onPrimary }]}>{initialsOf(user?.fullName || 'U')}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>{user?.fullName}</Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>{user?.matricNumber || user?.staffId || user?.email}</Text>
          </View>
        </View>
        <Button title="Change photo" variant="secondary" onPress={() => setSheet(true)} />
      </View>

      <Sheet visible={sheet} title="Profile photo" onClose={() => setSheet(false)}>
        {options.map(({ label, Icon, onPress }) => (
          <TouchableOpacity key={label} style={[styles.option, { borderBottomColor: colors.border }]} onPress={onPress} accessibilityRole="button">
            <Icon size={22} color={colors.goldInk} />
            <Text style={[styles.optionText, { color: colors.text }]}>{label}</Text>
          </TouchableOpacity>
        ))}
        {user?.profilePicture ? (
          <TouchableOpacity style={[styles.option, { borderBottomColor: colors.border }]} onPress={() => { setSheet(false); remove(); }} accessibilityRole="button">
            <Trash2 size={22} color={colors.error} />
            <Text style={[styles.optionText, { color: colors.error }]}>Remove photo</Text>
          </TouchableOpacity>
        ) : null}
        <Button title="Cancel" variant="ghost" size="sm" onPress={() => setSheet(false)} style={{ marginTop: 8 }} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { paddingHorizontal: 24, gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderWidth: 1, borderRadius: radius.card },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 22, fontFamily: Fonts.lexend.extraBold },
  name: { fontSize: 20, fontFamily: Fonts.lexend.bold },
  sub: { fontSize: 13, fontFamily: Fonts.lexend.regular },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth },
  optionText: { fontSize: 16, fontFamily: Fonts.lexend.semiBold },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  preview: { width: 280, height: 280, borderRadius: 140 },
  footer: { paddingBottom: 110 },
});
