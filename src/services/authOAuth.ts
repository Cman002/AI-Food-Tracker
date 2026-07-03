import type { SupabaseClient } from '@supabase/supabase-js';

/** Complete an OAuth redirect URL from Google sign-in (hash tokens or PKCE code). */
export async function completeOAuthRedirect(
  supabase: SupabaseClient,
  redirectUrl: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const url = new URL(redirectUrl);
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');

    if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    }

    const code = url.searchParams.get('code');
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    }

    const oauthError =
      url.searchParams.get('error_description') ??
      url.searchParams.get('error') ??
      hashParams.get('error_description') ??
      hashParams.get('error');
    if (oauthError) return { ok: false, message: oauthError };

    return {
      ok: false,
      message:
        'Sign-in did not finish. Add snapcal://** to Supabase → Authentication → Redirect URLs.',
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Could not parse sign-in redirect.';
    return { ok: false, message: msg };
  }
}
