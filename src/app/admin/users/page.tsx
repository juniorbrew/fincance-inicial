import type { Metadata } from 'next';
import AdminUsersInteractive from './components/AdminUsersInteractive';

export const metadata: Metadata = {
  title: 'User Management - FinanceOS Admin',
  description: 'Manage platform users and roles.',
};

export default function AdminUsersPage() {
  return <AdminUsersInteractive />;
}
