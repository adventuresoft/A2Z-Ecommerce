import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { azColors, radius, spacing } from '@/shared/theme';

export interface DeleteAccountDialogProps {
  visible: boolean;
  password: string;
  busy: boolean;
  errorMessage: string | null;
  onChangePassword: (value: string) => void;
  onDismiss: () => void;
  onConfirm: () => void;
}

export function DeleteAccountDialog({
  visible,
  password,
  busy,
  errorMessage,
  onChangePassword,
  onDismiss,
  onConfirm,
}: DeleteAccountDialogProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShowPassword(false);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!busy) onDismiss();
      }}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={styles.backdropPress}
          onPress={() => {
            if (!busy) onDismiss();
          }}
        />

        <View style={styles.card} accessibilityViewIsModal>
          {/* Close icon button */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('app.cancel')}
            disabled={busy}
            onPress={onDismiss}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
          >
            <MaterialCommunityIcons name="close" size={18} color={azColors.muted} />
          </Pressable>

          {/* Top danger icon + pill */}
          <View style={styles.headerBlock}>
            <View style={styles.iconRing}>
              <View style={styles.iconBadge}>
                <MaterialCommunityIcons
                  name="shield-alert-outline"
                  size={28}
                  color={azColors.danger}
                />
              </View>
            </View>

            <View style={styles.warningPill}>
              <MaterialCommunityIcons name="alert-circle" size={12} color={azColors.danger} />
              <Text style={styles.warningPillText}>{t('account.deleteWarningBadge')}</Text>
            </View>

            <Text style={styles.title}>{t('account.deleteConfirmTitle')}</Text>
          </View>

          {/* Consequence callout box */}
          <View style={styles.impactBox}>
            <MaterialCommunityIcons
              name="information-outline"
              size={18}
              color={azColors.danger}
              style={styles.impactIcon}
            />
            <Text style={styles.impactText}>{t('account.deleteConfirmBody')}</Text>
          </View>

          {/* Password confirmation input */}
          <View style={styles.inputGroup}>
            <TextInput
              testID="account.deletePasswordInput"
              mode="outlined"
              label={t('auth.passwordLabel')}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={onChangePassword}
              disabled={busy}
              error={Boolean(errorMessage)}
              outlineColor={azColors.border}
              activeOutlineColor={azColors.danger}
              outlineStyle={styles.inputOutline}
              style={styles.input}
              left={<TextInput.Icon icon="lock-outline" color={azColors.muted} />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  color={azColors.muted}
                  onPress={() => setShowPassword((prev) => !prev)}
                />
              }
            />
            {errorMessage ? (
              <View style={styles.errorRow}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={14}
                  color={azColors.danger}
                />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}
          </View>

          {/* Action buttons */}
          <View style={styles.actionsRow}>
            <Button
              mode="outlined"
              disabled={busy}
              onPress={onDismiss}
              style={styles.cancelBtn}
              contentStyle={styles.btnContent}
              labelStyle={styles.cancelLabel}
            >
              {t('app.cancel')}
            </Button>
            <Button
              testID="account.confirmDeleteButton"
              mode="contained"
              loading={busy}
              disabled={busy}
              onPress={onConfirm}
              buttonColor={azColors.danger}
              textColor="#FFFFFF"
              style={styles.deleteBtn}
              contentStyle={styles.btnContent}
              labelStyle={styles.deleteLabel}
            >
              {t('account.deleteAccount')}
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  backdropPress: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: azColors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: azColors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: azColors.page,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  closeBtnPressed: {
    backgroundColor: azColors.border,
  },
  headerBlock: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.xxs,
  },
  iconRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxs,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: azColors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: azColors.dangerSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  warningPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: azColors.danger,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: azColors.navy,
    textAlign: 'center',
    lineHeight: 25,
    marginTop: 2,
  },
  impactBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs + 2,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  impactIcon: {
    marginTop: 1,
  },
  impactText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#7F1D1D',
    fontWeight: '500',
  },
  inputGroup: {
    gap: 6,
  },
  input: {
    backgroundColor: azColors.surface,
    fontSize: 14,
  },
  inputOutline: {
    borderRadius: radius.md,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 2,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: azColors.danger,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: radius.md,
    borderColor: azColors.border,
    backgroundColor: azColors.page,
  },
  deleteBtn: {
    flex: 1.25,
    borderRadius: radius.md,
    elevation: 0,
  },
  btnContent: {
    minHeight: 46,
  },
  cancelLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: azColors.navy,
  },
  deleteLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

