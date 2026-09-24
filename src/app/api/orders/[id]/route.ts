import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { errorResponse } from '@/lib/rbac';
import { getOrderById } from '@/lib/services/order-service';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    const order = await getOrderById(params.id, session.user.id, session.user.role === 'ADMIN');
    return NextResponse.json({ order });
  } catch (error) {
    return errorResponse(error);
  }
}
