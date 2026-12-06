import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  ApiError,
  authControllerCheckPhone,
  authControllerLogin,
  authControllerPhoneLogin,
  authControllerSendOtp,
} from '@repo/api-client';
import { azColors, radius, spacing } from '@/shared/theme';
import { normalizeBdPhone } from '@/shared/utils/bd-phone';
import { getOrCreateDeviceId } from '@/shared/storage/secure-store';
import { completeAuthSession } from '../auth-service';
import { emailLoginSchema, phoneStepSchema } from '../schemas';

const LOGO_SOURCE = require('../../../../assets/logo.png');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function extractRetryAfter(err: unknown): number | null {
  if (err instanceof ApiError && err.status === 429 && err.data && typeof err.data === 'object') {
    const retry = (err.data as Record<string, unknown>).retryAfterSeconds;
    if (typeof retry === 'number' && retry > 0) return retry;
  }
  return null;
}

export function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();

  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [phoneStep, setPhoneStep] = useState<'check' | 'password'>('check');
  const [checkedPhone, setCheckedPhone] = useState('');
  const [matchedName, setMatchedName] = useState<string | undefined>();
  const [phonePassword, setPhonePassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const backScale = useSharedValue(1);
  const backAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: backScale.value }],
  }));

  const phoneForm = useForm({
    resolver: zodResolver(phoneStepSchema),
    defaultValues: { phone: '' },
  });

  const emailForm = useForm({
    resolver: zodResolver(emailLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const finishNavigation = useCallback(() => {
    if (redirect && redirect.startsWith('/')) {
      router.replace(redirect as never);
    } else {
      router.replace('/(tabs)' as never);
    }
  }, [redirect, router]);

  const navigateToOtp = useCallback(
    (
      phone: string,
      purpose: 'SIGNUP' | 'RESET_PASSWORD',
      resendInSeconds = 60,
      devOtp?: string,
    ) => {
      router.push({
        pathname: '/(auth)/otp' as never,
        params: {
          phone,
          purpose,
          redirect: redirect ?? '',
          resendInSeconds: String(resendInSeconds),
          ...(devOtp ? { devOtp } : {}),
        },
      } as never);
    },
    [redirect, router],
  );

  const handleCheckPhone = phoneForm.handleSubmit(async ({ phone }) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const normalized = normalizeBdPhone(phone);
      const checkRes = await authControllerCheckPhone({ phone: normalized });
      setCheckedPhone(normalized);
      if (checkRes.data.exists) {
        setMatchedName(checkRes.data.name);
        setPhoneStep('password');
      } else {
        try {
          const otpRes = await authControllerSendOtp({ phone: normalized, purpose: 'SIGNUP' });
          const otpData = otpRes.status === 200 ? otpRes.data : undefined;
          navigateToOtp(
            normalized,
            'SIGNUP',
            otpData?.resendInSeconds ?? 60,
            otpData?.devOtp,
          );
        } catch (otpErr) {
          const retryAfter = extractRetryAfter(otpErr);
          if (retryAfter) {
            navigateToOtp(normalized, 'SIGNUP', retryAfter);
          } else {
            throw otpErr;
          }
        }
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('app.errorSubtitle'));
    } finally {
      setSubmitting(false);
    }
  });

  const handlePhonePasswordLogin = useCallback(async () => {
    if (phonePassword.length < 6) {
      setServerError('Password must be at least 6 characters');
      return;
    }
    setServerError(null);
    setSubmitting(true);
    try {
      const deviceId = await getOrCreateDeviceId();
      const res = await authControllerPhoneLogin({
        phone: checkedPhone,
        password: phonePassword,
        deviceId,
      });
      if (res.status === 200) {
        await completeAuthSession({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        });
        finishNavigation();
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('app.errorSubtitle'));
    } finally {
      setSubmitting(false);
    }
  }, [checkedPhone, finishNavigation, phonePassword, t]);

  const handleEmailLogin = emailForm.handleSubmit(async ({ email, password }) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const deviceId = await getOrCreateDeviceId();
      const res = await authControllerLogin({ email, password, deviceId });
      if (res.status === 200) {
        await completeAuthSession({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        });
        finishNavigation();
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('app.errorSubtitle'));
    } finally {
      setSubmitting(false);
    }
  });

  const handleForgotPassword = useCallback(async () => {
    if (!checkedPhone) return;
    setServerError(null);
    setSubmitting(true);
    try {
      try {
        const otpRes = await authControllerSendOtp({
          phone: checkedPhone,
          purpose: 'RESET_PASSWORD',
        });
        const otpData = otpRes.status === 200 ? otpRes.data : undefined;
        navigateToOtp(
          checkedPhone,
          'RESET_PASSWORD',
          otpData?.resendInSeconds ?? 60,
          otpData?.devOtp,
        );
      } catch (otpErr) {
        const retryAfter = extractRetryAfter(otpErr);
        if (retryAfter) {
          navigateToOtp(checkedPhone, 'RESET_PASSWORD', retryAfter);
        } else {
          throw otpErr;
        }
      }
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t('app.errorSubtitle'));
    } finally {
      setSubmitting(false);
    }
  }, [checkedPhone, navigateToOtp, t]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as never);
    }
  }, [router]);

  const handleSwitchMode = useCallback((nextMode: 'phone' | 'email') => {
    setMode(nextMode);
    setPhoneStep('check');
    setServerError(null);
  }, []);

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const headingTitle =
    mode === 'phone'
      ? phoneStep === 'check'
        ? t('auth.signUpOrLogin')
        : matchedName
          ? `Welcome back, ${matchedName}`
          : t('auth.login')
      : t('auth.login');

  const headingSubtitle =
    mode === 'phone'
      ? phoneStep === 'check'
        ? t('auth.subtitle')
        : `Enter password for +88 ${checkedPhone}`
      : 'Sign in with your registered email and password';

  const phoneFieldError = phoneForm.formState.errors.phone?.message;
  const emailFieldError = emailForm.formState.errors.email?.message;
  const passwordFieldError = emailForm.formState.errors.password?.message;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Minimal floating top bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, spacing.sm) + spacing.xs }]}>
        <AnimatedPressable
          onPress={handleBack}
          onPressIn={() => {
            backScale.value = withSpring(0.92, { damping: 15, stiffness: 280 });
          }}
          onPressOut={() => {
            backScale.value = withSpring(1, { damping: 15, stiffness: 280 });
          }}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={[styles.backButton, backAnimatedStyle]}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={azColors.navy} />
        </AnimatedPressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(350).springify()} style={styles.card}>
          {/* Brand Logo directly above the Sign Up / Login title */}
          <View style={styles.logoWrapper}>
            <View style={styles.logoContainer}>
              <Image
                source={LOGO_SOURCE}
                contentFit="contain"
                cachePolicy="memory-disk"
                style={styles.logoImage}
                accessibilityLabel={t('app.name')}
              />
            </View>
          </View>

          <Text variant="headlineSmall" style={styles.title}>
            {headingTitle}
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            {headingSubtitle}
          </Text>

          {/* Segmented Mode Switcher */}
          <View style={styles.segmentedTrack}>
            <Pressable
              testID={mode === 'email' ? 'auth.modePhone' : 'auth.modePhoneActive'}
              onPress={() => handleSwitchMode('phone')}
              style={[styles.segmentTab, mode === 'phone' ? styles.segmentTabActive : null]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'phone' }}
            >
              <MaterialCommunityIcons
                name="cellphone"
                size={16}
                color={mode === 'phone' ? azColors.primary : azColors.muted}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  mode === 'phone' ? styles.segmentLabelActive : null,
                ]}
              >
                {t('auth.phoneLabel')}
              </Text>
            </Pressable>

            <Pressable
              testID={mode === 'phone' ? 'auth.modeEmail' : 'auth.modeEmailActive'}
              onPress={() => handleSwitchMode('email')}
              style={[styles.segmentTab, mode === 'email' ? styles.segmentTabActive : null]}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'email' }}
            >
              <MaterialCommunityIcons
                name="email-outline"
                size={16}
                color={mode === 'email' ? azColors.primary : azColors.muted}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  mode === 'email' ? styles.segmentLabelActive : null,
                ]}
              >
                Email
              </Text>
            </Pressable>
          </View>

          {mode === 'phone' ? (
            phoneStep === 'check' ? (
              <View style={styles.form}>
                <Controller
                  control={phoneForm.control}
                  name="phone"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      testID="auth.phoneInput"
                      mode="outlined"
                      label={t('auth.phoneLabel')}
                      placeholder={t('auth.phonePlaceholder')}
                      keyboardType="phone-pad"
                      autoComplete="tel"
                      maxLength={13}
                      value={value}
                      onBlur={onBlur}
                      onChangeText={(text) => {
                        onChange(text.replace(/[^\d]/g, ''));
                        if (serverError) setServerError(null);
                      }}
                      left={<TextInput.Affix text="+88 " textStyle={styles.phoneAffix} />}
                      outlineColor={azColors.border}
                      activeOutlineColor={azColors.primary}
                      outlineStyle={styles.inputOutline}
                      style={styles.input}
                      error={Boolean(phoneFieldError)}
                    />
                  )}
                />
                {phoneFieldError ? (
                  <HelperText type="error" visible style={styles.helperText}>
                    {phoneFieldError}
                  </HelperText>
                ) : null}

                {serverError ? (
                  <View style={styles.errorBanner}>
                    <MaterialCommunityIcons
                      name="alert-circle-outline"
                      size={16}
                      color={azColors.danger}
                    />
                    <Text style={styles.errorBannerText}>{serverError}</Text>
                  </View>
                ) : null}

                <Button
                  testID="auth.phoneContinueButton"
                  mode="contained"
                  buttonColor={azColors.accent}
                  textColor="#FFFFFF"
                  loading={submitting}
                  disabled={submitting}
                  onPress={() => void handleCheckPhone()}
                  style={styles.cta}
                  contentStyle={styles.ctaContent}
                  labelStyle={styles.ctaLabel}
                >
                  {t('auth.signUpOrLogin')}
                </Button>
              </View>
            ) : (
              <View style={styles.form}>
                <TextInput
                  testID="auth.phonePasswordInput"
                  mode="outlined"
                  label={t('auth.passwordLabel')}
                  secureTextEntry={!showPassword}
                  value={phonePassword}
                  onChangeText={(text) => {
                    setPhonePassword(text);
                    if (serverError) setServerError(null);
                  }}
                  outlineColor={azColors.border}
                  activeOutlineColor={azColors.primary}
                  outlineStyle={styles.inputOutline}
                  style={styles.input}
                  left={<TextInput.Icon icon="lock-outline" color={azColors.muted} />}
                  right={
                    <TextInput.Icon
                      icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      onPress={togglePasswordVisibility}
                    />
                  }
                />

                {serverError ? (
                  <View style={styles.errorBanner}>
                    <MaterialCommunityIcons
                      name="alert-circle-outline"
                      size={16}
                      color={azColors.danger}
                    />
                    <Text style={styles.errorBannerText}>{serverError}</Text>
                  </View>
                ) : null}

                <Button
                  testID="auth.phoneLoginButton"
                  mode="contained"
                  buttonColor={azColors.accent}
                  textColor="#FFFFFF"
                  loading={submitting}
                  disabled={submitting}
                  onPress={() => void handlePhonePasswordLogin()}
                  style={styles.cta}
                  contentStyle={styles.ctaContent}
                  labelStyle={styles.ctaLabel}
                >
                  {t('auth.login')}
                </Button>

                <View style={styles.rowActions}>
                  <Button
                    mode="text"
                    compact
                    textColor={azColors.muted}
                    onPress={() => {
                      setPhoneStep('check');
                      setPhonePassword('');
                      setServerError(null);
                    }}
                  >
                    {t('auth.changeNumber')}
                  </Button>
                  <Button
                    mode="text"
                    compact
                    textColor={azColors.primary}
                    onPress={() => void handleForgotPassword()}
                  >
                    {t('auth.forgotPassword')}
                  </Button>
                </View>
              </View>
            )
          ) : (
            <View style={styles.form}>
              <Controller
                control={emailForm.control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    testID="auth.emailInput"
                    mode="outlined"
                    label={t('auth.emailLabel')}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={(text) => {
                      onChange(text);
                      if (serverError) setServerError(null);
                    }}
                    outlineColor={azColors.border}
                    activeOutlineColor={azColors.primary}
                    outlineStyle={styles.inputOutline}
                    style={styles.input}
                    left={<TextInput.Icon icon="email-outline" color={azColors.muted} />}
                    error={Boolean(emailFieldError)}
                  />
                )}
              />
              {emailFieldError ? (
                <HelperText type="error" visible style={styles.helperText}>
                  {emailFieldError}
                </HelperText>
              ) : null}

              <Controller
                control={emailForm.control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    testID="auth.emailPasswordInput"
                    mode="outlined"
                    label={t('auth.passwordLabel')}
                    secureTextEntry={!showPassword}
                    value={value}
                    onBlur={onBlur}
                    onChangeText={(text) => {
                      onChange(text);
                      if (serverError) setServerError(null);
                    }}
                    outlineColor={azColors.border}
                    activeOutlineColor={azColors.primary}
                    outlineStyle={styles.inputOutline}
                    style={styles.input}
                    left={<TextInput.Icon icon="lock-outline" color={azColors.muted} />}
                    right={
                      <TextInput.Icon
                        icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        onPress={togglePasswordVisibility}
                      />
                    }
                    error={Boolean(passwordFieldError)}
                  />
                )}
              />
              {passwordFieldError ? (
                <HelperText type="error" visible style={styles.helperText}>
                  {passwordFieldError}
                </HelperText>
              ) : null}

              {serverError ? (
                <View style={styles.errorBanner}>
                  <MaterialCommunityIcons
                    name="alert-circle-outline"
                    size={16}
                    color={azColors.danger}
                  />
                  <Text style={styles.errorBannerText}>{serverError}</Text>
                </View>
              ) : null}

              <Button
                testID="auth.emailLoginButton"
                mode="contained"
                buttonColor={azColors.accent}
                textColor="#FFFFFF"
                loading={submitting}
                disabled={submitting}
                onPress={() => void handleEmailLogin()}
                style={styles.cta}
                contentStyle={styles.ctaContent}
                labelStyle={styles.ctaLabel}
              >
                {t('auth.login')}
              </Button>
            </View>
          )}
        </Animated.View>

        <View style={styles.trustFooter}>
          <MaterialCommunityIcons name="shield-check-outline" size={15} color={azColors.muted} />
          <Text style={styles.trustText}>Secured with encrypted OTP & password verification</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBar: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: azColors.surface,
    borderWidth: 1,
    borderColor: azColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  card: {
    backgroundColor: azColors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: azColors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 4,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logoContainer: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: azColors.surface,
    borderWidth: 1,
    borderColor: azColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  logoImage: {
    width: 56,
    height: 56,
  },
  title: {
    color: azColors.navy,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitle: {
    color: azColors.muted,
    textAlign: 'center',
    marginTop: spacing.xxs,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  segmentedTrack: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.lg,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.sm + 2,
  },
  segmentTabActive: {
    backgroundColor: azColors.surface,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: azColors.muted,
  },
  segmentLabelActive: {
    color: azColors.navy,
    fontWeight: '700',
  },
  form: {
    gap: spacing.sm,
  },
  input: {
    backgroundColor: azColors.surface,
  },
  inputOutline: {
    borderRadius: 14,
  },
  phoneAffix: {
    color: azColors.navy,
    fontWeight: '700',
  },
  helperText: {
    marginTop: -spacing.xs,
    paddingHorizontal: spacing.xxs,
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
  cta: {
    marginTop: spacing.xs,
    borderRadius: 14,
    shadowColor: azColors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 3,
  },
  ctaContent: {
    minHeight: 50,
  },
  ctaLabel: {
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.2,
  },
  rowActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xxs,
  },
  trustFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  trustText: {
    fontSize: 12,
    color: azColors.muted,
    fontWeight: '500',
  },
});
