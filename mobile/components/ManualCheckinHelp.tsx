import { Text, StyleSheet } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { Sheet } from '@/components/Sheet';
import { Button } from '@/components/Button';
import Fonts from '@/constants/fonts';

export function ManualCheckinHelp({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  return (
    <Sheet visible={visible} title="Ask for manual check-in" onClose={onClose}>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Before class ends, ask your lecturer or class rep to mark you present. Give them your matric number.
      </Text>
      {user?.matricNumber ? <Text style={[styles.matric, { color: colors.text }]}>{user.matricNumber}</Text> : null}
      <Button title="Got it" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 22, fontFamily: Fonts.lexend.regular },
  matric: { fontSize: 24, fontFamily: Fonts.lexend.bold, textAlign: 'center', marginVertical: 16 },
});
