import { View } from 'react-native';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Sheet } from '@/components/Sheet';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';

export function PhoneSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, onboarding } = useAuth();
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (visible) {
      setPhone(user?.phoneNumber || '');
      setError(undefined);
    }
  }, [visible, user?.phoneNumber]);

  const save = async () => {
    const value = phone.trim();
    if (value && !/^\+?[0-9 ]{7,15}$/.test(value)) {
      setError('Enter a valid phone number');
      return;
    }
    setSaving(true);
    const result = await onboarding({ phone_number: value });
    setSaving(false);
    if (!result.success) {
      setError('Could not save your number. Try again.');
      return;
    }
    onClose();
  };

  return (
    <Sheet visible={visible} title="Phone number" onClose={() => !saving && onClose()}>
      <View style={{ marginVertical: 8, gap: 16 }}>
        <Input
          label="Phone number (optional)"
          value={phone}
          onChangeText={(t) => {
            setPhone(t);
            setError(undefined);
          }}
          keyboardType="phone-pad"
          autoComplete="tel"
          error={error}
        />
        <Button title="Save" onPress={save} loading={saving} />
      </View>
    </Sheet>
  );
}
