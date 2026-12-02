import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Text } from 'react-native-paper';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { resolveMediaUrl, type HeroBannerItemDto } from '@repo/api-client';
import { env } from '@/shared/config/env';
import { azColors, radius, spacing } from '@/shared/theme';

const CARD_HORIZONTAL_MARGIN = spacing.md;
const CARD_HEIGHT = 224;

/**
 * Default left-slider banners matching Web's HERO_SLIDES when Admin
 * `storefront.hero_banners` is not configured or returns no active items.
 */
const DEFAULT_MOBILE_HERO_BANNERS: HeroBannerItemDto[] = [
  {
    id: 'default-slide-1',
    title: 'BEST TECH. BEST DEALS.',
    subtitle:
      'Upgrade your lifestyle with the latest laptops, gaming rigs, and audio gear at unbeatable prices.',
    badgeText: 'Up to 40% Off',
    ctaText: 'Shop Flash Deals',
    linkUrl: '/flash-sale',
    imageUrl:
      'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=80',
    isActive: true,
    sortOrder: 0,
  },
  {
    id: 'default-slide-2',
    title: 'Next-Gen Audio - Premium Headsets & Gear',
    subtitle:
      'Experience studio-grade acoustic clarity, active noise cancellation, and all-day comfort with our curated audiophile selection.',
    badgeText: 'Studio Grade ANC',
    ctaText: 'Explore Audio',
    linkUrl: '/categories',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'default-slide-3',
    title: 'High-Performance Workstations & Ultrabooks',
    subtitle:
      'Power up your productivity with Apple Silicon M3, OLED ultrawide monitors, and ergonomic wireless accessories.',
    badgeText: 'Official Warranty',
    ctaText: 'Discover Laptops',
    linkUrl: '/search',
    imageUrl:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    isActive: true,
    sortOrder: 2,
  },
];

interface HomeHeroSliderProps {
  banners: HeroBannerItemDto[];
  isLoading?: boolean;
  onNavigateLink: (rawLink?: string | null) => void;
}

function HeroSliderSkeleton({ slideWidth }: { slideWidth: number }) {
  return (
    <View
      style={styles.wrapper}
      testID="home.heroSliderSkeleton"
      accessibilityState={{ busy: true }}
      accessibilityLabel="Loading featured promotions"
    >
      <View style={[styles.skeletonCard, { width: slideWidth }]}>
        <View style={styles.skeletonBadge} />
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonTitleShort} />
        <View style={styles.skeletonFooter}>
          <View style={styles.skeletonCta} />
          <View style={styles.skeletonTrust} />
        </View>
      </View>
      <View style={styles.dotsRow}>
        <View style={[styles.dot, styles.dotActive, styles.skeletonDot]} />
        <View style={[styles.dot, styles.dotIdle]} />
        <View style={[styles.dot, styles.dotIdle]} />
      </View>
    </View>
  );
}

