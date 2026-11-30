import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { User } from '../../types';

interface GoogleSignInButtonProps {
  onSuccess?: (user?: User) => void;
  onError?: (err: string) => void;
}

declare global {
  interface Window {
    google?: any;
  }
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSuccess,
  onError,
}) => {
  const { googleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const isEnvValid =
    Boolean(envClientId) &&
    !envClientId.includes('sampleid') &&
    envClientId.includes('.apps.googleusercontent.com');
  const [clientId, setClientId] = useState<string>(isEnvValid ? envClientId : '');
  const [configured, setConfigured] = useState<boolean>(isEnvValid);
  const [gsiReady, setGsiReady] = useState<boolean>(false);
  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    if (isEnvValid) return;
    fetch('/api/auth/google-config')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.configured && data.clientId) {
          setClientId(data.clientId);
          setConfigured(true);
        }
      })
      .catch(() => {});
  }, [isEnvValid]);

  const handleCredentialResponse = async (response: any) => {
    if (!response || !response.credential) {
      onErrorRef.current?.('Google did not return an authentication credential.');
      return;
    }

    setLoading(true);
    try {
      const res = await googleLogin(response.credential);
      if (res.success) {
        onSuccessRef.current?.(res.user);
      } else {
        onErrorRef.current?.(res.message || 'Google sign-in verification failed.');
      }
    } catch (err: any) {
      onErrorRef.current?.(err.message || 'Error communicating with authentication server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!configured || !clientId) return;

    let cancelled = false;
    let attempts = 0;

    const initGsi = () => {
      if (cancelled) return;
      if (window.google?.accounts?.id && buttonContainerRef.current) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        buttonContainerRef.current.innerHTML = '';
        const containerWidth = Math.min(buttonContainerRef.current.offsetWidth || 340, 400);
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          width: containerWidth,
        });
        setGsiReady(true);
        return true;
      }
      return false;
    };

    if (!initGsi()) {
      const interval = setInterval(() => {
        attempts += 1;
        if (initGsi() || attempts > 30) {
          clearInterval(interval);
        }
      }, 200);
      return () => {
        cancelled = true;
        clearInterval(interval);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [configured, clientId]);

  if (!configured || !clientId) {
    return (
      <button
        type="button"
        onClick={() =>
          onError?.(
            'Google OAuth Client ID is not configured yet. Please set VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID in your environment variables.'
          )
        }
        className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-sm font-semibold text-neutral-800 transition-colors"
      >
        <span>Continue with Google</span>
      </button>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div
        ref={buttonContainerRef}
        className={`w-full flex justify-center min-h-[44px] ${loading ? 'opacity-60 pointer-events-none' : ''}`}
      />
      {!gsiReady && (
        <div className="text-center text-xs text-neutral-400">
          Loading Google Sign-In...
        </div>
      )}
      {loading && (
        <div className="text-center text-xs font-semibold text-[#D62828]">
          Verifying Google account...
        </div>
      )}
    </div>
  );
};
