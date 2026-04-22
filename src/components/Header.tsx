import Link from 'next/link';
import { Suspense } from 'react';
import { currentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { logout } from '@/app/actions/auth';
import { Bell, User as UserIcon, LogOut, Store, TrendUp } from './Icons';
import { SearchInput } from './SearchInput';
import { NotificationBell } from './NotificationBell';

export async function Header({ activeView }: { activeView: 'home' | 'my-groups' | 'seller' | 'other' }) {
  const user = await currentUser();
  if (!user) return null; // login page handles its own layout

  const isSeller = user.role === 'SELLER' || user.role === 'ADMIN';

  const unread = await prisma.notification.count({ where: { userId: user.id, read: false } });
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href={isSeller ? '/seller' : '/'} className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center shadow-pop">
              <span className="text-white font-black text-lg">B</span>
            </div>
            <span className="font-extrabold text-xl tracking-tight">Bundl</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {isSeller ? (
              <>
                <NavItem href="/seller" active={activeView === 'seller'}>לוח בקרה</NavItem>
                {user.role === 'ADMIN' && (
                  <NavItem href="/admin/sellers" active={false}>מוכרים</NavItem>
                )}
              </>
            ) : (
              <>
                <NavItem href="/" active={activeView === 'home'}>גלה</NavItem>
                <NavItem href="/my-groups" active={activeView === 'my-groups'}>הקבוצות שלי</NavItem>
              </>
            )}
          </nav>
        </div>

        {!isSeller && (
          <Suspense fallback={<div className="hidden sm:flex flex-1 max-w-md mx-4" />}>
            <SearchInput />
          </Suspense>
        )}

        <div className="flex items-center gap-1">
          <NotificationBell
            unread={unread}
            items={notifications.map((n) => ({
              id: n.id, title: n.title, body: n.body, kind: n.kind,
              time: n.createdAt.toISOString(),
            }))}
          />
          <div className="relative group">
            <button className="p-2.5 rounded-xl hover:bg-slate-100 transition inline-flex items-center gap-2">
              {isSeller ? <Store className="w-5 h-5 text-slate-700" /> : <UserIcon className="w-5 h-5 text-slate-700" />}
              <span className="hidden sm:inline text-sm font-medium text-slate-700">{user.name}</span>
            </button>
            <div className="absolute top-full left-0 mt-1 w-56 bg-white rounded-xl shadow-pop border border-slate-100 p-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition">
              <div className="px-3 py-2 border-b border-slate-100">
                <div className="text-sm font-semibold">{user.name}</div>
                <div className="text-xs text-slate-500 truncate">{user.email}</div>
              </div>
              {!isSeller && (
                <Link
                  href="/become-seller"
                  className="w-full text-right px-3 py-2 text-sm rounded-lg hover:bg-slate-50 flex items-center gap-2 text-brand-600 font-medium"
                >
                  <TrendUp className="w-4 h-4" /> הפוך למוכר
                </Link>
              )}
              <form action={logout}>
                <button type="submit" className="w-full text-right px-3 py-2 text-sm rounded-lg hover:bg-slate-50 inline-flex items-center gap-2 text-slate-700">
                  <LogOut className="w-4 h-4" /> החלף משתמש
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {!isSeller && (
        <div className="md:hidden border-t border-slate-100">
          <nav className="flex items-center gap-1 px-4 py-2">
            <NavItem href="/" active={activeView === 'home'}>גלה</NavItem>
            <NavItem href="/my-groups" active={activeView === 'my-groups'}>הקבוצות שלי</NavItem>
          </nav>
        </div>
      )}
    </header>
  );
}

function NavItem({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={
        'px-3 py-2 rounded-lg text-sm font-medium transition ' +
        (active ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50')
      }
    >
      {children}
    </Link>
  );
}