function HeroSlideCard({
  banner,
  slideWidth,
  onPress,
}: {
  banner: HeroBannerItemDto;
  slideWidth: number;
  onPress: () => void;
}) {
  const preferredUrl = banner.mobileImageUrl?.trim() || banner.imageUrl;
  const mediumUri = resolveMediaUrl(preferredUrl, env.API_ORIGIN, 'medium');
  const originalUri = resolveMediaUrl(preferredUrl, env.API_ORIGIN, 'original');
  const [useOriginal, setUseOriginal] = useState(false);

  const imageUri = useOriginal ? originalUri : mediumUri;
  const cleanBadge = (banner.badgeText || 'Featured Deal')
    .replace(/^[^\w\d\s]+\s*/, '')
    .trim();
  const ctaLabel = banner.ctaText?.trim() || 'Explore Now';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { width: slideWidth },
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${banner.title}. ${ctaLabel}`}
      accessibilityHint="Opens featured promotion"
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
          style={styles.bgImage}
          onError={() => {
            if (!useOriginal && originalUri && originalUri !== mediumUri) {
              setUseOriginal(true);
            }
          }}
        />
      ) : null}

      {/* Layered dark studio scrim: lets product photography breathe on top while keeping text >= 4.5:1 */}
      <View style={styles.scrimTop} />
      <View style={styles.scrimBottom} />

      <View style={styles.content}>
        <View style={styles.badgePill}>
          <MaterialCommunityIcons name="star-four-points" size={12} color="#F59E0B" />
          <Text style={styles.badgeText} numberOfLines={1}>
            {cleanBadge}
          </Text>
        </View>

        <Text variant="headlineSmall" style={styles.title} numberOfLines={2}>
          {banner.title}
        </Text>

        {banner.subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {banner.subtitle}
          </Text>
        ) : null}

        <View style={styles.bottomRow}>
          <View style={styles.ctaPill}>
            <Text style={styles.ctaText}>{ctaLabel}</Text>
            <MaterialCommunityIcons name="arrow-right" size={15} color="#FFFFFF" />
          </View>

          <View style={styles.trustMicro}>
            <MaterialCommunityIcons name="shield-check-outline" size={14} color={azColors.disabled} />
            <Text style={styles.trustMicroText}>Official Warranty</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export function HomeHeroSlider({
  banners,
  isLoading = false,
  onNavigateLink,
}: HomeHeroSliderProps) {
  const { width: screenWidth } = useWindowDimensions();
  const slideWidth = Math.max(240, screenWidth - CARD_HORIZONTAL_MARGIN * 2);
  const snapInterval = slideWidth + spacing.sm;

  const listRef = useRef<FlatList<HeroBannerItemDto>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const visibleBanners = useMemo(() => {
    const active = banners.filter((b) => b.isActive !== false);
    return active.length > 0 ? active : DEFAULT_MOBILE_HERO_BANNERS;
  }, [banners]);

  useEffect(() => {
    setActiveIndex(0);
  }, [visibleBanners.length]);

  useEffect(() => {
    if (visibleBanners.length <= 1 || isDragging || reduceMotion) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % visibleBanners.length;
        listRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 5500);
    return () => clearInterval(timer);
  }, [visibleBanners.length, isDragging, reduceMotion]);

  if (isLoading && banners.length === 0) {
    return <HeroSliderSkeleton slideWidth={slideWidth} />;
  }

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const idx = Math.round(offsetX / snapInterval);
    setActiveIndex(Math.max(0, Math.min(visibleBanners.length - 1, idx)));
    setIsDragging(false);
  };

  const handleSelectSlide = (idx: number) => {
    setActiveIndex(idx);
    listRef.current?.scrollToIndex({ index: idx, animated: !reduceMotion });
  };

  return (
    <View style={styles.wrapper} testID="home.heroSlider">
      <FlatList
        ref={listRef}
        data={visibleBanners}
        keyExtractor={(item, idx) => item.id || `hero-${idx}`}
        horizontal
        pagingEnabled={false}
        snapToInterval={snapInterval}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ width: spacing.sm }} />}
        onScrollBeginDrag={() => setIsDragging(true)}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: snapInterval,
          offset: snapInterval * index,
          index,
        })}
        renderItem={({ item }) => (
          <HeroSlideCard
            banner={item}
            slideWidth={slideWidth}
            onPress={() => onNavigateLink(item.linkUrl)}
          />
        )}
      />

      {visibleBanners.length > 1 ? (
        <View style={styles.dotsRow}>
          {visibleBanners.map((b, idx) => (
            <Pressable
              key={b.id || idx}
              onPress={() => handleSelectSlide(idx)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Go to slide ${idx + 1} of ${visibleBanners.length}`}
              accessibilityState={{ selected: idx === activeIndex }}
              style={[
                styles.dot,
                idx === activeIndex ? styles.dotActive : styles.dotIdle,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: spacing.md,
  },
  listContent: {
    paddingHorizontal: CARD_HORIZONTAL_MARGIN,
  },
  card: {
    height: CARD_HEIGHT,
    borderRadius: radius.xl - 4,
    overflow: 'hidden',
    backgroundColor: azColors.navyDark,
    justifyContent: 'flex-end',
    elevation: 4,
    shadowColor: azColors.navy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
  },
  cardPressed: {
    opacity: 0.94,
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scrimTop: {
    position: 'absolute',
    top: 0,
    right: 0,
    height: '45%',
    left: 0,
    backgroundColor: 'rgba(7, 13, 25, 0.28)',
  },
  scrimBottom: {
    position: 'absolute',
    top: '30%',
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7, 13, 25, 0.72)',
  },
  content: {
    padding: spacing.lg,
    gap: 6,
  },
  badgePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '800',
    lineHeight: 28,
    marginTop: 2,
  },
  subtitle: {
    color: '#E2E8F0',
    fontSize: 12.5,
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: azColors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.md,
    minHeight: 36,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  trustMicro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trustMicroText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 22,
    backgroundColor: azColors.primary,
  },
  dotIdle: {
    width: 6,
    backgroundColor: '#CBD5E1',
  },
  skeletonCard: {
    height: CARD_HEIGHT,
    marginHorizontal: CARD_HORIZONTAL_MARGIN,
    borderRadius: radius.xl - 4,
    backgroundColor: azColors.navy,
    padding: spacing.lg,
    justifyContent: 'flex-end',
    gap: 10,
  },
  skeletonBadge: {
    width: 110,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: '#1E293B',
  },
  skeletonTitle: {
    width: '82%',
    height: 24,
    borderRadius: radius.sm,
    backgroundColor: '#1E293B',
  },
  skeletonTitleShort: {
    width: '56%',
    height: 16,
    borderRadius: radius.sm,
    backgroundColor: '#1E293B',
  },
  skeletonFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  skeletonCta: {
    width: 124,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: '#1E293B',
  },
  skeletonTrust: {
    width: 96,
    height: 14,
    borderRadius: radius.sm,
    backgroundColor: '#1E293B',
  },
  skeletonDot: {
    backgroundColor: '#94A3B8',
  },
});
