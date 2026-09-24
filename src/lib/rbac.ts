import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';

export type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';

/** Role hierarchy: higher roles inherit permissions of lower ones. */
const ROLE_RANK: Record<Role, number> = { CUSTOMER: 0, STAFF: 1, ADMIN: 2 };

export function hasRole(userRole: Role, required: Role): boolean {
  return ROLE_RANK[userRole] >= ROLE_RANK[required];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Guards an API route handler, requiring an authenticated session and (optionally)
 * a minimum role. Throws ApiError which route handlers translate into HTTP responses.
 */
export async function requireAuth(minRole?: Role) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new ApiError(401, 'Authentication required');
  }
  if (minRole && !hasRole(session.user.role as Role, minRole)) {
    throw new ApiError(403, 'Insufficient permissions');
  }
  return session;
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
