import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { azColors, radius, spacing } from '@/shared/theme';

const LOGO_SOURCE = require('../../../../assets/logo.png');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface HomeHeaderProps {
  isAuthenticated: boolean;
  userName?: string | null;
  wishlistCount: number;
  unreadCount: number;
  onPressProfile: () => void;
  onPressSignIn: () => void;
  onPressWishlist: () => void;
  onPressNotifications: () => void;
  onPressSearch: () => void;
}

interface CircleIconButtonProps {
  testID: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  badgeCount: number;
  accessibilityLabel: string;
  onPress: () => void;
}

function CircleIconButton({
  testID,
  icon,
  badgeCount,
  accessibilityLabel,
  onPress,
}: CircleIconButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.92, { damping: 15, stiffness: 280 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15, stiffness: 280 });
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.iconCircle, animatedStyle]}
      hitSlop={4}
    >
      <MaterialCommunityIcons name={icon} size={22} color={azColors.navy} />
      {badgeCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

export const HomeHeader = React.memo(function HomeHeader({
  isAuthenticated,
  userName,
  wishlistCount,
  unreadCount,
  onPressProfile,
  onPressSignIn,
  onPressWishlist,
  onPressNotifications,
  onPressSearch,
}: HomeHeaderProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const displayName = userName?.trim() || t('tabs.account');

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, spacing.sm) + spacing.xs },
      ]}
      testID="home.header"
    >
      {/* Row 1: Brand Logo + User Greeting / Sign In + Wishlist & Notifications */}
      <View style={styles.topRow}>
        <Pressable
          testID={isAuthenticated ? 'home.userGreeting' : 'home.signInButton'}
          style={({ pressed }) => [styles.brandGroup, pressed && styles.pressedOpacity]}
          onPress={isAuthenticated ? onPressProfile : onPressSignIn}
          accessibilityRole="button"
          accessibilityLabel={
            isAuthenticated ? `${t('home.hello')} ${displayName}` : t('home.signIn')
          }
        >
          <View style={styles.logoCircle}>
            <Image
              source={LOGO_SOURCE}
              contentFit="contain"
              cachePolicy="memory-disk"
              style={styles.logoImage}
            />
          </View>

          {isAuthenticated ? (
            <View style={styles.greetingWrap}>
              <Text style={styles.helloText} numberOfLines={1}>
                {t('home.hello')}
              </Text>
              <Text style={styles.userNameText} numberOfLines={1}>
                {displayName}
              </Text>
            </View>
          ) : (
            <View style={styles.signInWrap}>
              <Text style={styles.signInText}>{t('home.signIn')}</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={azColors.navy}
              />
            </View>
          )}
        </Pressable>

        <View style={styles.actionsRow}>
          <CircleIconButton
            testID="home.wishlistButton"
            icon="heart-outline"
            badgeCount={wishlistCount}
            accessibilityLabel={t('tabs.wishlist')}
            onPress={onPressWishlist}
          />
          <CircleIconButton
            testID="home.notificationsButton"
            icon="bell-outline"
            badgeCount={unreadCount}
            accessibilityLabel={t('account.notifications')}
            onPress={onPressNotifications}
          />
        </View>
      </View>

      {/* Row 2: Search Bar */}
      <Pressable
        testID="home.searchTrigger"
        style={({ pressed }) => [styles.searchBar, pressed && styles.searchPressed]}
        onPress={onPressSearch}
        accessibilityRole="search"
        accessibilityLabel={t('home.searchPlaceholder')}
      >
        <Text style={styles.searchPlaceholder} numberOfLines={1}>
          {t('home.searchPlaceholder')}
        </Text>
        <MaterialCommunityIcons
          name="magnify"
          size={23}
          color={azColors.navy}
        />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F3F7FC',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E5ECF6',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brandGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 0,
  },
  pressedOpacity: {
    opacity: 0.75,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: azColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  logoImage: {
    width: 32,
    height: 32,
  },
  greetingWrap: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  helloText: {
    fontSize: 12,
    lineHeight: 15,
    color: azColors.muted,
    fontWeight: '500',
  },
  userNameText: {
    fontSize: 16,
    lineHeight: 20,
    color: azColors.navy,
    fontWeight: '700',
  },
  signInWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  signInText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: azColors.navy,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: azColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: azColors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: azColors.surface,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  searchBar: {
    height: 46,
    borderRadius: radius.sm + 2,
    backgroundColor: azColors.surface,
    borderWidth: 1.4,
    borderColor: '#1E4E79',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.md,
    paddingRight: spacing.sm + 2,
    gap: spacing.sm,
  },
  searchPressed: {
    backgroundColor: '#F8FAFC',
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 13.5,
    color: azColors.muted,
  },
});

