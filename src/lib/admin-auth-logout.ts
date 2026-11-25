'use server';
import { cookies, draftMode } from 'next/headers';

export async function adminLogout(): Promise<void> {
  (await cookies()).delete('admin-auth');
  (await draftMode()).disable();
}
