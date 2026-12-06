import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput as RNTextInput,
  View,
} from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { azColors, radius, spacing } from '@/shared/theme';

export interface SelectOption<TValue extends string | number = number> {
  value: TValue;
  label: string;
  subtitle?: string;
  testID?: string;
}

interface SearchableSelectProps<TValue extends string | number = number> {
  label: string;
  required?: boolean;
  placeholder: string;
  searchPlaceholder?: string;
  value?: TValue;
  displayValue?: string;
  options: SelectOption<TValue>[];
  onSelect: (option: SelectOption<TValue>) => void;
  disabled?: boolean;
  disabledHint?: string;
  loading?: boolean;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  emptyText?: string;
  testID?: string;
}

interface OptionRowProps<TValue extends string | number> {
  item: SelectOption<TValue>;
  selected: boolean;
  onPress: (item: SelectOption<TValue>) => void;
}

function OptionRowInner<TValue extends string | number>({
  item,
  selected,
  onPress,
}: OptionRowProps<TValue>) {
  return (
    <Pressable
      testID={item.testID}
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.optionRow,
        selected ? styles.optionRowSelected : null,
        pressed ? styles.optionRowPressed : null,
      ]}
    >
      <View style={styles.optionTextWrap}>
        <Text
          style={[styles.optionLabel, selected ? styles.optionLabelSelected : null]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
        {item.subtitle ? (
          <Text style={styles.optionSubtitle} numberOfLines={1}>
            {item.subtitle}
          </Text>
        ) : null}
      </View>

      {selected ? (
        <View style={styles.checkBadge}>
          <MaterialCommunityIcons name="check" size={14} color="#FFFFFF" />
        </View>
      ) : (
        <View style={styles.radioRing} />
      )}
    </Pressable>
  );
}

const SelectOptionRow = React.memo(OptionRowInner) as typeof OptionRowInner;

