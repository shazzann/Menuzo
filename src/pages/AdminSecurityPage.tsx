import { getShopMenuSlug, getShopMenuUrl } from '@/lib/shopUrls';
import { ArrowLeft, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useApp } from '@/store';

export function AdminSecurityPage() {
  const { state, dispatch } = useApp();
  const { shop, user } = state;
  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => dispatch({ type: 'SET_VIEW', payload: 'admin-settings' })}
              className="text-muted-foreground hover:text-foreground -ml-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-semibold text-lg">Security Settings</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6 space-y-6">
        <div className="space-y-4">
          <h3 className="font-semibold text-sm">Account Information</h3>
          <div className="space-y-2">
            <Label className="text-xs">Current Menu URL</Label>
            <div className="flex items-center gap-2">
              <Input 
                type="text" 
                value={getShopMenuSlug(shop)}
                disabled
                className="flex-1 bg-muted text-muted-foreground opacity-100"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Your menu is available at: {getShopMenuUrl(shop, window.location.origin)}
            </p>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Account Email</Label>
            <Input 
              type="email" 
              value={user?.email || 'No email available'} 
              disabled 
              className="bg-muted text-muted-foreground opacity-100"
            />
            <p className="text-xs text-muted-foreground">
              This is the email address used to log into Menuzo. It cannot be changed.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-sm">Password & Security</h3>
          {/* Menuzo has no passwords: everyone signs in with Google. */}
          <a
            href="https://myaccount.google.com/security"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="text-left">
              <p className="font-medium text-sm">Signed in with Google</p>
              <p className="text-xs text-muted-foreground">Change your password and turn on 2-Step Verification in your Google Account.</p>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
}
