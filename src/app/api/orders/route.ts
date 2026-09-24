import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { errorResponse } from '@/lib/rbac';
import { listOrdersForUser } from '@/lib/services/order-service';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    const orders = await listOrdersForUser(session.user.id);
    return NextResponse.json({ orders });
  } catch (error) {
    return errorResponse(error);
  }
}
