import { getSupabase } from '@/lib/supabase-lazy';
import type { Database } from '@/types/supabase';
import { analyticsDates } from '@/lib/shopAnalytics';

type ShopInsert = Database['public']['Tables']['shops']['Insert'];
type ShopUpdate = Database['public']['Tables']['shops']['Update'];

export const RestaurantService = {
  async createRestaurant(userId: string, name: string, email: string, username: string) {
    const supabase = await getSupabase();
    // Recreate the owner's profile if it was deleted, or the insert fails on shops_user_id_fkey.
    const { error: profileError } = await supabase.rpc('ensure_my_profile');
    if (profileError) throw profileError;

    const payload: ShopInsert = {
      user_id: userId,
      name,
      email,
      username,
      is_open: true,
      category_order: [],
      // Menuzo brand theme: dark page, orange highlights.
      theme: { primary: '#090A0C', secondary: '#1C1E22', accent: '#FB8500', qrStyle: 'brand' }
    };
    
    const { data, error } = await supabase
      .from('shops')
      .insert(payload)
      .select()
      .single();
      
    if (error) throw error;
    return data;
  },

  async getRestaurantByUserId(userId: string) {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('shops')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle(); // maybeSingle instead of single so it doesn't throw if not found
      
    if (error) throw error;
    if (!data) return null;
    const menuUrl = await this.getShopMenuUrl(data.id);
    return { ...data, ...menuUrl };
  },

  async getShopMenuUrl(shopId: string) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('get_shop_menu_url', { p_shop_id: shopId });
    if (error && error.code !== 'PGRST202' && error.code !== '42883') throw error;
    return data;
  },

  async getRestaurantByUsername(username: string) {
    const supabase = await getSupabase();
    const canonical = await supabase.rpc('resolve_menu_shop_url', { p_slug: username.toLowerCase() });
    if (!canonical.error) return canonical.data || null;
    if (canonical.error.code !== 'PGRST202' && canonical.error.code !== '42883') throw canonical.error;
    // Compatibility while the URL history migration is being deployed.
    const resolved = await supabase.rpc('resolve_menu_shop', { p_slug: username.toLowerCase() });
    if (!resolved.error) return resolved.data?.[0] || null;
    // Keep permanent links working while the new migration is being deployed.
    // Avoid ambiguous shop-name matching when resolving a saved link.
    if (resolved.error.code !== 'PGRST202' && resolved.error.code !== '42883') throw resolved.error;
    const { data, error } = await supabase
      .from('shops')
      .select('*')
      .eq('username', username.toLowerCase())
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async updateRestaurant(shopId: string, updates: ShopUpdate) {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('shops')
      .update(updates)
      .eq('id', shopId)
      .select()
      .single();
      
    if (error) throw error;
    return data;
  },

  async getShopDailyStats(shopId: string) {
    const supabase = await getSupabase();
    const dates = analyticsDates('month');

    const { data, error } = await supabase
      .from('shop_daily_stats')
      .select('*')
      .eq('shop_id', shopId)
      .gte('date', dates[0])
      .lte('date', dates[dates.length - 1])
      .order('date', { ascending: true });

    if (error) throw error;
    return data;
  }
};
