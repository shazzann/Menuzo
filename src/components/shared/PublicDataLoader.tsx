import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '@/store';
// Direct imports: the '@/services' barrel would pull every service, and the Supabase
// library with them, into the landing page's first download.
import { RestaurantService } from '@/services/restaurant.service';
import { MenuService } from '@/services/menu.service';
import { isPublicShopView, parseShopRoute } from '@/lib/shopRoutes';
import { formatShop, formatFood } from '@/lib/shopData';

export function PublicDataLoader() {
  const { state, dispatch } = useApp();
  const location = useLocation();
  const route = parseShopRoute(location.pathname);
  const slug = isPublicShopView(state.currentView) && isPublicShopView(route.view) ? route.slug : undefined;
  const version = state.shopLoadVersion;
  const foodId = route.foodId;
  const latestState = useRef(state);
  useEffect(() => { latestState.current = state; }, [state]);
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    const context = `public:${slug}`;
    const cached = latestState.current;
    if (cached.shopDataContext === context && cached.shopDataStatus === 'ready') {
      // A food/detail URL in the same shop only changes the selection. Reloading
      // here cleared filters and unmounted the menu on every round trip.
      if (foodId && cached.selectedFoodItem?.id !== foodId) {
        dispatch({ type: 'SELECT_FOOD_ITEM', payload: cached.foodItems.find(item => item.id === foodId) || null });
      }
      return;
    }
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      dispatch({ type: 'SHOP_LOAD_START', payload: context });
      try {
        const row = await RestaurantService.getRestaurantByUsername(slug);
        if (cancelled) return;
        if (!row) {
          dispatch({ type: 'SHOP_LOAD_ERROR', payload: { context, message: '', notFound: true } });
          return;
        }
        const food = await MenuService.getMenuByShopId(row.id);
        if (cancelled) return;
        dispatch({ type: 'SHOP_LOAD_SUCCESS', payload: { context, shop: formatShop(row, slug), food: formatFood(food || []), selectedFoodId: foodId } });
      } catch {
        if (!cancelled) dispatch({ type: 'SHOP_LOAD_ERROR', payload: { context, message: 'This menu could not be loaded. Please try again.' } });
      }
    });
    return () => { cancelled = true; };
  }, [slug, foodId, version, dispatch]);

  // Visitors only receive customer-visible items from the database, but a signed-in owner
  // (or company admin) can read every item, including those over the plan limit. Drop
  // those too, so the public link always shows what customers see. Sign-in can finish
  // before or after the menu loads, so this runs whenever both are ready.
  const viewerId = state.user?.id;
  const shopId = state.shop.id;
  const publicReady = !!slug && state.shopDataContext === `public:${slug}` && state.shopDataStatus === 'ready';
  useEffect(() => {
    if (!publicReady || !viewerId || !shopId) return;
    let cancelled = false;
    MenuService.getPlanHiddenItemIds(shopId)
      .then(ids => {
        if (cancelled || !ids.length) return;
        const hidden = new Set(ids);
        const items = latestState.current.foodItems;
        if (items.some(item => hidden.has(item.id))) {
          dispatch({ type: 'SET_FOOD_ITEMS', payload: items.filter(item => !hidden.has(item.id)) });
        }
      })
      .catch(() => {
        // Not this shop's owner or an admin: the menu is already the customer view.
      });
    return () => { cancelled = true; };
  }, [publicReady, viewerId, shopId, dispatch]);
  return null;
}
