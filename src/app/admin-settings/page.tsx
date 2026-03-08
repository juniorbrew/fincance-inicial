import type { Metadata } from 'next';
import AdminSettingsInteractive from './components/AdminSettingsInteractive';

export const metadata: Metadata = {
  title: 'Admin Settings - FinanceOS',
  description: 'Configurações administrativas e feature flags por ambiente.',
};

export default function AdminSettingsPage() {
  return <AdminSettingsInteractive />;
}
