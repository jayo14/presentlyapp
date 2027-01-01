const APP_ROUTES = /^\/(dashboard|login|register|forgot-password|reset-password|otp-verification|auth|email-verification|verify-email|check-in|accept-invite|billing|onboarding|unauthorized|blog)(\/|$)/;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404 || pathname.startsWith('/api')) return response;

    if (APP_ROUTES.test(pathname)) {
      const shell = await env.ASSETS.fetch(new Request(new URL('/app', request.url), request));
      if (pathname.startsWith('/blog')) return shell;
      const headers = new Headers(shell.headers);
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(shell.body, { status: shell.status, headers });
    }

    const notFound = await env.ASSETS.fetch(new Request(new URL('/404', request.url), request));
    return new Response(notFound.body, { status: 404, headers: notFound.headers });
  }
};
