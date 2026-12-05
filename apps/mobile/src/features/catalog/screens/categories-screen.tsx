import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Appbar, Text } from 'react-native-paper';
import { FlashList } from '@shopify/flash-list';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { categoriesPublicControllerGetTree } from '@repo/api-client';
import { STALE_TIMES } from '@/shared/api/query-client';
import { azColors, radius, spacing } from '@/shared/theme';
import { EmptyState } from '@/shared/components/empty-state';
import { ProductGridSkeleton } from '@/shared/components/skeleton';
import {
  CategoryRoundCard,
  type CategoryNode,
} from '../components/category-round-card';

const HORIZONTAL_PADDING = spacing.sm;

export function CategoriesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();

  const [breadcrumbs, setBreadcrumbs] = useState<CategoryNode[]>([]);

  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['/api/v1/categories/tree'],
    queryFn: () => categoriesPublicControllerGetTree(),
    staleTime: STALE_TIMES.TAXONOMY_AND_SETTINGS,
  });

  const tree = (data?.data ?? []) as unknown as CategoryNode[];

  // Responsive column count: 2 per row on mobile, scaling cleanly on tablets
  const numColumns = useMemo(() => {
    if (screenWidth < 600) return 2;
    return Math.min(4, Math.max(2, Math.floor((screenWidth - HORIZONTAL_PADDING * 2) / 170)));
  }, [screenWidth]);

  const currentParent = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : null;
  const currentCategories = currentParent ? (currentParent.children ?? []) : tree;

  const handlePopLevel = useCallback(() => {
    setBreadcrumbs((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  }, []);

  // Support Android hardware back button while drilled into child categories
  useEffect(() => {
    if (breadcrumbs.length === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handlePopLevel();
      return true;
    });
    return () => sub.remove();
  }, [breadcrumbs.length, handlePopLevel]);

  const handlePressCategory = useCallback(
    (category: CategoryNode) => {
      if (category.children && category.children.length > 0) {
        setBreadcrumbs((prev) => [...prev, category]);
        return;
      }
      router.push({
        pathname: `/category/${category.slug}` as never,
        params: { name: category.name },
      } as never);
    },
    [router],
  );

  const handleViewAllParent = useCallback(() => {
    if (!currentParent) return;
    router.push({
      pathname: `/category/${currentParent.slug}` as never,
      params: { name: currentParent.name },
    } as never);
  }, [currentParent, router]);

  const renderItem = useCallback(
    ({ item }: { item: CategoryNode }) => (
      <CategoryRoundCard
        category={item}
        onPress={handlePressCategory}
      />
    ),
    [handlePressCategory],
  );

  const keyExtractor = useCallback((item: CategoryNode) => item.id, []);

  return (
    <View style={styles.screen} testID="categories.screen">
      <Appbar.Header style={styles.header}>
        {breadcrumbs.length > 0 ? (
          <Appbar.BackAction
            testID="categories.backButton"
            onPress={handlePopLevel}
          />
        ) : null}
        <Appbar.Content
          title={currentParent ? currentParent.name : t('tabs.categories')}
          titleStyle={styles.headerTitle}
        />
        <Appbar.Action
          icon="magnify"
          onPress={() => router.push('/search' as never)}
        />
      </Appbar.Header>

      {/* Breadcrumb bar when inside child categories */}
      {breadcrumbs.length > 0 ? (
        <View style={styles.breadcrumbBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.breadcrumbContent}
          >
            <Pressable
              onPress={() => setBreadcrumbs([])}
              style={styles.crumbPill}
              accessibilityRole="button"
            >
              <Text style={styles.crumbLink}>{t('categories.allCategories')}</Text>
            </Pressable>

            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <View key={crumb.id} style={styles.crumbItem}>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={16}
                    color={azColors.muted}
                  />
                  <Pressable
                    disabled={isLast}
                    onPress={() => setBreadcrumbs((prev) => prev.slice(0, idx + 1))}
                    style={styles.crumbPill}
                    accessibilityRole="button"
                  >
                    <Text
                      style={isLast ? styles.crumbCurrent : styles.crumbLink}
                      numberOfLines={1}
                    >
                      {crumb.name}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {isLoading ? (
        <ProductGridSkeleton count={8} />
      ) : currentCategories.length === 0 ? (
        <EmptyState icon="view-grid-outline" title={t('catalog.noProducts')} />
      ) : (
        <FlashList
          key={`cat-grid-${numColumns}`}
          data={currentCategories}
          numColumns={numColumns}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
            />
          }
          ListHeaderComponent={
            currentParent ? (
              <Pressable
                testID="categories.viewAllParent"
                onPress={handleViewAllParent}
                style={({ pressed }) => [
                  styles.viewAllBanner,
                  pressed && styles.viewAllPressed,
                ]}
                accessibilityRole="button"
              >
                <View style={styles.viewAllLeft}>
                  <MaterialCommunityIcons
                    name="tag-multiple-outline"
                    size={18}
                    color={azColors.primary}
                  />
                  <Text style={styles.viewAllText} numberOfLines={1}>
                    {t('categories.viewAllIn', { name: currentParent.name })}
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={18}
                  color={azColors.primary}
                />
              </Pressable>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: azColors.page,
  },
  header: {
    backgroundColor: azColors.surface,
    elevation: 0,
    borderBottomWidth: 1,
    borderBottomColor: azColors.border,
  },
  headerTitle: {
    fontWeight: '700',
    color: azColors.navy,
  },
  breadcrumbBar: {
    backgroundColor: azColors.surface,
    borderBottomWidth: 1,
    borderBottomColor: azColors.border,
  },
  breadcrumbContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    gap: 4,
  },
  crumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  crumbPill: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  crumbLink: {
    fontSize: 13,
    fontWeight: '600',
    color: azColors.primary,
  },
  crumbCurrent: {
    fontSize: 13,
    fontWeight: '700',
    color: azColors.navy,
  },
  gridContent: {
    paddingHorizontal: HORIZONTAL_PADDING - 4,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  viewAllBanner: {
    marginHorizontal: 4,
    marginBottom: spacing.md,
    backgroundColor: azColors.primarySoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  viewAllPressed: {
    opacity: 0.85,
  },
  viewAllLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  viewAllText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: azColors.primary,
  },
});
