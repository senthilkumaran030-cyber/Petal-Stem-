import React from 'react';
import { redirect } from 'next/navigation';
import { getStaffSession } from '@/lib/auth';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getStaffSession();
  if (!session) {
    redirect('/admin/login');
  }

  return <AdminDashboardClient />;
}
