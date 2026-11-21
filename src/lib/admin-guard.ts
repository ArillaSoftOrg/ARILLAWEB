import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { getAdminSecret } from '@/lib/admin-secret';

/**
 * Server actions are public POST endpoints, so every admin-only action must call this first.
 * Throws when the admin-auth cookie is missing, expired or tampered with.
 */
export async function assertAdmin(): Promise<void> {
  const token = (await cookies()).get('admin-auth')?.value;
  if (!token) throw new Error('Unauthorized');
  await jwtVerify(token, getAdminSecret());
}
