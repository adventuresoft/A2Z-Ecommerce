import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Button,
  Divider,
  Portal,
  Switch,
  Text,
  TextInput,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  accountAddressesControllerCreateAddress,
  accountAddressesControllerUpdateAddress,
  ApiError,
  useLocationsControllerGetDistricts,
  useLocationsControllerGetDivisions,
  useLocationsControllerGetPostOffices,
  useLocationsControllerGetThanas,
  type UserAddressResponseDto,
} from '@repo/api-client';
import { STALE_TIMES } from '@/shared/api/query-client';
import {
  SearchableSelect,
  type SelectOption,
} from '@/shared/components/searchable-select';
import { azColors, radius, spacing } from '@/shared/theme';
import { isValidBdPhone, normalizeBdPhone } from '@/shared/utils/bd-phone';

interface AddressFormModalProps {
  visible: boolean;
  editingAddress?: UserAddressResponseDto | null;
  onDismiss: () => void;
  onSaved: (address: UserAddressResponseDto) => void;
}

const LABEL_PRESETS: Array<{
  value: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}> = [
  { value: 'Home', icon: 'home-outline' },
  { value: 'Office', icon: 'briefcase-outline' },
  { value: 'Other', icon: 'map-marker-outline' },
];

function asStr(val: unknown): string {
  return typeof val === 'string' ? val : '';
}

