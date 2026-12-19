import { supabase } from '@/lib/supabase';
import type { Database, ShopThemeRow } from '@/types/supabase';

type ThemeInsert = Database['public']['Tables']['shop_themes']['Insert'];
type ThemeUpdate = Database['public']['Tables']['shop_themes']['Update'];

export function themeSlug(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'theme';
  // A short suffix keeps slugs unique when two themes share a name.
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

// The theme directory shared by the company Theme Library and shop owners' theme picker.
export const ThemeService = {
  async listThemes(): Promise<ShopThemeRow[]> {
    const { data, error } = await supabase
      .from('shop_themes')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  // Company admins only: how many shops use each theme.
  async getThemeUsage(): Promise<Map<string, number>> {
    const { data, error } = await supabase.rpc('admin_shop_theme_usage');
    if (error) throw error;
    return new Map((data || []).map(row => [row.theme_id, Number(row.shop_count)]));
  },

  async createTheme(theme: ThemeInsert): Promise<ShopThemeRow> {
    const { data, error } = await supabase.from('shop_themes').insert(theme).select().single();
    if (error) throw error;
    return data;
  },

  async updateTheme(id: string, updates: ThemeUpdate): Promise<ShopThemeRow> {
    const { data, error } = await supabase.from('shop_themes').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  // Company admins see every Enterprise theme assignment; owners only their own shops'.
  async listAssignments(): Promise<Map<string, string[]>> {
    const { data, error } = await supabase.from('shop_theme_assignments').select('theme_id, shop_id');
    if (error) throw error;
    const byTheme = new Map<string, string[]>();
    for (const row of data || []) byTheme.set(row.theme_id, [...(byTheme.get(row.theme_id) || []), row.shop_id]);
    return byTheme;
  },

  // Makes the theme's assigned shops exactly shopIds.
  async setAssignments(themeId: string, shopIds: string[]): Promise<void> {
    const { data, error } = await supabase.from('shop_theme_assignments').select('shop_id').eq('theme_id', themeId);
    if (error) throw error;
    const current = new Set((data || []).map(row => row.shop_id));
    const wanted = new Set(shopIds);
    const removed = [...current].filter(id => !wanted.has(id));
    const added = [...wanted].filter(id => !current.has(id));
    if (removed.length) {
      const { error: deleteError } = await supabase.from('shop_theme_assignments')
        .delete().eq('theme_id', themeId).in('shop_id', removed);
      if (deleteError) throw deleteError;
    }
    if (added.length) {
      const { error: insertError } = await supabase.from('shop_theme_assignments')
        .insert(added.map(shop_id => ({ theme_id: themeId, shop_id })));
      if (insertError) throw insertError;
    }
  },

  async deleteTheme(id: string): Promise<void> {
    const { error } = await supabase.from('shop_themes').delete().eq('id', id);
    if (error) throw error;
  },
};
