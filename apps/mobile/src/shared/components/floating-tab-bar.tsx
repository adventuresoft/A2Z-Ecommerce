import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import type { Tabs } from 'expo-router';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabBarRenderer = NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>;
export type FloatingTabBarProps = Parameters<TabBarRenderer>[0];
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { azColors, radius, spacing } from '@/shared/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TabSlotProps {
  label: string;
  isFocused: boolean;
  badge?: string | number;
  testID?: string;
  accessibilityLabel?: string;
  renderIcon: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  onPress: () => void;
  onLongPress: () => void;
}

const TabSlot = React.memo(function TabSlot({
  label,
  isFocused,
  badge,
  testID,
  accessibilityLabel,
  renderIcon,
  onPress,
  onLongPress,
}: TabSlotProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const iconColor = isFocused ? '#FFFFFF' : 'rgba(255, 255, 255, 0.78)';

  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        scale.value = withSpring(0.94, { damping: 16, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
      }}
      style={[
        styles.tabItem,
        isFocused && styles.tabItemActive,
        animatedStyle,
      ]}
    >
      {isFocused ? <View style={styles.activeIndicator} /> : null}

      <View style={styles.iconWrap}>
        {renderIcon({ focused: isFocused, color: iconColor, size: 22 })}
        {badge !== undefined ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{String(badge)}</Text>
          </View>
        ) : null}
      </View>

      <Text
        numberOfLines={1}
        style={[
          styles.label,
          isFocused ? styles.labelActive : styles.labelInactive,
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
});

export const FloatingTabBar = React.memo(function FloatingTabBar({
  state,
  descriptors,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const bottomOffset = Math.max(insets.bottom, spacing.sm);

  return (
    <View
      style={[styles.outerWrap, { paddingBottom: bottomOffset }]}
      pointerEvents="box-none"
    >
      <View style={styles.pillBar}>
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;
          const { options } = descriptor;

          const isFocused = state.index === index;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : typeof options.title === 'string'
                ? options.title
                : route.name;

          const onPress = () => {
            if (!isFocused) {
              const target =
                route.name === 'index' ? '/(tabs)' : `/(tabs)/${route.name}`;
              router.navigate(target as never);
            }
          };

          const onLongPress = () => {};

          const badge = options.tabBarBadge;
          const testID = options.tabBarButtonTestID;

          return (
            <TabSlot
              key={route.key}
              label={label}
              isFocused={isFocused}
              badge={badge}
              testID={testID}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              renderIcon={({ focused, color, size }) =>
                options.tabBarIcon
                  ? options.tabBarIcon({ focused, color, size })
                  : null
              }
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  outerWrap: {
    backgroundColor: azColors.page,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: azColors.primary,
    borderRadius: 15,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: azColors.primaryHover,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: radius.md,
    gap: 3,
    position: 'relative',
  },
  tabItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  activeIndicator: {
    position: 'absolute',
    top: 3,
    width: 20,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: azColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: azColors.primary,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    lineHeight: 11,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  labelInactive: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontWeight: '600',
  },
});
