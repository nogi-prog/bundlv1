import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { Header } from '@/components/Header';
import { BecomeSellerForm } from './BecomeSellerForm';
import { Store } from '@/components/Icons';

export default async function BecomeSellerPage() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role === 'SELLER' || user.role === 'ADMIN') redirect('/seller');

  return (
    <>
      <Header activeView="other" />
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 shadow-pop mb-4">
            <Store className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">הפוך למוכר</h1>
          <p className="text-sm text-slate-500 mt-2">
            פתח קבוצות קנייה ומכור ישירות לצרכנים במחיר סיטונאי
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-card p-6">
          <BecomeSellerForm />
        </div>
      </main>
    </>
  );
}
