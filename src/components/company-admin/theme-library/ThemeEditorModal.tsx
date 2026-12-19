import React, { useState } from 'react';
import { 
  X, RotateCcw, Undo2, Redo2, Smartphone, Monitor, LayoutGrid, Plus, Check, AlertTriangle, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AdminTheme, PreviewMode } from './types';
import { SharedThemePreview } from './SharedThemePreview';
import { ThemeTierBadge } from './ThemeTierBadge';
import { THEME_PLAN_TIERS, themeTierDescription, themeTierLabel } from '@/lib/theme-tiers';

/** A shop an Enterprise theme can be assigned to. */
export interface AssignableShop {
  id: string;
  name: string;
  username: string | null;
  plan: string;
}

interface ThemeEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Resolves true once saved; the editor stays open with the draft if saving fails. */
  onSave: (theme: AdminTheme) => Promise<boolean>;
  initialTheme?: AdminTheme | null;
  mode: 'create' | 'edit';
  /** Shops an Enterprise theme can be assigned to; null while they load. */
  shops: AssignableShop[] | null;
}

const defaultTheme: AdminTheme = {
  id: '',
  name: '',
  tagline: '',
  categories: ['Restaurant'],
  primary: '#090A0C',
  secondary: '#1C1E22',
  accent: '#FB8500',
  planTier: 'free',
  shopIds: [],
  downloads: 0,
};

