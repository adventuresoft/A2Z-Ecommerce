import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { azColors, radius, spacing } from '@/shared/theme';

interface AccountHeroBannerProps {
  isAuthenticated: boolean;
  userName?: string | null;
  userContact?: string | null;
  onPressLogin: () => void;
}

export const AccountHeroBanner = React.memo(function AccountHeroBanner({
  isAuthenticated,
  userName,
  userContact,
  onPressLogin,
}: AccountHeroBannerProps) {
  const { t } = useTranslation();

  const initials = (userName ?? 'AZ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.wrapper}>
      <Pressable
        testID={isAuthenticated ? 'account.profileBanner' : 'account.loginBanner'}
        disabled={isAuthenticated}
        onPress={isAuthenticated ? undefined : onPressLogin}
        style={({ pressed }) => [
          styles.heroCard,
          !isAuthenticated && pressed && styles.pressed,
        ]}
        accessibilityRole={isAuthenticated ? 'summary' : 'button'}
        accessibilityLabel={
          isAuthenticated
            ? `${userName ?? 'Customer'}, ${userContact ?? ''}`
            : `${t('account.login')}. ${t('account.loginPrompt')}`
        }
      >
        {/* Subtle decorative background circle matching reference */}
        <View style={styles.decorCircleLarge} pointerEvents="none" />
        <View style={styles.decorCircleSmall} pointerEvents="none" />

        <View style={styles.avatarRing}>
          <View style={styles.avatarInner}>
            {isAuthenticated ? (
              <Text style={styles.initialsText}>{initials}</Text>
            ) : (
              <MaterialCommunityIcons
                name="account-outline"
                size={38}
                color="#94A3B8"
              />
            )}
          </View>
        </View>

        <View style={styles.infoWrap}>
          {isAuthenticated ? (
            <>
              <Text style={styles.heroTitle} numberOfLines={1}>
                {userName || 'Customer'}
              </Text>
              {userContact ? (
                <Text style={styles.heroSubtitle} numberOfLines={1}>
                  {userContact}
                </Text>
              ) : null}
            </>
          ) : (
            <>
              <Text style={styles.heroTitle}>{t('account.login')}</Text>
              <Text style={styles.heroSubtitle} numberOfLines={2}>
                {t('account.loginPrompt')}
              </Text>
            </>
          )}
        </View>

        {!isAuthenticated ? (
          <MaterialCommunityIcons
            name="chevron-right"
            size={24}
            color="rgba(255, 255, 255, 0.9)"
          />
        ) : null}
      </Pressable>

      {!isAuthenticated ? (
        <Pressable
          testID="account.signInButton"
          onPress={onPressLogin}
          style={({ pressed }) => [styles.promoBanner, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('account.guestBanner')}
        >
          <View style={styles.promoIconWrap}>
            <MaterialCommunityIcons name="star" size={22} color="#FACC15" />
          </View>
          <Text style={styles.promoText} numberOfLines={2}>
            {t('account.guestBanner')}
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  heroCard: {
    backgroundColor: azColors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  pressed: {
    opacity: 0.92,
  },
  decorCircleLarge: {
    position: 'absolute',
    right: -30,
    top: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  decorCircleSmall: {
    position: 'absolute',
    right: 60,
    bottom: -45,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatarRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 22,
    fontWeight: '800',
    color: azColors.primary,
  },
  infoWrap: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  promoBanner: {
    marginHorizontal: spacing.md,
    backgroundColor: '#1D4ED8',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    elevation: 2,
    shadowColor: azColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  promoIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});

