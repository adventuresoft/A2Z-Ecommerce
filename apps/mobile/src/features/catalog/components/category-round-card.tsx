import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { resolveMediaUrl } from '@repo/api-client';
import { env } from '@/shared/config/env';
import { azColors, radius, spacing } from '@/shared/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  children?: CategoryNode[];
}

interface CategoryRoundCardProps {
  category: CategoryNode;
  onPress: (category: CategoryNode) => void;
}

export const CategoryRoundCard = React.memo(function CategoryRoundCard({
  category,
  onPress,
}: CategoryRoundCardProps) {
  const { t } = useTranslation();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const uri = resolveMediaUrl(category.imageUrl, env.API_ORIGIN, 'medium');
  const childCount = category.children?.length ?? 0;

  return (
    <AnimatedPressable
      testID={`categories.card.${category.slug}`}
      onPress={() => onPress(category)}
      onPressIn={() => {
        scale.value = withSpring(0.96, { damping: 16, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
      }}
      accessibilityRole="button"
      accessibilityLabel={category.name}
      style={[styles.tile, animatedStyle]}
    >
      <View style={styles.card}>
        <View style={styles.imageBox}>
          {uri ? (
            <Image
              source={{ uri }}
              recyclingKey={category.id}
              contentFit="cover"
              contentPosition="center"
              cachePolicy="memory-disk"
              transition={180}
              style={styles.image}
            />
          ) : (
            <View style={styles.fallbackBox}>
              <Text style={styles.initial}>
                {category.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.textWrap}>
            <Text numberOfLines={2} style={styles.label}>
              {category.name}
            </Text>
            {childCount > 0 ? (
              <Text numberOfLines={1} style={styles.subLabel}>
                {t('categories.subcategoriesCount', { count: childCount })}
              </Text>
            ) : null}
          </View>
          {childCount > 0 ? (
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={azColors.primary}
            />
          ) : null}
        </View>
      </View>
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    padding: spacing.xs,
  },
  card: {
    flex: 1,
    borderRadius: radius.lg,
    backgroundColor: azColors.surface,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  imageBox: {
    width: '100%',
    aspectRatio: 1.08,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallbackBox: {
    width: '100%',
    height: '100%',
    backgroundColor: azColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontSize: 38,
    fontWeight: '800',
    color: azColors.primary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: 4,
    minHeight: 54,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: azColors.navy,
  },
  subLabel: {
    fontSize: 11.5,
    color: azColors.muted,
    fontWeight: '500',
  },
});