function ThemeEditorModalContent({
  onClose,
  onSave,
  initialTheme,
  mode,
  shops,
}: ThemeEditorModalProps) {
  const [draft, setDraft] = useState<AdminTheme>(() => (initialTheme ? { ...initialTheme } : { ...defaultTheme }));
  const [catInput, setCatInput] = useState('');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('mobile');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shopQuery, setShopQuery] = useState('');
  const [openedShopIds] = useState(() => new Set(initialTheme?.shopIds || []));

  // Undo / Redo history
  const [history, setHistory] = useState<AdminTheme[]>(() => [initialTheme ? { ...initialTheme } : { ...defaultTheme }]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const pushHistory = (newDraft: AdminTheme) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, newDraft]);
    setHistoryIndex(updatedHistory.length);
    setDraft(newDraft);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setDraft(history[prevIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setDraft(history[nextIndex]);
    }
  };

  const handleReset = () => {
    const original = initialTheme ? { ...initialTheme } : { ...defaultTheme };
    pushHistory(original);
  };

  const hasUnsavedChanges = () => {
    const reference = initialTheme || defaultTheme;
    return (
      draft.name !== reference.name ||
      (draft.tagline || '') !== (reference.tagline || '') ||
      draft.primary !== reference.primary ||
      draft.secondary !== reference.secondary ||
      draft.accent !== reference.accent ||
      draft.planTier !== reference.planTier ||
      [...draft.shopIds].sort().join() !== [...reference.shopIds].sort().join() ||
      JSON.stringify(draft.categories) !== JSON.stringify(reference.categories)
    );
  };

  const handleAttemptClose = () => {
    if (hasUnsavedChanges()) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  const handleAddCategory = () => {
    if (catInput.trim() && !draft.categories.includes(catInput.trim())) {
      pushHistory({
        ...draft,
        categories: [...draft.categories, catInput.trim()],
      });
      setCatInput('');
    }
  };

  const handleRemoveCategory = (cat: string) => {
    pushHistory({
      ...draft,
      categories: draft.categories.filter((c) => c !== cat),
    });
  };

  const handleColorChange = (key: 'primary' | 'secondary' | 'accent', val: string) => {
    pushHistory({
      ...draft,
      [key]: val,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim() || saving) return;

    const themeToSave: AdminTheme = {
      ...draft,
      name: draft.name.trim(),
      tagline: (draft.tagline || '').trim(),
    };

    setSaving(true);
    try {
      if (await onSave(themeToSave)) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-5xl rounded-3xl shadow-2xl border border-border/70 overflow-hidden flex flex-col max-h-[92vh] relative">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-muted/20">
          <div className="flex items-center gap-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              {mode === 'create' ? 'Create New Theme' : `Edit Theme: ${draft.name}`}
            </h2>
            <ThemeTierBadge tier={draft.planTier} />
          </div>

          {/* History Controls & Close */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 transition-colors"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 transition-colors"
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Reset changes"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-border/60 mx-1" />
            <button
              type="button"
              onClick={handleAttemptClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Split Form + Live Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border/60">
          {/* Left Column: Theme Configuration Form (5 cols) */}
          <form onSubmit={handleSubmit} className="lg:col-span-5 p-5 sm:p-6 space-y-5">
            {/* Theme Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Theme Name *
              </label>
              <Input
                placeholder="e.g. Midnight Ember"
                value={draft.name}
                onChange={(e) => pushHistory({ ...draft, name: e.target.value })}
                required
                maxLength={60}
                className="bg-muted/30 border-border/60"
              />
            </div>

            {/* Tagline shown on shop owners' theme cards */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Tagline
              </label>
              <Input
                placeholder="e.g. Warm, bold, and energetic."
                value={draft.tagline || ''}
                onChange={(e) => pushHistory({ ...draft, tagline: e.target.value })}
                maxLength={120}
                className="bg-muted/30 border-border/60"
              />
            </div>

            {/* Theme plan: Free / Plus / Enterprise */}
            <div className="p-3.5 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-foreground uppercase tracking-wider">Theme Plan</span>
                <div role="radiogroup" aria-label="Theme plan" className="flex items-center p-1 rounded-xl bg-card border border-border/60 text-xs shrink-0">
                  {THEME_PLAN_TIERS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      role="radio"
                      aria-checked={draft.planTier === tier}
                      onClick={() => pushHistory({ ...draft, planTier: tier })}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                        draft.planTier !== tier
                          ? 'text-muted-foreground hover:text-foreground'
                          : tier === 'plus'
                            ? 'bg-amber-500 text-amber-950 shadow-xs'
                            : tier === 'enterprise'
                              ? 'bg-violet-600 text-white shadow-xs'
                              : 'bg-muted text-foreground shadow-xs'
                      }`}
                    >
                      {themeTierLabel(tier)}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">{themeTierDescription(draft.planTier)}</p>

              {draft.planTier === 'enterprise' && (
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">Assigned shops</span>
                    <span className="text-[11px] text-muted-foreground">{draft.shopIds.length} selected</span>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      placeholder="Search shops"
                      aria-label="Search shops"
                      value={shopQuery}
                      onChange={(e) => setShopQuery(e.target.value)}
                      className="pl-8 h-8 text-xs bg-card border-border/60"
                    />
                  </div>
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-border/60 bg-card divide-y divide-border/40">
                    {shops === null ? (
                      <p className="p-3 text-xs text-muted-foreground">Loading shops…</p>
                    ) : (
                      (() => {
                        const q = shopQuery.trim().toLowerCase();
                        const list = shops
                          .filter((shop) => !q || shop.name.toLowerCase().includes(q) || (shop.username || '').toLowerCase().includes(q))
                          // Shops assigned when the editor opened come first; rows don't jump while ticking.
                          .sort((a, b) => Number(openedShopIds.has(b.id)) - Number(openedShopIds.has(a.id)) || a.name.localeCompare(b.name));
                        if (list.length === 0) return <p className="p-3 text-xs text-muted-foreground">No shops match.</p>;
                        return list.map((shop) => {
                          const checked = draft.shopIds.includes(shop.id);
                          return (
                            <label key={shop.id} className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-muted/40">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  pushHistory({
                                    ...draft,
                                    shopIds: checked ? draft.shopIds.filter((id) => id !== shop.id) : [...draft.shopIds, shop.id],
                                  })
                                }
                                className="accent-violet-600"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block font-medium text-foreground truncate">{shop.name}</span>
                                {shop.username && <span className="block text-[11px] text-muted-foreground truncate">/{shop.username}</span>}
                              </span>
                              <span className="text-[10px] font-semibold text-muted-foreground shrink-0">{shop.plan}</span>
                            </label>
                          );
                        });
                      })()
                    )}
                  </div>
                  {draft.shopIds.length === 0 && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">No shop can see this theme until you assign one.</p>
                  )}
                </div>
              )}
            </div>

            {/* Categories Tag Manager */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Recommended Categories
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Seafood, Cafe"
                  value={catInput}
                  onChange={(e) => setCatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                  className="bg-muted/30 border-border/60"
                />
                <Button type="button" onClick={handleAddCategory} variant="secondary" size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {draft.categories && draft.categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {draft.categories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-muted text-xs font-medium text-foreground border border-border/50"
                    >
                      {cat}
                      <button
                        type="button"
                        onClick={() => handleRemoveCategory(cat)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Colors Section: Primary, Secondary, Accent */}
            <div className="space-y-3 pt-2 border-t border-border/40">
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider block">
                Color Palette Tokens
              </label>

              {/* Primary Color */}
              <div className="p-3 rounded-xl border border-border/60 bg-muted/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-foreground block">Primary (Background)</span>
                  <span className="text-[11px] text-muted-foreground">Used for page layout (60%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft.primary}
                    onChange={(e) => handleColorChange('primary', e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={draft.primary.toUpperCase()}
                    onChange={(e) => handleColorChange('primary', e.target.value)}
                    className="w-20 font-mono text-xs text-foreground bg-card border border-border/60 rounded-md px-2 py-1 uppercase"
                  />
                </div>
              </div>

              {/* Secondary Color */}
              <div className="p-3 rounded-xl border border-border/60 bg-muted/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-foreground block">Secondary (Surfaces)</span>
                  <span className="text-[11px] text-muted-foreground">Used for cards & containers (30%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft.secondary}
                    onChange={(e) => handleColorChange('secondary', e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={draft.secondary.toUpperCase()}
                    onChange={(e) => handleColorChange('secondary', e.target.value)}
                    className="w-20 font-mono text-xs text-foreground bg-card border border-border/60 rounded-md px-2 py-1 uppercase"
                  />
                </div>
              </div>

              {/* Accent Color */}
              <div className="p-3 rounded-xl border border-border/60 bg-muted/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-foreground block">Accent (Highlights)</span>
                  <span className="text-[11px] text-muted-foreground">Used for buttons & prices (10%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft.accent}
                    onChange={(e) => handleColorChange('accent', e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={draft.accent.toUpperCase()}
                    onChange={(e) => handleColorChange('accent', e.target.value)}
                    className="w-20 font-mono text-xs text-foreground bg-card border border-border/60 rounded-md px-2 py-1 uppercase"
                  />
                </div>
              </div>
            </div>
          </form>

          {/* Right Column: Live Interactive Preview (7 cols) */}
          <div className="lg:col-span-7 p-4 sm:p-5 bg-muted/10 flex flex-col h-full overflow-hidden">
            {/* Preview Mode Switcher */}
            <div className="flex items-center justify-between mb-3 shrink-0">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Live Preview
              </span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-card border border-border/60 shadow-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    previewMode === 'mobile'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    previewMode === 'desktop'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('components')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    previewMode === 'components'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Components
                </button>
              </div>
            </div>

            {/* Real-time Theme Rendering - Clean alignment without dead top space */}
            <div className="flex-1 overflow-y-auto flex items-start justify-center pt-1 pb-2">
              <SharedThemePreview theme={draft} mode={previewMode} />
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-border/60 flex items-center justify-between bg-muted/20">
          <Button type="button" onClick={handleAttemptClose} variant="outline" size="sm">
            Cancel
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!draft.name.trim() || saving}
              className="gap-1.5 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground border-0"
              size="sm"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Saving…' : mode === 'create' ? 'Create Theme' : 'Save Changes'}
            </Button>
          </div>
        </div>

        {/* Unsaved Changes Confirmation Dialog */}
        {showDiscardConfirm && (
          <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-100">
            <div className="bg-card max-w-sm w-full p-5 rounded-2xl border border-border shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground">Discard unsaved changes?</h4>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    You have modified this theme's configuration. Are you sure you want to exit without saving?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDiscardConfirm(false)}
                >
                  Continue Editing
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setShowDiscardConfirm(false);
                    onClose();
                  }}
                >
                  Discard Changes
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ThemeEditorModal(props: ThemeEditorModalProps) {
  if (!props.isOpen) return null;
  return <ThemeEditorModalContent key={props.initialTheme?.id || 'new-theme'} {...props} />;
}
