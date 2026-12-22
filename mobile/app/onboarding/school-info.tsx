import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ChevronDown, Check } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { api } from '@/services/api';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Sheet } from '@/components/Sheet';
import { AuthScreen } from '@/components/AuthScreen';
import Fonts from '@/constants/fonts';

type Option = { id: string; name: string; detail?: string; short?: string };

const asArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data?.results)) return payload.data.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const toOptions = (rows: any[], nameKeys: string[], fallback: string): Option[] =>
  rows.map((item) => ({
    id: String(item.id),
    name: nameKeys.map((k) => item[k]).find(Boolean) || fallback,
    short: item.short_name || item.abbreviation || undefined,
    detail: [item.short_name || item.abbreviation, item.city].filter(Boolean).join(' · ') || undefined,
  }));

function Select({
  label,
  value,
  placeholder,
  disabled,
  onPress,
}: {
  label: string;
  value?: string;
  placeholder: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        style={[styles.select, { backgroundColor: colors.input, borderColor: colors.border, opacity: disabled ? 0.5 : 1 }]}
      >
        <Text style={[styles.selectText, { color: value ? colors.text : colors.textMuted }]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <ChevronDown size={20} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

function PickerSheet({
  visible,
  title,
  options,
  loading,
  selectedId,
  searchHint = 'Search',
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: Option[];
  loading: boolean;
  selectedId?: string;
  searchHint?: string;
  onSelect: (o: Option) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const shown = options.filter((o) => `${o.name} ${o.short ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()));

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Sheet visible={visible} title={title} onClose={close}>
      {options.length > 6 ? (
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={searchHint}
          placeholderTextColor={colors.textMuted}
          style={[styles.search, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]}
        />
      ) : null}
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 32 }} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(o) => o.id}
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: 360 }}
          ListEmptyComponent={<Text style={[styles.empty, { color: colors.textMuted }]}>Nothing found</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.optionRow, { borderBottomColor: colors.border }]}
              onPress={() => {
                setQuery('');
                onSelect(item);
              }}
              accessibilityRole="button"
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionText, { color: colors.text }]}>{item.name}</Text>
                {item.detail ? <Text style={[styles.detail, { color: colors.textMuted }]}>{item.detail}</Text> : null}
              </View>
              {item.id === selectedId ? <Check size={20} color={colors.goldInk} /> : null}
            </TouchableOpacity>
          )}
        />
      )}
    </Sheet>
  );
}

type Which = 'school' | 'college' | 'department' | null;

export default function SchoolInfoScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, isLoading, onboarding, checkAuth, signOut } = useAuth();
  const isLecturer = user?.role === 'lecturer';

  const [schools, setSchools] = useState<Option[]>([]);
  const [colleges, setColleges] = useState<Option[]>([]);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [school, setSchool] = useState<Option | null>(null);
  const [college, setCollege] = useState<Option | null>(null);
  const [department, setDepartment] = useState<Option | null>(null);
  const [idNumber, setIdNumber] = useState('');
  const [open, setOpen] = useState<Which>(null);
  const [listLoading, setListLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/auth/sign-in');
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    setListLoading(true);
    api.institutions
      .list()
      .then((res: any) => setSchools(toOptions(asArray(res), ['full_name', 'name', 'institution_name'], 'Unnamed institution')))
      .catch(() => setError('Could not load schools. Check your connection and try again.'))
      .finally(() => setListLoading(false));
  }, [user]);

  const pickSchool = async (o: Option) => {
    setSchool(o);
    setCollege(null);
    setDepartment(null);
    setColleges([]);
    setDepartments([]);
    setOpen(null);
    setError(null);
    setListLoading(true);
    try {
      const res: any = await api.colleges.list({ institution: o.id });
      const rows = asArray(res).filter((c: any) => {
        const linked = String(c.institution_id ?? c.institution ?? '');
        return !linked || linked === o.id;
      });
      setColleges(toOptions(rows, ['name', 'college_name'], 'Unnamed faculty'));
    } catch {
      setError('Could not load faculties for this school.');
    } finally {
      setListLoading(false);
    }
  };

  const pickCollege = async (o: Option) => {
    setCollege(o);
    setDepartment(null);
    setDepartments([]);
    setOpen(null);
    setError(null);
    setListLoading(true);
    try {
      const res: any = await api.departments.list({ college: o.id });
      const rows = asArray(res).filter((d: any) => {
        const linked = String(d.college_id ?? d.college ?? '');
        return !linked || linked === o.id;
      });
      setDepartments(toOptions(rows, ['name', 'department_name'], 'Unnamed department'));
    } catch {
      setError('Could not load departments for this faculty.');
    } finally {
      setListLoading(false);
    }
  };

  const canSubmit = !!school && !!college && !!department && idNumber.trim().length >= 4;

  const submit = async () => {
    if (!user || !school || !college || !department || !canSubmit) return;
    setLoading(true);
    setError(null);
    const result = await onboarding({
      institution: school.id,
      college: college.id,
      department: department.id,
      ...(isLecturer ? { staff_id: idNumber.trim() } : { matric_number: idNumber.trim() }),
      role: isLecturer ? 'LECTURER' : 'STUDENT',
    });
    if (!result.success) {
      setLoading(false);
      setError(result.error || 'Could not save your details. Try again.');
      return;
    }
    await checkAuth();
    setLoading(false);
    router.replace('/onboarding/success');
  };

  const leave = async () => {
    await signOut();
    router.replace('/auth/sign-in');
  };

  return (
    <AuthScreen
      showBack={false}
      title="Your academic profile"
      subtitle="This puts the right courses and sessions on your dashboard."
      footer={
        <TouchableOpacity style={styles.link} onPress={leave} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.textSecondary }]}>Sign out</Text>
        </TouchableOpacity>
      }
    >
      <Select label="School" placeholder="Select your school" value={school?.name} onPress={() => setOpen('school')} />
      <Select
        label="College or faculty"
        placeholder="Select your faculty"
        value={college?.name}
        disabled={!school}
        onPress={() => setOpen('college')}
      />
      <Select
        label="Department"
        placeholder="Select your department"
        value={department?.name}
        disabled={!college}
        onPress={() => setOpen('department')}
      />
      <Input
        label={isLecturer ? 'Staff ID' : 'Matric number'}
        value={idNumber}
        onChangeText={(t) => setIdNumber(t.toUpperCase())}
        placeholder={isLecturer ? 'Your staff ID' : 'Your matric number'}
        autoCapitalize="characters"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {error ? (
        <Text style={[styles.error, { color: colors.error }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button title="Finish setup" onPress={submit} loading={loading} disabled={!canSubmit} />
      <Text style={[styles.note, { color: colors.textMuted }]}>You can add a phone number and photo later in Profile.</Text>

      <PickerSheet
        visible={open === 'school'}
        title="School"
        searchHint="Search by full name or short name"
        options={schools}
        loading={listLoading && schools.length === 0}
        selectedId={school?.id}
        onSelect={pickSchool}
        onClose={() => setOpen(null)}
      />
      <PickerSheet
        visible={open === 'college'}
        title="Select your faculty"
        options={colleges}
        loading={listLoading}
        selectedId={college?.id}
        onSelect={pickCollege}
        onClose={() => setOpen(null)}
      />
      <PickerSheet
        visible={open === 'department'}
        title="Select your department"
        options={departments}
        loading={listLoading}
        selectedId={department?.id}
        onSelect={(o) => {
          setDepartment(o);
          setOpen(null);
        }}
        onClose={() => setOpen(null)}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontFamily: Fonts.lexend.semiBold,
  },
  select: {
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectText: {
    flex: 1,
    fontSize: 16,
    fontFamily: Fonts.lexend.regular,
  },
  search: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: Fonts.lexend.regular,
    marginBottom: 8,
  },
  optionRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
    gap: 12,
  },
  detail: {
    fontSize: 13,
    fontFamily: Fonts.lexend.regular,
  },
  optionText: {
    fontSize: 16,
    fontFamily: Fonts.lexend.medium,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: 15,
    fontFamily: Fonts.lexend.regular,
  },
  error: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
  note: {
    fontSize: 13,
    textAlign: 'center',
    fontFamily: Fonts.lexend.regular,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 15,
    fontFamily: Fonts.lexend.bold,
  },
});
