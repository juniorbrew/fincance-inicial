import type { Metadata } from 'next';
import AdminDashboardInteractive from './components/AdminDashboardInteractive';

export const metadata: Metadata = {
  title: 'Admin Dashboard - FinanceOS',
  description: 'Superadmin overview: platform health, users, feature flags, and recent role changes.',
};

export default function AdminDashboardPage() {
  return <AdminDashboardInteractive />;
}
