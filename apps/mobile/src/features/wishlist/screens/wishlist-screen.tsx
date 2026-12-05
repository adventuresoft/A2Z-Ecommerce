import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Appbar, Button, IconButton, Snackbar, Surface, Text } from 'react-native-paper';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { resolveMediaUrl, type WishlistItemResponseDto } from '@repo/api-client';
import { env } from '@/shared/config/env';
import { azColors, radius, spacing } from '@/shared/theme';
import { PriceText } from '@/shared/components/price-text';
import { EmptyState } from '@/shared/components/empty-state';
import { ProductGridSkeleton } from '@/shared/components/skeleton';
import { useCartStore } from '@/features/cart/cart-store';
import { useWishlistStore } from '../wishlist-store';

interface WishlistItemCardProps {
  item: WishlistItemResponseDto;
  moveToCartLabel: string;
  onPressProduct: (slug: string) => void;
  onMoveToCart: (item: WishlistItemResponseDto) => void;
  onRemove: (productId: string) => void;
}

const WishlistItemCard = React.memo(function WishlistItemCard({
  item,
  moveToCartLabel,
  onPressProduct,
  onMoveToCart,
  onRemove,
}: WishlistItemCardProps) {
  const p = (item.product ?? {}) as unknown as Record<string, unknown>;
  const title = String(p.title ?? '');
  const slug = String(p.slug ?? item.productId);
  const rawImg =
    (typeof p.imageUrl === 'string' && p.imageUrl) ||
    (p.primaryImage as { imageUrl?: string } | undefined)?.imageUrl ||
    (typeof p.thumbnailUrl === 'string' ? p.thumbnailUrl : null);

  const thumbUri = resolveMediaUrl(rawImg ?? null, env.API_ORIGIN, 'thumb');
  const originalUri = resolveMediaUrl(rawImg ?? null, env.API_ORIGIN, 'original');
  const [useOriginal, setUseOriginal] = useState(false);
  const activeUri = useOriginal ? originalUri : thumbUri;

  const price = Number(p.effectivePrice ?? p.salePrice ?? p.minPrice ?? p.regularPrice ?? 0);
  const regularPrice = Number(p.regularPrice ?? price);

  return (
    <Surface style={styles.card} elevation={1}>
      <Pressable
        style={styles.cardMain}
        onPress={() => onPressProduct(slug)}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        <View style={styles.thumbWrap}>
          {activeUri ? (
            <Image
              source={{ uri: activeUri }}
              recyclingKey={item.productId}
              style={styles.thumb}
              contentFit="cover"
              contentPosition="center"
              cachePolicy="memory-disk"
              onError={() => {
                if (!useOriginal && originalUri && originalUri !== thumbUri) {
                  setUseOriginal(true);
                }
              }}
            />
          ) : (
            <View style={[styles.thumb, styles.thumbFallback]}>
              <MaterialCommunityIcons
                name="image-outline"
                size={24}
                color={azColors.disabled}
              />
            </View>
          )}
        </View>

        <View style={styles.info}>
          <Text variant="titleSmall" numberOfLines={2} style={styles.title}>
            {title}
          </Text>
          <PriceText
            price={price}
            regularPrice={regularPrice > price ? regularPrice : null}
            size="sm"
          />
          <View style={styles.actions}>
            <Button
              testID={`wishlist.moveToCart.${slug}`}
              mode="contained-tonal"
              compact
              onPress={() => onMoveToCart(item)}
            >
              {moveToCartLabel}
            </Button>
            <IconButton
              testID={`wishlist.remove.${slug}`}
              icon="trash-can-outline"
              iconColor={azColors.danger}
              size={20}
              onPress={() => onRemove(item.productId)}
            />
          </View>
        </View>
      </Pressable>
    </Surface>
  );
});

