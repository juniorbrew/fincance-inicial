import type { Metadata } from 'next';
import ProfileInteractive from './components/ProfileInteractive';

export const metadata: Metadata = {
  title: 'Perfil - FinanceOS',
  description: 'Gerencie suas informações pessoais, senha, moeda preferida e configurações da conta.',
};

export default function ProfilePage() {
  return <ProfileInteractive />;
}
