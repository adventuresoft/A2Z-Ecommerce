import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { resolveMediaUrl, type PublicBrandDto } from '@repo/api-client';
import { env } from '@/shared/config/env';
import { azColors, radius, spacing } from '@/shared/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface AuthorizedBrandsSliderProps {
  brands: PublicBrandDto[];
  eyebrow: string;
  title: string;
  warrantyBadge: string;
  onPressBrand: (brand: PublicBrandDto) => void;
}

const BrandSliderCard = React.memo(function BrandSliderCard({
  brand,
  onPress,
}: {
  brand: PublicBrandDto;
  onPress: (brand: PublicBrandDto) => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const rawLogoVal: unknown = brand.logoUrl;
  const rawLogo = typeof rawLogoVal === 'string' ? rawLogoVal : null;
  const logoUri = resolveMediaUrl(rawLogo, env.API_ORIGIN, 'original');
  const [logoFailed, setLogoFailed] = useState(false);

  const rawDescVal: unknown = brand.description;
  const rawDesc =
    typeof rawDescVal === 'string' && rawDescVal.trim()
      ? rawDescVal.trim()
      : 'Official Partner';

  return (
    <AnimatedPressable
      onPress={() => onPress(brand)}
      onPressIn={() => {
        scale.value = withSpring(0.95, { damping: 16, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
      }}
      accessibilityRole="button"
      accessibilityLabel={brand.name}
      style={[styles.brandCard, animatedStyle]}
    >
      <View style={styles.logoFrame}>
        {logoUri && !logoFailed ? (
          <Image
            source={{ uri: logoUri }}
            recyclingKey={brand.id}
            contentFit="contain"
            contentPosition="center"
            cachePolicy="memory-disk"
            transition={160}
            style={styles.logoImg}
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <Text style={styles.brandWordmark} numberOfLines={1}>
            {brand.name.toUpperCase()}
          </Text>
        )}

        <View style={styles.verifiedDot}>
          <MaterialCommunityIcons
            name="check-decagram"
            size={14}
            color={azColors.primary}
          />
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.brandName} numberOfLines={1}>
          {brand.name}
        </Text>
        <Text style={styles.brandTagline} numberOfLines={1}>
          {rawDesc}
        </Text>
      </View>

      <View style={styles.accentBar} />
    </AnimatedPressable>
  );
});

export const AuthorizedBrandsSlider = React.memo(function AuthorizedBrandsSlider({
  brands,
  eyebrow,
  title,
  warrantyBadge,
  onPressBrand,
}: AuthorizedBrandsSliderProps) {
  const renderItem = useCallback(
    ({ item }: { item: PublicBrandDto }) => (
      <BrandSliderCard brand={item} onPress={onPressBrand} />
    ),
    [onPressBrand],
  );

  const keyExtractor = useCallback((item: PublicBrandDto) => item.id, []);

  if (!brands || brands.length === 0) {
    return null;
  }

  return (
    <View style={styles.section} testID="home.authorizedBrands">
      <View style={styles.header}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowPill}>
            <MaterialCommunityIcons
              name="shield-check"
              size={12}
              color={azColors.primary}
            />
            <Text style={styles.eyebrowText}>{eyebrow}</Text>
          </View>
        </View>

        <Text variant="titleMedium" style={styles.title}>
          {title}
        </Text>

        <View style={styles.warrantyPill}>
          <MaterialCommunityIcons
            name="certificate-outline"
            size={14}
            color={azColors.accentText}
          />
          <Text style={styles.warrantyText}>{warrantyBadge}</Text>
        </View>
      </View>

      <View style={styles.listWrap}>
        <FlashList
          horizontal
          data={brands}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rail}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
    backgroundColor: azColors.surface,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: azColors.border,
  },
  header: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: 6,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: azColors.primarySoft,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  eyebrowText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: azColors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    color: azColors.navy,
    fontWeight: '800',
    fontSize: 18,
  },
  warrantyPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: azColors.accentSoft,
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  warrantyText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: azColors.accentText,
  },
  listWrap: {
    minHeight: 156,
  },
  rail: {
    paddingHorizontal: spacing.md,
  },
  separator: {
    width: spacing.sm,
  },
  brandCard: {
    width: 148,
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: azColors.border,
    padding: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
  },
  logoFrame: {
    width: '100%',
    height: 68,
    borderRadius: radius.md,
    backgroundColor: azColors.page,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    position: 'relative',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  verifiedDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: azColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  brandWordmark: {
    fontSize: 15,
    fontWeight: '900',
    color: azColors.navy,
    letterSpacing: 1.1,
  },
  cardBody: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 2,
  },
  brandName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: azColors.navy,
    textAlign: 'center',
  },
  brandTagline: {
    fontSize: 11,
    color: azColors.muted,
    textAlign: 'center',
  },
  accentBar: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: azColors.accent,
    marginTop: 2,
  },
});
