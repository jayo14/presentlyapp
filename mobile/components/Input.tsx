import { View, TextInput, Text, StyleSheet, TouchableOpacity, ViewStyle, TextInputProps } from 'react-native';
import { forwardRef, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { Eye, EyeOff } from 'lucide-react-native';
import Fonts from '@/constants/fonts';
import { radius } from '@/constants/layout';

interface InputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  error?: string;
  helper?: string;
  editable?: boolean;
  icon?: React.ReactNode;
  containerStyle?: ViewStyle;
  maxLength?: number;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  autoFocus?: boolean;
}

export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    value,
    onChangeText,
    placeholder,
    secureTextEntry = false,
    keyboardType = 'default',
    autoCapitalize = 'none',
    error,
    helper,
    editable = true,
    icon,
    containerStyle,
    maxLength,
    returnKeyType,
    onSubmitEditing,
    autoComplete,
    textContentType,
    autoFocus,
  },
  ref
) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(secureTextEntry);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={[styles.label, { color: colors.text }]}>{label}</Text> : null}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.input,
            borderColor: error ? colors.error : isFocused ? colors.primary : colors.borderStrong,
            borderWidth: isFocused ? 2 : 1,
            opacity: editable ? 1 : 0.6,
          },
        ]}
      >
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <TextInput
          ref={ref}
          style={[styles.input, { color: colors.text }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          editable={editable}
          maxLength={maxLength}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          autoComplete={autoComplete}
          textContentType={textContentType}
          autoFocus={autoFocus}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          accessibilityLabel={label || placeholder}
        />
        {secureTextEntry ? (
          <TouchableOpacity
            style={styles.eye}
            onPress={() => setHidden((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            {hidden ? <Eye size={22} color={colors.textSecondary} /> : <EyeOff size={22} color={colors.textSecondary} />}
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <Text style={[styles.note, { color: colors.error }]}>{error}</Text>
      ) : helper ? (
        <Text style={[styles.note, { color: colors.textMuted }]}>{helper}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: Fonts.lexend.medium,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderRadius: radius.field,
    paddingLeft: 16,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    fontFamily: Fonts.lexend.regular,
  },
  eye: {
    width: 52,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    fontSize: 13,
    fontFamily: Fonts.lexend.regular,
  },
});
