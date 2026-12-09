import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Appbar,
  Button,
  Dialog,
  Portal,
  SegmentedButtons,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  accountControllerDeleteAccount,
  ApiError,
  useNotificationsUserControllerGetUnreadCount,
} from '@repo/api-client';
import { usePreferencesStore } from '@/shared/stores/preferences-store';
import { azColors, radius, spacing } from '@/shared/theme';
import { useAuthStore } from '@/features/auth/auth-store';
import { clearLocalAuthState, logoutCurrentDevice } from '@/features/auth/auth-service';
import { requestAndRegisterPushToken } from '@/features/notifications/push-service';
import { useWishlistedIds } from '@/features/wishlist/wishlist-store';
import { AccountHeroBanner } from '../components/account-hero-banner';
import {
  AccountGridSection,
  type AccountGridItemData,
} from '../components/account-grid-section';

export function AccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const locale = usePreferencesStore((s) => s.locale);
  const setLocale = usePreferencesStore((s) => s.setLocale);
  const wishlistedIds = useWishlistedIds();

  const unreadQuery = useNotificationsUserControllerGetUnreadCount({
    query: { enabled: isAuthenticated },
  });
  const unreadCount = unreadQuery.data?.data?.unreadCount ?? 0;

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const navigateToLogin = useCallback(() => {
    router.push('/(auth)/login' as never);
  }, [router]);

  const runProtectedAction = useCallback(
    (action: () => void) => {
      if (!isAuthenticated) {
        navigateToLogin();
        return;
      }
      action();
    },
    [isAuthenticated, navigateToLogin],
  );

  const handleLogout = useCallback(async () => {
    setBusy(true);
    try {
      await logoutCurrentDevice();
      setSnackMsg('Signed out from this device.');
    } finally {
      setBusy(false);
    }
  }, []);

  const handleDeleteAccount = useCallback(async () => {
    if (!deletePassword.trim()) {
      setSnackMsg('Please enter your password to confirm account deletion.');
      return;
    }
    setBusy(true);
    try {
      const res = await accountControllerDeleteAccount({ password: deletePassword });
      if (res.status === 200) {
        await clearLocalAuthState();
        setDeleteVisible(false);
        setDeletePassword('');
        setSnackMsg('Your account has been permanently deactivated.');
      }
    } catch (err) {
      setSnackMsg(err instanceof ApiError ? err.message : t('app.errorSubtitle'));
    } finally {
      setBusy(false);
    }
  }, [deletePassword, t]);

  const orderItems = useMemo<AccountGridItemData[]>(
    () => [
      {
        id: 'orders-all',
        testID: 'account.ordersItem',
        label: t('account.allOrders'),
        icon: 'cube-outline',
        onPress: () => runProtectedAction(() => router.push('/orders' as never)),
      },
      {
        id: 'orders-processing',
        testID: 'account.ordersProcessing',
        label: t('account.processing'),
        icon: 'autorenew',
        onPress: () =>
          runProtectedAction(() => router.push('/orders?status=PROCESSING' as never)),
      },
      {
        id: 'orders-shipped',
        testID: 'account.ordersShipped',
        label: t('account.shipped'),
        icon: 'truck-delivery-outline',
        onPress: () =>
          runProtectedAction(() => router.push('/orders?status=SHIPPED' as never)),
      },
      {
        id: 'orders-delivered',
        testID: 'account.ordersDelivered',
        label: t('account.delivered'),
        icon: 'check-circle-outline',
        onPress: () =>
          runProtectedAction(() => router.push('/orders?status=DELIVERED' as never)),
      },
    ],
    [router, runProtectedAction, t],
  );

  const serviceItems = useMemo<AccountGridItemData[]>(
    () => [
      {
        id: 'addresses',
        testID: 'account.addressesItem',
        label: t('account.addresses'),
        icon: 'map-marker-outline',
        onPress: () => runProtectedAction(() => router.push('/addresses' as never)),
      },
      {
        id: 'notifications',
        testID: 'account.notificationsItem',
        label: t('account.notifications'),
        icon: 'bell-outline',
        badgeCount: isAuthenticated ? unreadCount : 0,
        onPress: () => runProtectedAction(() => router.push('/notifications' as never)),
      },
      {
        id: 'wishlist',
        testID: 'account.wishlistItem',
        label: t('account.wishlist'),
        icon: 'heart-outline',
        badgeCount: wishlistedIds.size,
        onPress: () => router.push('/wishlist' as never),
      },
      {
        id: 'cart',
        testID: 'account.cartItem',
        label: t('account.cart'),
        icon: 'cart-outline',
        onPress: () => runProtectedAction(() => router.push('/(tabs)/cart' as never)),
      },
      {
        id: 'track',
        testID: 'account.trackItem',
        label: t('account.trackOrder'),
        icon: 'truck-fast-outline',
        onPress: () => runProtectedAction(() => router.push('/track/lookup' as never)),
      },
      {
        id: 'push-alerts',
        testID: 'account.pushAlertsItem',
        label: t('account.pushAlerts'),
        icon: 'bell-ring-outline',
        onPress: () =>
          runProtectedAction(() => {
            void requestAndRegisterPushToken(true).then((tok) =>
              setSnackMsg(
                tok ? 'Push alerts enabled!' : 'Permission denied or unavailable on simulator.',
              ),
            );
          }),
      },
      {
        id: 'categories',
        testID: 'account.categoriesItem',
        label: t('account.categories'),
        icon: 'view-grid-outline',
        onPress: () =>
          runProtectedAction(() => router.push('/(tabs)/categories' as never)),
      },
      {
        id: 'search',
        testID: 'account.searchItem',
        label: t('account.search'),
        icon: 'magnify',
        onPress: () => runProtectedAction(() => router.push('/search' as never)),
      },
    ],
    [isAuthenticated, router, runProtectedAction, t, unreadCount, wishlistedIds.size],
  );

  const infoItems = useMemo<AccountGridItemData[]>(
    () => [
      {
        id: 'help-faq',
        testID: 'account.helpFaqItem',
        label: t('info.helpFaqShort'),
        icon: 'help-circle-outline',
        onPress: () => router.push('/info/help-faq' as never),
      },
      {
        id: 'about-us',
        testID: 'account.aboutUsItem',
        label: t('info.aboutUs'),
        icon: 'information-outline',
        onPress: () => router.push('/info/about' as never),
      },
      {
        id: 'terms-privacy',
        testID: 'account.termsPrivacyItem',
        label: t('info.termsPrivacyShort'),
        icon: 'file-document-outline',
        onPress: () => router.push('/info/terms-privacy' as never),
      },
      {
        id: 'rate-us',
        testID: 'account.rateUsItem',
        label: t('info.rateUs'),
        icon: 'star-outline',
        onPress: () => router.push('/info/rate-us' as never),
      },
    ],
    [router, t],
  );

  const userContact =
    typeof user?.phone === 'string' && user.phone
      ? user.phone
      : typeof user?.email === 'string' && user.email
        ? user.email
        : null;

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={styles.screen} testID="account.screen">
      <Appbar.Header style={styles.header} mode="center-aligned">
        <Appbar.Content title={t('account.title')} titleStyle={styles.headerTitle} />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <AccountHeroBanner
          isAuthenticated={isAuthenticated}
          userName={user?.name}
          userContact={userContact}
          onPressLogin={navigateToLogin}
        />

        {/* Section 1: My Orders */}
        <AccountGridSection title={t('account.myOrders')} items={orderItems} />

        {/* Section 2: Account & Services */}
        <AccountGridSection title={t('account.services')} items={serviceItems} />

        {/* Section 3: Support & Info */}
        <AccountGridSection title={t('account.supportAndInfo')} items={infoItems} />

        {/* Section 4: Language Preference */}
        <View style={styles.langCard}>
          <Text style={styles.sectionTitle}>{t('account.language')}</Text>
          <SegmentedButtons
            value={locale}
            onValueChange={(val) => setLocale(val === 'bn' ? 'bn' : 'en')}
            buttons={[
              { value: 'en', label: 'English' },
              { value: 'bn', label: 'বাংলা' },
            ]}
          />
        </View>

        {/* Auth Danger & Logout */}
        {isAuthenticated ? (
          <View style={styles.footerActions}>
            <Button
              testID="account.logoutButton"
              mode="outlined"
              icon="logout"
              loading={busy}
              disabled={busy}
              onPress={() => void handleLogout()}
              contentStyle={styles.ctaContent}
              style={styles.ctaBtn}
            >
              {t('account.logout')}
            </Button>
            <Button
              testID="account.deleteButton"
              mode="text"
              textColor={azColors.danger}
              disabled={busy}
              onPress={() => setDeleteVisible(true)}
            >
              {t('account.deleteAccount')}
            </Button>
          </View>
        ) : null}

        <Text style={styles.versionText}>{`Version - ${appVersion}`}</Text>
      </ScrollView>

      {/* Delete Account Dialog */}
      <Portal>
        <Dialog visible={deleteVisible} onDismiss={() => setDeleteVisible(false)}>
          <Dialog.Title>{t('account.deleteConfirmTitle')}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text variant="bodySmall" style={styles.muted}>
              {t('account.deleteConfirmBody')}
            </Text>
            <TextInput
              testID="account.deletePasswordInput"
              mode="outlined"
              label={t('auth.passwordLabel')}
              secureTextEntry
              value={deletePassword}
              onChangeText={setDeletePassword}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteVisible(false)}>{t('app.cancel')}</Button>
            <Button
              testID="account.confirmDeleteButton"
              textColor={azColors.danger}
              loading={busy}
              onPress={() => void handleDeleteAccount()}
            >
              {t('account.deleteAccount')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(snackMsg)} onDismiss={() => setSnackMsg(null)} duration={2600}>
        {snackMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F6FA',
  },
  header: {
    backgroundColor: azColors.surface,
    elevation: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EEF5',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: azColors.navy,
  },
  scroll: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  langCard: {
    marginHorizontal: spacing.md,
    backgroundColor: azColors.surface,
    borderRadius: radius.md + 2,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: azColors.navy,
  },
  footerActions: {
    marginHorizontal: spacing.md,
    gap: spacing.xs,
  },
  ctaBtn: {
    borderRadius: radius.md,
    backgroundColor: azColors.surface,
  },
  ctaContent: {
    minHeight: 48,
  },
  dialogContent: {
    gap: spacing.sm,
  },
  muted: {
    color: azColors.muted,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12.5,
    color: azColors.muted,
    marginTop: spacing.xs,
  },
});
