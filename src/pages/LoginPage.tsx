import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/store';
import { AuthService } from '@/services';
import { GoogleIcon } from '@/components/shared/GoogleIcon';
import { AuthCheckingScreen } from '@/components/shared/AuthCheckingScreen';

export function LoginPage() {
  const { state, dispatch } = useApp();
  const [error, setError] = useState('');

  useEffect(() => {
    void AuthService.finishGoogleRedirect().then((message) => { if (message) setError(message); });
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setError('');
      await AuthService.signInWithGoogle();
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Failed to authenticate with Google');
    }
  };

  if (state.authChecking) return <AuthCheckingScreen />;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="px-4 py-4">
        <button
          onClick={() => dispatch({ type: 'SET_VIEW', payload: 'landing' })}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4">
              <img src="/logo/Logo favicon.png" alt="Menuzo Logo" className="w-16 h-16" />
            </div>
            <h1 className="text-2xl font-bold mb-1">
              Welcome back
            </h1>
            <p className="text-sm text-muted-foreground">
              Sign in to manage your menu
            </p>
          </div>

          {/* Social Login */}
          <div className="grid gap-3">
            <Button className="w-full h-11" onClick={handleGoogleLogin} type="button">
              <GoogleIcon className="w-4 h-4 mr-2" />
              Continue with Google
            </Button>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              {error}
            </div>
          )}

          {/* Everyone signs in with Google. Older email accounts with the same address
              are linked to their Google sign-in by Supabase, so they keep their shop. */}
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Signed up with email before? Continue with Google using that same email address.
          </p>

          {/* Sign Up Link */}
          <p className="text-center text-sm text-muted-foreground mt-6">
            Don't have an account?{' '}
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_VIEW', payload: 'signup' })}
              className="text-primary hover:underline"
            >
              Sign up
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
