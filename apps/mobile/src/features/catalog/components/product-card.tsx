import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Surface, Text } from 'react-native-paper';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { resolveMediaUrl } from '@repo/api-client';
import { env } from '@/shared/config/env';
import { azColors, radius, spacing } from '@/shared/theme';
import { PriceText } from '@/shared/components/price-text';
import { useAuthStore } from '@/features/auth/auth-store';
import { useCartStore } from '@/features/cart/cart-store';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface ProductCardModel {
  id: string;
  slug: string;
  title: string;
  imageUrl?: string | null;
  price: number;
  regularPrice?: number | null;
  rating?: number;
  reviewsCount?: number;
  inStock: boolean;
  defaultVariantId?: string | null;
  variantsCount?: number;
}

interface ProductCardProps {
  product: ProductCardModel;
  isWishlisted: boolean;
  onPress: (slug: string) => void;
  onToggleWishlist: (product: ProductCardModel) => void;
  onQuickAdd: (product: ProductCardModel) => void;
  testIDPrefix?: string;
}

export const ProductCard = memo(function ProductCard({
  product,
  isWishlisted,
  onPress,
  onToggleWishlist,
  onQuickAdd,
  testIDPrefix = 'catalog.productCard',
}: ProductCardProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInCart = useCartStore((s) =>
    (isAuthenticated ? s.serverItems : s.guestItems).some(
      (item) => item.productId === product.id,
    ),
  );

  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isInCart) {
      Animated.sequence([
        Animated.spring(btnScale, {
          toValue: 1.18,
          useNativeDriver: true,
          speed: 28,
          bounciness: 10,
        }),
        Animated.spring(btnScale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 24,
          bounciness: 8,
        }),
      ]).start();
    }
  }, [btnScale, isInCart]);

  const thumbUri = resolveMediaUrl(product.imageUrl, env.API_ORIGIN, 'thumb');
  const originalUri = resolveMediaUrl(product.imageUrl, env.API_ORIGIN, 'original');
  const [useOriginalFallback, setUseOriginalFallback] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setUseOriginalFallback(false);
    setImageFailed(false);
  }, [product.imageUrl]);

  const activeUri = useOriginalFallback ? originalUri : thumbUri;

  return (
    <Surface style={styles.card} elevation={1} testID={`${testIDPrefix}.${product.slug}`}>
      <Pressable
        onPress={() => onPress(product.slug)}
        accessibilityRole="button"
        accessibilityLabel={product.title}
      >
        <View style={styles.imageFrame}>
          {activeUri && !imageFailed ? (
            <Image
              source={{ uri: activeUri }}
              recyclingKey={`${product.id}-${useOriginalFallback ? 'orig' : 'thumb'}`}
              contentFit="cover"
              contentPosition="center"
              cachePolicy="memory-disk"
              transition={180}
              style={styles.image}
              onError={() => {
                if (!useOriginalFallback && originalUri && originalUri !== thumbUri) {
                  setUseOriginalFallback(true);
                } else {
                  setImageFailed(true);
                }
              }}
            />
          ) : (
            <View style={styles.placeholder}>
              <MaterialCommunityIcons name="image-outline" size={32} color={azColors.disabled} />
            </View>
          )}

          <Pressable
            testID={`${testIDPrefix}.${product.slug}.wishlist`}
            accessibilityRole="button"
            accessibilityState={{ selected: isWishlisted }}
            accessibilityLabel={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation?.();
              onToggleWishlist(product);
            }}
            style={[
              styles.wishlistBtn,
              isWishlisted ? styles.wishlistBtnActive : styles.wishlistBtnIdle,
            ]}
          >
            <MaterialCommunityIcons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={18}
              color={isWishlisted ? azColors.danger : azColors.muted}
            />
          </Pressable>
        </View>

        <View style={styles.body}>
          <Text numberOfLines={2} style={styles.title}>
            {product.title}
          </Text>

          <PriceText price={product.price} regularPrice={product.regularPrice} size="sm" />

          <View style={styles.footerRow}>
            {product.rating ? (
              <View style={styles.ratingRow}>
                <MaterialCommunityIcons name="star" size={14} color={azColors.warning} />
                <Text style={styles.ratingText}>
                  {product.rating.toFixed(1)}
                </Text>
              </View>
            ) : (
              <View />
            )}

            <AnimatedPressable
              testID={`${testIDPrefix}.${product.slug}.quickAdd`}
              disabled={!product.inStock}
              onPress={() => onQuickAdd(product)}
              onPressIn={() => {
                Animated.spring(btnScale, {
                  toValue: 0.9,
                  useNativeDriver: true,
                  speed: 32,
                }).start();
              }}
              onPressOut={() => {
                Animated.spring(btnScale, {
                  toValue: 1,
                  useNativeDriver: true,
                  speed: 28,
                }).start();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ selected: isInCart }}
              accessibilityLabel={
                isInCart
                  ? `${product.title} added to cart`
                  : `Add ${product.title} to cart`
              }
              style={[
                styles.quickAddBtn,
                isInCart && styles.quickAddAdded,
                !product.inStock && styles.quickAddDisabled,
                { transform: [{ scale: btnScale }] },
              ]}
            >
              <MaterialCommunityIcons
                name={
                  isInCart
                    ? 'check'
                    : product.variantsCount && product.variantsCount > 1
                      ? 'tune-variant'
                      : 'plus'
                }
                size={18}
                color="#FFFFFF"
              />
            </AnimatedPressable>
          </View>
        </View>
      </Pressable>
    </Surface>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: azColors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: azColors.border,
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F8FAFC',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishlistBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  wishlistBtnIdle: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderColor: azColors.border,
  },
  wishlistBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  body: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: azColors.navy,
    lineHeight: 20,
    minHeight: 40,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 12,
    color: azColors.muted,
    fontWeight: '600',
  },
  quickAddBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: azColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAddAdded: {
    backgroundColor: azColors.accent,
  },
  quickAddDisabled: {
    backgroundColor: azColors.disabled,
  },
});
