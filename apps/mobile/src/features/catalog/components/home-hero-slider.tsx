import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Image } from 'expo-image';
import {
  resolveMediaUrl,
  type HeroBannerItemDto,
  type HeroSideBannerItemDto,
} from '@repo/api-client';
import { env } from '@/shared/config/env';
import { azColors, spacing } from '@/shared/theme';

const CARD_HORIZONTAL_MARGIN = spacing.md;
const SIDE_GRID_GAP = 12;
const AUTOPLAY_INTERVAL_MS = 5000;

const isGifUrl = (url?: string | null) =>
  !!url && /\.gif(\?.*)?$/i.test(url.trim());

const DEFAULT_MOBILE_HERO_BANNERS: HeroBannerItemDto[] = [
  {
    id: 'hero-motorcycle-parts',
    altText: 'Motorcycle Parts & Gear — Helmets, Engine Oils, LED Lights & Brakes',
    linkUrl: '/category/motorcycle-parts',
    imageUrl: '/uploads/banners/hero-motorcycle-parts.webp',
    tabletImageUrl: '/uploads/banners/hero-motorcycle-parts-tablet.webp',
    mobileImageUrl: '/uploads/banners/hero-motorcycle-parts-mobile.webp',
    isActive: true,
    sortOrder: 0,
  },
  {
    id: 'hero-electronics',
    altText: 'Next-Gen Electronics — Smartphones, Laptops, 4K TVs & Audio',
    linkUrl: '/category/electronics',
    imageUrl: '/uploads/banners/hero-electronics.webp',
    tabletImageUrl: '/uploads/banners/hero-electronics-tablet.webp',
    mobileImageUrl: '/uploads/banners/hero-electronics-mobile.webp',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'hero-home-appliances',
    altText: 'Home Appliances — Kitchen, Air Care & Smart Living Essentials',
    linkUrl: '/category/home-living',
    imageUrl: '/uploads/banners/hero-home-appliances.webp',
    tabletImageUrl: '/uploads/banners/hero-home-appliances-tablet.webp',
    mobileImageUrl: '/uploads/banners/hero-home-appliances-mobile.webp',
    isActive: true,
    sortOrder: 2,
  },
];

const DEFAULT_MOBILE_SIDE_BANNERS: HeroSideBannerItemDto[] = [
  {
    id: 'side-discount-gif',
    altText: 'Mega Flash Sale — Up to 60% Off Limited-Time Deals',
    imageUrl: '/uploads/banners/hero-side-discount.gif',
    linkUrl: '/flash-sale',
    sortOrder: 0,
    isActive: true,
  },
  {
    id: 'side-freelance-gif',
    altText: 'Hire Verified Local Freelancers & Experts — Zero Commission',
    imageUrl: '/uploads/banners/hero-side-freelance.gif',
    linkUrl: '/hire',
    sortOrder: 1,
    isActive: true,
  },
];

interface HomeHeroSliderProps {
  banners: HeroBannerItemDto[];
  sideBanners?: HeroSideBannerItemDto[];
  isLoading?: boolean;
  onNavigateLink: (rawLink?: string | null) => void;
}

function HeroSliderSkeleton({
  slideWidth,
  slideHeight,
  sideCardWidth,
  sideCardHeight,
}: {
  slideWidth: number;
  slideHeight: number;
  sideCardWidth: number;
  sideCardHeight: number;
}) {
  return (
    <View
      style={styles.wrapper}
      testID="home.heroSliderSkeleton"
      accessibilityState={{ busy: true }}
      accessibilityLabel="Loading featured promotions"
    >
      <View
        style={[
          styles.skeletonHero,
          { width: slideWidth, height: slideHeight },
        ]}
      />
      <View style={styles.sideGrid}>
        <View
          style={[
            styles.skeletonSideCard,
            { width: sideCardWidth, height: sideCardHeight },
          ]}
        />
        <View
          style={[
            styles.skeletonSideCard,
            { width: sideCardWidth, height: sideCardHeight },
          ]}
        />
      </View>
    </View>
  );
}