function asNum(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

export function AddressFormModal({
  visible,
  editingAddress,
  onDismiss,
  onSaved,
}: AddressFormModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pendingScrollToBottomRef = useRef(false);

  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [isDefaultShipping, setIsDefaultShipping] = useState(true);

  const [divisionId, setDivisionId] = useState<number | undefined>(undefined);
  const [divisionName, setDivisionName] = useState('');
  const [districtId, setDistrictId] = useState<number | undefined>(undefined);
  const [districtName, setDistrictName] = useState('');
  const [thanaId, setThanaId] = useState<number | undefined>(undefined);
  const [thanaName, setThanaName] = useState('');
  const [postOfficeId, setPostOfficeId] = useState<number | undefined>(undefined);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setPostOfficeId(undefined);
    if (editingAddress) {
      setLabel(asStr(editingAddress.label) || 'Home');
      setRecipientName(editingAddress.recipientName);
      setPhone(editingAddress.phone);
      setStreetAddress(editingAddress.streetAddress);
      setPostalCode(editingAddress.postalCode);
      setIsDefaultShipping(editingAddress.isDefaultShipping);
      setDivisionId(asNum(editingAddress.divisionId));
      setDivisionName(asStr(editingAddress.state));
      setDistrictId(asNum(editingAddress.districtId));
      setDistrictName(editingAddress.city);
      setThanaId(asNum(editingAddress.thanaId));
      setThanaName(asStr(editingAddress.thana));
    } else {
      setLabel('Home');
      setRecipientName('');
      setPhone('');
      setStreetAddress('');
      setPostalCode('');
      setIsDefaultShipping(true);
      setDivisionId(undefined);
      setDivisionName('');
      setDistrictId(undefined);
      setDistrictName('');
      setThanaId(undefined);
      setThanaName('');
    }
  }, [visible, editingAddress]);

  // Close full-screen address modal cleanly on Android hardware back press
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => sub.remove();
  }, [visible, onDismiss]);

  // Track keyboard height so bottom fields (street, postal code) always stay visible above keyboard
  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  useEffect(() => {
    if (keyboardHeight > 0 && pendingScrollToBottomRef.current) {
      pendingScrollToBottomRef.current = false;
      const timer = setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 60);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [keyboardHeight]);

  const scrollToBottomField = useCallback(() => {
    pendingScrollToBottomRef.current = true;
    if (keyboardHeight > 0) {
      pendingScrollToBottomRef.current = false;
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 60);
    }
  }, [keyboardHeight]);

  const divisionsQuery = useLocationsControllerGetDivisions({
    query: { enabled: visible, staleTime: STALE_TIMES.LOCATIONS },
  });
  const districtsQuery = useLocationsControllerGetDistricts(
    divisionId ? { divisionId } : undefined,
    {
      query: { enabled: visible && Boolean(divisionId), staleTime: STALE_TIMES.LOCATIONS },
    },
  );
  const thanasQuery = useLocationsControllerGetThanas(
    districtId ? { districtId } : undefined,
    {
      query: { enabled: visible && Boolean(districtId), staleTime: STALE_TIMES.LOCATIONS },
    },
  );
  const postOfficesQuery = useLocationsControllerGetPostOffices(
    thanaId ? { thanaId } : undefined,
    {
      query: { enabled: visible && Boolean(thanaId), staleTime: STALE_TIMES.LOCATIONS },
    },
  );

  const divisions = divisionsQuery.data?.data ?? [];
  const districts = districtsQuery.data?.data ?? [];
  const thanas = thanasQuery.data?.data ?? [];
  const postOffices = postOfficesQuery.data?.data ?? [];

  const divisionOptions = useMemo<SelectOption<number>[]>(
    () =>
      divisions.map((div) => ({
        value: div.id,
        label: div.name,
        subtitle: asStr(div.bnName) || undefined,
        testID: `address.division.${div.name}`,
      })),
    [divisions],
  );

  const districtOptions = useMemo<SelectOption<number>[]>(
    () =>
      districts.map((dist) => ({
        value: dist.id,
        label: dist.name,
        subtitle: asStr(dist.bnName) || undefined,
        testID: `address.district.${dist.name}`,
      })),
    [districts],
  );

  const thanaOptions = useMemo<SelectOption<number>[]>(
    () =>
      thanas.map((th) => ({
        value: th.id,
        label: th.name,
        subtitle: asStr(th.bnName) || undefined,
        testID: `address.thana.${th.name}`,
      })),
    [thanas],
  );

  const postOfficeOptions = useMemo<SelectOption<number>[]>(
    () =>
      postOffices.map((po) => {
        const poName = asStr(po.name) || `Post Office #${po.id}`;
        const poCode = asStr(po.postalCode);
        const bnName = asStr(po.bnName);
        return {
          value: po.id,
          label: poCode ? `${poName} (${poCode})` : poName,
          subtitle: bnName || (poCode ? `Postal Code: ${poCode}` : undefined),
        };
      }),
    [postOffices],
  );

  const handleSelectDivision = useCallback((opt: SelectOption<number>) => {
    setDivisionId(opt.value);
    setDivisionName(opt.label);
    setDistrictId(undefined);
    setDistrictName('');
    setThanaId(undefined);
    setThanaName('');
    setPostOfficeId(undefined);
    setErrorMsg(null);
  }, []);

  const handleSelectDistrict = useCallback((opt: SelectOption<number>) => {
    setDistrictId(opt.value);
    setDistrictName(opt.label);
    setThanaId(undefined);
    setThanaName('');
    setPostOfficeId(undefined);
    setErrorMsg(null);
  }, []);

  const handleSelectThana = useCallback((opt: SelectOption<number>) => {
    setThanaId(opt.value);
    setThanaName(opt.label);
    setPostOfficeId(undefined);
    setErrorMsg(null);
  }, []);

  const handleSelectPostOffice = useCallback(
    (opt: SelectOption<number>) => {
      setPostOfficeId(opt.value);
      const matched = postOffices.find((po) => po.id === opt.value);
      const poCode = asStr(matched?.postalCode);
      if (poCode) {
        setPostalCode(poCode);
      }
    },
    [postOffices],
  );

  const handleSave = async () => {
    Keyboard.dismiss();
    const cleanPhone = normalizeBdPhone(phone);
    if (!recipientName.trim()) {
      setErrorMsg('Recipient name is required');
      return;
    }
    if (!isValidBdPhone(cleanPhone)) {
      setErrorMsg('Enter a valid 11-digit BD mobile number (01XXXXXXXXX)');
      return;
    }
    if (!districtName.trim()) {
      setErrorMsg('Select a Division and District');
      return;
    }
    if (!streetAddress.trim()) {
      setErrorMsg('Street address is required');
      return;
    }
    if (!postalCode.trim()) {
      setErrorMsg('Postal code is required');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const payload = {
        label: label.trim() || 'Home',
        recipientName: recipientName.trim(),
        phone: cleanPhone,
        streetAddress: streetAddress.trim(),
        city: districtName.trim(),
        state: divisionName.trim() || undefined,
        thana: thanaName.trim() || undefined,
        divisionId,
        districtId,
        thanaId,
        postalCode: postalCode.trim(),
        country: 'Bangladesh',
        isDefaultShipping,
      };

      if (editingAddress) {
        const res = await accountAddressesControllerUpdateAddress(
          editingAddress.id,
          payload,
        );
        if (res.status === 200) {
          onSaved(res.data);
          onDismiss();
        }
      } else {
        const res = await accountAddressesControllerCreateAddress(payload);
        if (res.status === 201) {
          onSaved(res.data);
          onDismiss();
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('app.errorSubtitle'));
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  const locationsUnavailable =
    !divisionsQuery.isLoading && divisions.length === 0;

  return (
    <Portal>
      <View style={styles.fullScreenContainer}>
        {/* Full-Height Safe-Area Header */}
        <View
          style={[
            styles.header,
            { paddingTop: Math.max(insets.top, spacing.sm) + spacing.xs },
          ]}
        >
          <View style={styles.headerTitleWrap}>
            <View style={styles.headerIconBadge}>
              <MaterialCommunityIcons
                name="map-marker-plus-outline"
                size={20}
                color={azColors.primary}
              />
            </View>
            <View>
              <Text variant="titleMedium" style={styles.title}>
                {editingAddress ? 'Edit Address' : t('checkout.addAddress')}
              </Text>
              <Text style={styles.headerSubtitle}>
                Bangladesh delivery details
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              onDismiss();
            }}
            style={({ pressed }) => [
              styles.closeBtn,
              pressed ? styles.closeBtnPressed : null,
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('app.cancel')}
          >
            <MaterialCommunityIcons name="close" size={18} color={azColors.navy} />
          </Pressable>
        </View>
        <Divider />

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scrollViewRef}
            style={styles.flex}
            contentContainerStyle={[
              styles.body,
              {
                paddingBottom:
                  Math.max(insets.bottom, spacing.lg) +
                  (keyboardHeight > 0 ? keyboardHeight + spacing.xl : spacing.lg),
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Address Label Pills */}
            <View style={styles.presetRow}>
              {LABEL_PRESETS.map((preset) => {
                const active = label === preset.value;
                return (
                  <Pressable
                    key={preset.value}
                    onPress={() => setLabel(preset.value)}
                    style={[
                      styles.presetPill,
                      active ? styles.presetPillActive : null,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <MaterialCommunityIcons
                      name={preset.icon}
                      size={15}
                      color={active ? azColors.primary : azColors.muted}
                    />
                    <Text
                      style={[
                        styles.presetText,
                        active ? styles.presetTextActive : null,
                      ]}
                    >
                      {preset.value}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Contact Details */}
            <TextInput
              testID="address.recipientNameInput"
              mode="outlined"
              label={t('auth.nameLabel')}
              value={recipientName}
              onChangeText={setRecipientName}
              outlineColor={azColors.border}
              activeOutlineColor={azColors.primary}
              outlineStyle={styles.inputOutline}
              style={styles.input}
            />
            <TextInput
              testID="address.phoneInput"
              mode="outlined"
              label={t('auth.phoneLabel')}
              placeholder="01XXXXXXXXX"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              outlineColor={azColors.border}
              activeOutlineColor={azColors.primary}
              outlineStyle={styles.inputOutline}
              style={styles.input}
            />

            {/* Location Select Boxes (Division -> District -> Thana) */}
            <View style={styles.locationCard}>
              <View style={styles.sectionHeader}>
                <MaterialCommunityIcons
                  name="map-outline"
                  size={15}
                  color={azColors.primary}
                />
                <Text style={styles.sectionHeading}>DELIVERY LOCATION</Text>
              </View>

              <SearchableSelect
                testID="address.divisionSelect"
                label="Division"
                required
                placeholder="Select division"
                searchPlaceholder="Search division (e.g. Dhaka, Chattogram)..."
                value={divisionId}
                displayValue={divisionName}
                options={divisionOptions}
                onSelect={handleSelectDivision}
                loading={divisionsQuery.isLoading}
                disabled={locationsUnavailable}
                icon="map-legend"
              />

              <SearchableSelect
                testID="address.districtSelect"
                label="District"
                required
                placeholder="Select district"
                searchPlaceholder="Search district..."
                value={districtId}
                displayValue={districtName}
                options={districtOptions}
                onSelect={handleSelectDistrict}
                loading={Boolean(divisionId) && districtsQuery.isLoading}
                disabled={!divisionId}
                disabledHint="Select division first"
                icon="city-variant-outline"
              />

              <SearchableSelect
                testID="address.thanaSelect"
                label="Thana / Upazila"
                placeholder="Select thana or upazila"
                searchPlaceholder="Search thana or upazila..."
                value={thanaId}
                displayValue={thanaName}
                options={thanaOptions}
                onSelect={handleSelectThana}
                loading={Boolean(districtId) && thanasQuery.isLoading}
                disabled={!districtId}
                disabledHint="Select district first"
                icon="map-marker-radius-outline"
              />

              {thanaId && (postOffices.length > 0 || postOfficesQuery.isLoading) ? (
                <SearchableSelect
                  testID="address.postOfficeSelect"
                  label="Post Office (Optional)"
                  placeholder="Auto-fill postal code"
                  searchPlaceholder="Search post office or postal code..."
                  value={postOfficeId}
                  options={postOfficeOptions}
                  onSelect={handleSelectPostOffice}
                  loading={postOfficesQuery.isLoading}
                  icon="mailbox-outline"
                />
              ) : null}
            </View>

            {/* Manual City fallback only if locations API is unavailable */}
            {locationsUnavailable ? (
              <TextInput
                testID="address.cityInput"
                mode="outlined"
                label="City / District"
                value={districtName}
                onChangeText={setDistrictName}
                outlineColor={azColors.border}
                activeOutlineColor={azColors.primary}
                outlineStyle={styles.inputOutline}
                style={styles.input}
              />
            ) : null}

            <TextInput
              testID="address.streetInput"
              mode="outlined"
              label="House, Road, Block & Area"
              value={streetAddress}
              onChangeText={setStreetAddress}
              onFocus={scrollToBottomField}
              multiline
              outlineColor={azColors.border}
              activeOutlineColor={azColors.primary}
              outlineStyle={styles.inputOutline}
              style={styles.input}
            />
            <TextInput
              testID="address.postalCodeInput"
              mode="outlined"
              label="Postal Code"
              keyboardType="number-pad"
              value={postalCode}
              onChangeText={setPostalCode}
              onFocus={scrollToBottomField}
              outlineColor={azColors.border}
              activeOutlineColor={azColors.primary}
              outlineStyle={styles.inputOutline}
              style={styles.input}
            />

            <View style={styles.switchRow}>
              <Text variant="bodyMedium" style={styles.switchLabel}>
                Set as default shipping address
              </Text>
              <Switch
                value={isDefaultShipping}
                onValueChange={setIsDefaultShipping}
                color={azColors.primary}
              />
            </View>

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={16}
                  color={azColors.danger}
                />
                <Text style={styles.errorBannerText}>{errorMsg}</Text>
              </View>
            ) : null}

            <Button
              testID="address.saveButton"
              mode="contained"
              buttonColor={azColors.primary}
              textColor="#FFFFFF"
              loading={saving}
              disabled={saving}
              onPress={() => void handleSave()}
              contentStyle={styles.saveContent}
              labelStyle={styles.saveLabel}
              style={styles.saveBtn}
            >
              {t('app.save')}
            </Button>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  fullScreenContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: azColors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm + 2,
    backgroundColor: azColors.surface,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: azColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: azColors.navy,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: azColors.muted,
    marginTop: 1,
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
  body: {
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  presetPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: azColors.border,
  },
  presetPillActive: {
    backgroundColor: azColors.primarySoft,
    borderColor: azColors.primary,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
    color: azColors.muted,
  },
  presetTextActive: {
    color: azColors.primary,
    fontWeight: '700',
  },
  input: {
    backgroundColor: azColors.surface,
  },
  inputOutline: {
    borderRadius: 14,
  },
  locationCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: azColors.border,
    padding: spacing.sm + 2,
    gap: spacing.sm + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: azColors.muted,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    paddingHorizontal: 2,
  },
  switchLabel: {
    color: azColors.navy,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: azColors.dangerSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: azColors.danger,
    fontWeight: '500',
  },
  saveBtn: {
    borderRadius: 14,
    marginTop: spacing.xxs,
  },
  saveContent: {
    minHeight: 50,
  },
  saveLabel: {
    fontWeight: '700',
    fontSize: 15,
  },
});
