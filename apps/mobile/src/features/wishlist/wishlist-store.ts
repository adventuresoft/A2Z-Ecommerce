import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  wishlistControllerAddProduct,
  wishlistControllerGetGuestWishlistItems,
  wishlistControllerGetWishlist,
  wishlistControllerRemoveProduct,
  wishlistControllerSyncWishlist,
  type WishlistItemResponseDto,
} from '@repo/api-client';
import { mmkvStateStorage } from '@/shared/storage/mmkv';
import { analytics } from '@/shared/analytics';
import { useAuthStore } from '../auth/auth-store';
import { registerPostLoginHook, registerPreLogoutHook } from '../auth/auth-service';

export interface WishlistState {
  guestProductIds: string[];
  items: WishlistItemResponseDto[];
  isLoading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
  syncGuestToServer: () => Promise<void>;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      guestProductIds: [],
      items: [],
      isLoading: false,

      isWishlisted: (productId) => {
        if (useAuthStore.getState().isAuthenticated) {
          return get().items.some((i) => i.productId === productId);
        }
        return get().guestProductIds.includes(productId);
      },

      toggleWishlist: async (productId) => {
        const currentlySaved = get().isWishlisted(productId);
        analytics.track('wishlist_toggled', {
          productId,
          action: currentlySaved ? 'remove' : 'add',
        });

        if (!useAuthStore.getState().isAuthenticated) {
          const nextIds = currentlySaved
            ? get().guestProductIds.filter((id) => id !== productId)
            : [productId, ...get().guestProductIds];
          set({
            guestProductIds: nextIds,
            items: currentlySaved
              ? get().items.filter((i) => i.productId !== productId)
              : get().items,
          });
          if (nextIds.length > 0) {
            try {
              const res = await wishlistControllerGetGuestWishlistItems({ productIds: nextIds });
              if (Array.isArray(res.data)) {
                set({ items: res.data });
              }
            } catch {
              // Keep optimistic guest IDs offline
            }
          } else {
            set({ items: [] });
          }
          return;
        }

        // Optimistic update for authenticated customer
        const previousItems = get().items;
        if (currentlySaved) {
          set({ items: previousItems.filter((i) => i.productId !== productId) });
          try {
            await wishlistControllerRemoveProduct(productId);
          } catch {
            set({ items: previousItems });
          }
        } else {
          // Optimistically add placeholder so the heart turns active immediately
          const optimisticItem = {
            id: `optimistic-${productId}`,
            productId,
            createdAt: new Date().toISOString(),
          } as unknown as WishlistItemResponseDto;
          set({
            items: [optimisticItem, ...previousItems.filter((i) => i.productId !== productId)],
          });
          try {
            const added = await wishlistControllerAddProduct(productId);
            if (added.data && added.data.product) {
              set({
                items: [added.data, ...previousItems.filter((i) => i.productId !== productId)],
              });
            }
          } catch {
            set({ items: previousItems });
          }
        }
      },

      refreshWishlist: async () => {
        set({ isLoading: true });
        try {
          if (useAuthStore.getState().isAuthenticated) {
            const res = await wishlistControllerGetWishlist();
            if (Array.isArray(res.data)) {
              set({ items: res.data });
            }
          } else {
            const ids = get().guestProductIds;
            if (ids.length === 0) {
              set({ items: [] });
            } else {
              const res = await wishlistControllerGetGuestWishlistItems({ productIds: ids });
              if (Array.isArray(res.data)) {
                set({ items: res.data });
              }
            }
          }
        } catch {
          // Keep existing wishlist items when offline or request fails
        } finally {
          set({ isLoading: false });
        }
      },

      syncGuestToServer: async () => {
        if (!useAuthStore.getState().isAuthenticated) return;
        try {
          const guestIds = get().guestProductIds;
          if (guestIds.length > 0) {
            const res = await wishlistControllerSyncWishlist({ productIds: guestIds });
            if (Array.isArray(res.data)) {
              set({ items: res.data, guestProductIds: [] });
            }
          } else {
            const res = await wishlistControllerGetWishlist();
            if (Array.isArray(res.data)) {
              set({ items: res.data });
            }
          }
        } catch {
          // Ignore sync failure; next refresh will retry
        }
      },
    }),
    {
      name: 'az-guest-wishlist',
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: (state) => ({
        guestProductIds: state.guestProductIds,
        items: state.items,
      }),
    },
  ),
);

registerPostLoginHook(() => useWishlistStore.getState().syncGuestToServer());
registerPreLogoutHook(() => {
  useWishlistStore.setState({ items: [] });
});

// Hydrate wishlist items once auth session hydration completes
useAuthStore.subscribe((state, prevState) => {
  if (state.isHydrated && !prevState.isHydrated) {
    void useWishlistStore.getState().refreshWishlist();
  }
});

/**
 * Reactive selector hook returning a Set of currently wishlisted product IDs.
 * Subscribes components to both `items` and `guestProductIds` so heart buttons re-render immediately.
 */
export function useWishlistedIds(): Set<string> {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const items = useWishlistStore((s) => s.items);
  const guestProductIds = useWishlistStore((s) => s.guestProductIds);
  return useMemo(
    () => new Set(isAuthenticated ? items.map((i) => i.productId) : guestProductIds),
    [isAuthenticated, items, guestProductIds],
  );
}