function HeroSlideCard({
  banner,
  slideWidth,
  slideHeight,
  onPress,
}: {
  banner: HeroBannerItemDto;
  slideWidth: number;
  slideHeight: number;
  onPress: () => void;
}) {
  // Mobile App auto-fallback chain: Mobile -> Tablet -> Desktop
  const preferredUrl =
    banner.mobileImageUrl?.trim() ||
    banner.tabletImageUrl?.trim() ||
    banner.imageUrl;

  const isGif = isGifUrl(preferredUrl);
  const mediumUri = resolveMediaUrl(
    preferredUrl,
    env.API_ORIGIN,
    isGif ? 'original' : 'medium',
  );
  const originalUri = resolveMediaUrl(preferredUrl, env.API_ORIGIN, 'original');
  const [useOriginal, setUseOriginal] = useState(isGif);

  useEffect(() => {
    setUseOriginal(isGif);
  }, [preferredUrl, isGif]);

  const imageUri = useOriginal ? originalUri : mediumUri;
  const hasLink = !!banner.linkUrl?.trim();
  const label = banner.altText?.trim() || banner.title?.trim() || 'Featured promotion';

  const mediaContent = imageUri ? (
    <Image
      source={{ uri: imageUri }}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={isGif ? 0 : 200}
      autoplay={isGif}
      style={styles.bgImage}
      onError={() => {
        if (!useOriginal && originalUri && originalUri !== mediumUri) {
          setUseOriginal(true);
        }
      }}
    />
  ) : null;

  if (!hasLink) {
    return (
      <View
        style={[styles.card, { width: slideWidth, height: slideHeight }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
      >
        {mediaContent}
      </View>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { width: slideWidth, height: slideHeight },
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens featured promotion"
    >
      {mediaContent}
    </Pressable>
  );
}

function SideBannerCard({
  banner,
  cardWidth,
  cardHeight,
  onPress,
}: {
  banner: HeroSideBannerItemDto;
  cardWidth: number;
  cardHeight: number;
  onPress: () => void;
}) {
  const isGif = isGifUrl(banner.imageUrl);
  const mediumUri = resolveMediaUrl(
    banner.imageUrl,
    env.API_ORIGIN,
    isGif ? 'original' : 'medium',
  );
  const originalUri = resolveMediaUrl(banner.imageUrl, env.API_ORIGIN, 'original');
  const [useOriginal, setUseOriginal] = useState(isGif);

  useEffect(() => {
    setUseOriginal(isGif);
  }, [banner.imageUrl, isGif]);

  const imageUri = useOriginal ? originalUri : mediumUri;
  const hasLink = !!banner.linkUrl?.trim();
  const label = banner.altText?.trim() || 'Promotional banner';
  const cardSizeStyle = { width: cardWidth, height: cardHeight };

  const mediaContent = imageUri ? (
    <Image
      source={{ uri: imageUri }}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={isGif ? 0 : 200}
      autoplay={isGif}
      style={[styles.bgImage, cardSizeStyle]}
      onError={() => {
        if (!useOriginal && originalUri && originalUri !== mediumUri) {
          setUseOriginal(true);
        }
      }}
    />
  ) : null;

  if (!hasLink) {
    return (
      <View
        style={[styles.sideCard, cardSizeStyle]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
      >
        {mediaContent}
      </View>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.sideCard,
        cardSizeStyle,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens promotion"
    >
      {mediaContent}
    </Pressable>
  );
}

export function HomeHeroSlider({
  banners,
  sideBanners,
  isLoading,
  onNavigateLink,
}: HomeHeroSliderProps) {
  const { width } = useWindowDimensions();
  const slideWidth = Math.max(260, width - CARD_HORIZONTAL_MARGIN * 2);
  // Fixed 16:9 modern aspect ratio (matching recommended 800x450 mobile creative)
  const slideHeight = Math.round((slideWidth * 9) / 16);

  const flatListRef = useRef<FlatList<HeroBannerItemDto>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const isDraggingRef = useRef(false);
  const heroEnterOpacity = useRef(new Animated.Value(0)).current;
  const heroEnterY = useRef(new Animated.Value(12)).current;
  const sideEnterOpacity = useRef(new Animated.Value(0)).current;
  const sideEnterY = useRef(new Animated.Value(14)).current;

  const slides = useMemo(() => {
    const active = banners
      .filter((b) => b.isActive !== false && !!b.imageUrl?.trim())
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return active.length > 0 ? active : DEFAULT_MOBILE_HERO_BANNERS;
  }, [banners]);

  const resolvedSideBanners = useMemo(() => {
    const active = (sideBanners ?? [])
      .filter((b) => b.isActive !== false && !!b.imageUrl?.trim())
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .slice(0, 2);
    return active.length > 0 ? active : DEFAULT_MOBILE_SIDE_BANNERS;
  }, [sideBanners]);

  const showSkeleton = Boolean(isLoading && banners.length === 0);
  const skeletonSideCardWidth = Math.floor((slideWidth - SIDE_GRID_GAP) / 2);
  const skeletonSideCardHeight = Math.round((skeletonSideCardWidth * 9) / 16);
  const sideCardWidth =
    resolvedSideBanners.length === 1
      ? slideWidth
      : skeletonSideCardWidth;
  const sideCardHeight = Math.round((sideCardWidth * 9) / 16);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion || slides.length <= 1) return;
    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % slides.length;
        flatListRef.current?.scrollToIndex({
          index: next,
          animated: true,
        });
        return next;
      });
    }, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reduceMotion, slides.length]);

  useEffect(() => {
    if (showSkeleton) return;
    if (reduceMotion) {
      heroEnterOpacity.setValue(1);
      heroEnterY.setValue(0);
      sideEnterOpacity.setValue(1);
      sideEnterY.setValue(0);
      return;
    }
    const animation = Animated.stagger(110, [
      Animated.parallel([
        Animated.timing(heroEnterOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(heroEnterY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(sideEnterOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sideEnterY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);
    animation.start();
    return () => {
      animation.stop();
    };
  }, [heroEnterOpacity, heroEnterY, reduceMotion, showSkeleton, sideEnterOpacity, sideEnterY]);

  if (showSkeleton) {
    return (
      <HeroSliderSkeleton
        slideWidth={slideWidth}
        slideHeight={slideHeight}
        sideCardWidth={skeletonSideCardWidth}
        sideCardHeight={skeletonSideCardHeight}
      />
    );
  }

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    isDraggingRef.current = false;
    const offsetX = e.nativeEvent.contentOffset.x;
    const idx = Math.round(offsetX / (slideWidth + CARD_HORIZONTAL_MARGIN * 2));
    if (idx >= 0 && idx < slides.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <View style={styles.wrapper} testID="home.heroSlider">
      {/* Main 16:9 Screen-Based Hero Slider */}
      <Animated.View
        style={[
          styles.sliderContainer,
          { opacity: heroEnterOpacity, transform: [{ translateY: heroEnterY }] },
        ]}
      >
        <FlatList
          ref={flatListRef}
          data={slides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          keyExtractor={(item) => item.id}
          onScrollBeginDrag={() => {
            isDraggingRef.current = true;
          }}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          renderItem={({ item }) => (
            <View style={{ width, paddingHorizontal: CARD_HORIZONTAL_MARGIN }}>
              <HeroSlideCard
                banner={item}
                slideWidth={slideWidth}
                slideHeight={slideHeight}
                onPress={() => onNavigateLink(item.linkUrl)}
              />
            </View>
          )}
        />

        {/* Floating Bottom-Center Pill Indicator (Zero Scrim) */}
        {slides.length > 1 ? (
          <View style={styles.dotsPillContainer} pointerEvents="box-none">
            <View style={styles.dotsPill}>
              {slides.map((s, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <Pressable
                    key={s.id}
                    hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                    onPress={() => {
                      setActiveIndex(idx);
                      flatListRef.current?.scrollToIndex({
                        index: idx,
                        animated: !reduceMotion,
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Slide ${idx + 1} of ${slides.length}`}
                    style={[
                      styles.dot,
                      isActive ? styles.dotActive : styles.dotIdle,
                    ]}
                  />
                );
              })}
            </View>
          </View>
        ) : null}
      </Animated.View>

      {/* 2 Side Promo Banners (Side-by-Side 16:9 Row) */}
      {resolvedSideBanners.length > 0 ? (
        <Animated.View
          style={[
            styles.sideGrid,
            { opacity: sideEnterOpacity, transform: [{ translateY: sideEnterY }] },
          ]}
          testID="home.heroSideBanners"
        >
          {resolvedSideBanners.map((banner) => (
            <SideBannerCard
              key={banner.id}
              banner={banner}
              cardWidth={sideCardWidth}
              cardHeight={sideCardHeight}
              onPress={() => onNavigateLink(banner.linkUrl)}
            />
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 12,
    marginBottom: 14,
    gap: 14,
  },
  sliderContainer: {
    position: 'relative',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15, 23, 42, 0.09)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.985 }],
  },
  bgImage: {
    width: '100%',
    height: '100%',
  },
  dotsPillContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dotsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.54)',
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  dotActive: {
    width: 24,
    backgroundColor: azColors.accent,
  },
  dotIdle: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
  },
  sideGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: CARD_HORIZONTAL_MARGIN,
    gap: SIDE_GRID_GAP,
  },
  sideCard: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15, 23, 42, 0.09)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  skeletonHero: {
    marginHorizontal: CARD_HORIZONTAL_MARGIN,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  skeletonSideCard: {
    borderRadius: 14,
    backgroundColor: '#E2E8F0',
  },
});