function SearchableSelectInner<TValue extends string | number = number>({
  label,
  required = false,
  placeholder,
  searchPlaceholder,
  value,
  displayValue,
  options,
  onSelect,
  disabled = false,
  disabledHint,
  loading = false,
  icon = 'map-marker-outline',
  emptyText = 'No matching options found',
  testID,
}: SearchableSelectProps<TValue>) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedOption = useMemo(
    () => (value !== undefined ? options.find((opt) => opt.value === value) : undefined),
    [options, value],
  );

  const resolvedLabel = selectedOption?.label ?? (displayValue?.trim() || '');
  const hasValue = resolvedLabel.length > 0;

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle ? opt.subtitle.toLowerCase().includes(q) : false),
    );
  }, [options, searchQuery]);

  const handleOpen = useCallback(() => {
    if (disabled || loading) return;
    setSearchQuery('');
    setOpen(true);
  }, [disabled, loading]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setSearchQuery('');
  }, []);

  const handlePick = useCallback(
    (item: SelectOption<TValue>) => {
      onSelect(item);
      setOpen(false);
      setSearchQuery('');
    },
    [onSelect],
  );

  const renderItem = useCallback(
    ({ item }: { item: SelectOption<TValue> }) => (
      <SelectOptionRow
        item={item}
        selected={value !== undefined && item.value === value}
        onPress={handlePick}
      />
    ),
    [handlePick, value],
  );

  const keyExtractor = useCallback((item: SelectOption<TValue>) => String(item.value), []);

  return (
    <View style={styles.fieldGroup}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, disabled ? styles.labelDisabled : null]}>
          {label}
          {required ? <Text style={styles.requiredMark}> *</Text> : null}
        </Text>
        {disabled && disabledHint ? (
          <Text style={styles.disabledHint}>{disabledHint}</Text>
        ) : null}
      </View>

      <Pressable
        testID={testID}
        onPress={handleOpen}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${hasValue ? resolvedLabel : placeholder}`}
        accessibilityState={{ disabled: disabled || loading, expanded: open }}
        style={({ pressed }) => [
          styles.trigger,
          open ? styles.triggerFocused : null,
          hasValue && !disabled ? styles.triggerSelected : null,
          disabled ? styles.triggerDisabled : null,
          pressed && !disabled && !loading ? styles.triggerPressed : null,
        ]}
      >
        <View
          style={[
            styles.leadingIconBox,
            hasValue && !disabled ? styles.leadingIconBoxActive : null,
            disabled ? styles.leadingIconBoxDisabled : null,
          ]}
        >
          <MaterialCommunityIcons
            name={icon}
            size={18}
            color={
              disabled
                ? azColors.disabled
                : hasValue
                  ? azColors.primary
                  : azColors.muted
            }
          />
        </View>

        <View style={styles.triggerTextWrap}>
          <Text
            style={[
              styles.triggerValue,
              !hasValue ? styles.triggerPlaceholder : null,
              disabled ? styles.triggerTextDisabled : null,
            ]}
            numberOfLines={1}
          >
            {loading ? 'Loading...' : hasValue ? resolvedLabel : placeholder}
          </Text>
          {selectedOption?.subtitle && !disabled ? (
            <Text style={styles.triggerSubtitle} numberOfLines={1}>
              {selectedOption.subtitle}
            </Text>
          ) : null}
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={azColors.primary} />
        ) : (
          <View style={styles.chevronWrap}>
            <MaterialCommunityIcons
              name={open ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={disabled ? azColors.disabled : azColors.muted}
            />
          </View>
        )}
      </Pressable>

      <RNModal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.backdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
          </View>

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.md) },
            ]}
          >
            <View style={styles.handleBar} />

            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleGroup}>
                <Text variant="titleMedium" style={styles.sheetTitle}>
                  Select {label}
                </Text>
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{filteredOptions.length}</Text>
                </View>
              </View>
              <Pressable
                onPress={handleClose}
                style={({ pressed }) => [styles.closeBtn, pressed ? styles.closeBtnPressed : null]}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <MaterialCommunityIcons name="close" size={18} color={azColors.navy} />
              </Pressable>
            </View>

            {/* Search Input */}
            <View style={styles.searchContainer}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={azColors.muted}
                style={styles.searchIcon}
              />
              <RNTextInput
                testID={testID ? `${testID}.searchInput` : undefined}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={searchPlaceholder ?? `Search ${label.toLowerCase()}...`}
                placeholderTextColor={azColors.disabled}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                style={styles.searchInput}
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={18}
                    color={azColors.muted}
                  />
                </Pressable>
              ) : null}
            </View>

            {/* Virtualized Options List */}
            <FlatList
              data={filteredOptions}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              initialNumToRender={16}
              maxToRenderPerBatch={20}
              windowSize={7}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <View style={styles.emptyIconCircle}>
                    <MaterialCommunityIcons
                      name="map-search-outline"
                      size={26}
                      color={azColors.muted}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>{emptyText}</Text>
                  {searchQuery.trim().length > 0 ? (
                    <Pressable
                      onPress={() => setSearchQuery('')}
                      style={styles.clearFilterBtn}
                    >
                      <Text style={styles.clearFilterText}>Clear search</Text>
                    </Pressable>
                  ) : null}
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
      </RNModal>
    </View>
  );
}

export const SearchableSelect = React.memo(SearchableSelectInner) as typeof SearchableSelectInner;

const styles = StyleSheet.create({
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: azColors.navy,
    letterSpacing: -0.1,
  },
  labelDisabled: {
    color: azColors.muted,
  },
  requiredMark: {
    color: azColors.danger,
  },
  disabledHint: {
    fontSize: 11,
    color: azColors.disabled,
    fontWeight: '500',
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 14,
    backgroundColor: azColors.surface,
    borderWidth: 1.5,
    borderColor: azColors.border,
    gap: spacing.sm,
    ...Platform.select({
      ios: {
        shadowColor: azColors.navy,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  triggerPressed: {
    opacity: 0.85,
  },
  triggerFocused: {
    borderColor: azColors.primary,
    backgroundColor: '#FAFCFF',
  },
  triggerSelected: {
    borderColor: '#CBD5E1',
  },
  triggerDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    elevation: 0,
    shadowOpacity: 0,
  },
  leadingIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadingIconBoxActive: {
    backgroundColor: azColors.primarySoft,
  },
  leadingIconBoxDisabled: {
    backgroundColor: '#F1F5F9',
  },
  triggerTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  triggerValue: {
    fontSize: 14.5,
    fontWeight: '600',
    color: azColors.navy,
  },
  triggerPlaceholder: {
    fontWeight: '500',
    color: azColors.disabled,
  },
  triggerTextDisabled: {
    color: azColors.disabled,
  },
  triggerSubtitle: {
    fontSize: 11.5,
    color: azColors.muted,
    marginTop: 1,
  },
  chevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  sheet: {
    backgroundColor: azColors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '78%',
    minHeight: '46%',
    paddingTop: spacing.xs,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.14,
        shadowRadius: 18,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  sheetTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sheetTitle: {
    color: azColors.navy,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  countPill: {
    backgroundColor: azColors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: azColors.primary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnPressed: {
    backgroundColor: '#E2E8F0',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: azColors.border,
  },
  searchIcon: {
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: azColors.navy,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: azColors.surface,
  },
  optionRowSelected: {
    backgroundColor: azColors.primarySoft,
  },
  optionRowPressed: {
    backgroundColor: '#F1F5F9',
  },
  optionTextWrap: {
    flex: 1,
    marginRight: spacing.sm,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: azColors.navy,
  },
  optionLabelSelected: {
    color: azColors.primary,
    fontWeight: '700',
  },
  optionSubtitle: {
    fontSize: 12,
    color: azColors.muted,
    marginTop: 2,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: azColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioRing: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.xs,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: azColors.muted,
  },
  clearFilterBtn: {
    marginTop: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: azColors.primarySoft,
  },
  clearFilterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: azColors.primary,
  },
});
