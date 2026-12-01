import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useAdminRole } from '@/hooks/useAdminRole';
import { Loader2 } from 'lucide-react';
import { AdminLogin, AdminNoAccess } from '@/screens/admin/AdminLogin';
import { lockAdmin, useAdminUnlockedUserId } from '@/lib/adminUnlock';

/** Mounted AdminRoutes; the panel locks when the last one goes. */
let mounted = 0;

/**
 * The admin panel is only reached by typing /admin in the browser (the app
 * links to it nowhere), and always asks for a login first — also when someone
 * is already logged in (see `adminUnlock`). After that login: the panel for
 * an admin, an error for any other account. Admin RPCs and RLS check the role
 * again server-side.
 */
export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const unlockedUserId = useAdminUnlockedUserId();
  const unlocked = !!user && unlockedUserId === user.id;
  const { isAdmin, isLoading: roleLoading } = useAdminRole();

  // Leaving /admin locks it again. Deferred, so React's StrictMode
  // unmount/remount in development does not lock a fresh login.
  useEffect(() => {
    mounted += 1;
    return () => {
      mounted -= 1;
      setTimeout(() => { if (mounted === 0) lockAdmin(); }, 0);
    };
  }, []);

  if (authLoading || (unlocked && roleLoading)) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!unlocked) return <AdminLogin />;
  if (!isAdmin) return <AdminNoAccess />;

  return <>{children}</>;
}