export function WishlistScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const items = useWishlistStore((s) => s.items);
  const isLoading = useWishlistStore((s) => s.isLoading);
  const refreshWishlist = useWishlistStore((s) => s.refreshWishlist);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const addItem = useCartStore((s) => s.addItem);

  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshWishlist();
    }, [refreshWishlist]),
  );

  // Filter out optimistic placeholders that don't have product details yet
  const visibleItems = useMemo(
    () => items.filter((item) => Boolean(item?.product)),
    [items],
  );

  const handlePressProduct = useCallback(
    (slug: string) => {
      router.push(`/product/${slug}` as never);
    },
    [router],
  );

  const handleRemove = useCallback(
    (productId: string) => {
      void toggleWishlist(productId);
    },
    [toggleWishlist],
  );

  const handleMoveToCart = useCallback(
    (item: WishlistItemResponseDto) => {
      const p = (item.product ?? {}) as unknown as Record<string, unknown>;
      const title = String(p.title ?? '');
      const slug = String(p.slug ?? item.productId);
      const rawImg =
        (typeof p.imageUrl === 'string' && p.imageUrl) ||
        (p.primaryImage as { imageUrl?: string } | undefined)?.imageUrl ||
        (typeof p.thumbnailUrl === 'string' ? p.thumbnailUrl : null);
      const price = Number(p.effectivePrice ?? p.salePrice ?? p.minPrice ?? p.regularPrice ?? 0);
      const regularPrice = Number(p.regularPrice ?? price);
      const defaultVariantId =
        typeof p.defaultVariantId === 'string' ? p.defaultVariantId : null;
      const sku = typeof p.sku === 'string' && p.sku ? p.sku : slug;

      if (defaultVariantId) {
        void addItem(
          {
            variantId: defaultVariantId,
            productId: item.productId,
            title,
            slug,
            sku,
            imageUrl: rawImg ?? null,
            price,
            regularPrice: regularPrice > price ? regularPrice : null,
            quantity: 1,
          },
          'wishlist',
        ).then(() => setSnackMsg(t('catalog.addedToCart')));
      } else {
        router.push(`/product/${slug}` as never);
      }
    },
    [addItem, router, t],
  );

  const renderItem = useCallback(
    ({ item }: { item: WishlistItemResponseDto }) => (
      <WishlistItemCard
        item={item}
        moveToCartLabel={t('wishlist.moveToCart')}
        onPressProduct={handlePressProduct}
        onMoveToCart={handleMoveToCart}
        onRemove={handleRemove}
      />
    ),
    [handleMoveToCart, handlePressProduct, handleRemove, t],
  );

  const keyExtractor = useCallback((item: WishlistItemResponseDto) => item.productId, []);

  return (
    <View style={styles.screen} testID="wishlist.screen">
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.push('/(tabs)' as never);
            }
          }}
        />
        <Appbar.Content title={t('wishlist.title')} />
      </Appbar.Header>

      {isLoading && visibleItems.length === 0 ? (
        <ProductGridSkeleton count={4} />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title={t('wishlist.emptyTitle')}
          subtitle={t('wishlist.emptySub')}
          ctaLabel={t('cart.startShopping')}
          onCtaPress={() => router.push('/(tabs)' as never)}
        />
      ) : (
        <FlashList
          data={visibleItems}
          keyExtractor={keyExtractor}
          refreshing={isLoading}
          onRefresh={() => void refreshWishlist()}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={renderItem}
        />
      )}

      <Snackbar visible={Boolean(snackMsg)} onDismiss={() => setSnackMsg(null)} duration={2200}>
        {snackMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: azColors.page },
  header: { backgroundColor: azColors.surface },
  list: { padding: spacing.md },
  separator: { height: spacing.sm },
  card: {
    backgroundColor: azColors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  cardMain: { flexDirection: 'row', gap: spacing.sm },
  thumbWrap: {
    width: 88,
    height: 88,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  thumb: { width: '100%', height: '100%' },
  thumbFallback: {
    backgroundColor: azColors.page,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: azColors.border,
  },
  info: { flex: 1, gap: 4 },
  title: { color: azColors.navy, fontWeight: '600' },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
