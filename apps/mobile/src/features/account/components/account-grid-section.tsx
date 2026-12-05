import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { azColors, radius, spacing } from '@/shared/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface AccountGridItemData {
  id: string;
  testID?: string;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  iconColor?: string;
  badgeCount?: number;
  onPress: () => void;
}

interface AccountGridSectionProps {
  title: string;
  items: AccountGridItemData[];
}

const GridTile = React.memo(function GridTile({
  item,
}: {
  item: AccountGridItemData;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      testID={item.testID}
      onPress={item.onPress}
      onPressIn={() => {
        scale.value = withSpring(0.94, { damping: 16, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
      }}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      style={[styles.tile, animatedStyle]}
    >
      <View style={styles.iconBox}>
        <MaterialCommunityIcons
          name={item.icon}
          size={25}
          color={item.iconColor ?? '#1E293B'}
        />
        {item.badgeCount && item.badgeCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {item.badgeCount > 99 ? '99+' : item.badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {item.label}
      </Text>
    </AnimatedPressable>
  );
});

export const AccountGridSection = React.memo(function AccountGridSection({
  title,
  items,
}: AccountGridSectionProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.grid}>
        {items.map((item) => (
          <GridTile key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    backgroundColor: azColors.surface,
    borderRadius: radius.md + 2,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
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
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 4,
    gap: 6,
  },
  iconBox: {
    position: 'relative',
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: azColors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: azColors.surface,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    lineHeight: 11,
  },
  label: {
    fontSize: 12,
    lineHeight: 15,
    color: '#475569',
    textAlign: 'center',
    fontWeight: '500',
  },
});

