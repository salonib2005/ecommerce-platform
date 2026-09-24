import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

/**
 * Route-level RBAC: /admin/** requires STAFF or ADMIN.
 * Everything else under the matcher just requires a logged-in session.
 */
export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = req.nextauth.token?.role;

    if (pathname.startsWith('/admin') && role !== 'ADMIN' && role !== 'STAFF') {
      return NextResponse.redirect(new URL('/', req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  },
);

export const config = {
  matcher: ['/admin/:path*', '/checkout/:path*', '/orders/:path*'],
};
