import { Link } from "react-router-dom";
import { Container, AvatarUploader, ProfileForm, DeveloperCard, LogoutBtn } from "../components";
import { useAuthStatus } from "../hooks/useAuthStatus";

const card = "bg-white border border-slate-200 rounded-xl shadow-sm";
const quickLink =
  "flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors";

// Account settings (route is wrapped in AuthGuard, so `user` is set).
const AccountPage = () => {
  const { user } = useAuthStatus();
  if (!user) return null;

  return (
    <Container className="max-w-2xl flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-slate-900">Account</h1>

      <section className={`${card} p-6 flex flex-col sm:flex-row gap-6 sm:items-center`}>
        <AvatarUploader user={user} />
        <div className="flex-1 min-w-0 flex flex-col gap-3 text-center sm:text-left">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 truncate">{user.name}</h2>
            <p className="text-sm text-slate-500 truncate">{user.email}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Link to={`/u/${user.id}`} className={quickLink}>
              <i className="ri-user-line"></i> View public profile
            </Link>
            <Link to="/all-posts" className={quickLink}>
              <i className="ri-file-list-3-line"></i> Your posts
            </Link>
          </div>
        </div>
      </section>

      <section className={`${card} p-6`}>
        <h2 className="text-base font-semibold text-slate-900 mb-4">Profile</h2>
        <ProfileForm user={user} />
      </section>

      <section className={`${card} p-6 flex items-center justify-between gap-4`}>
        <div>
          <h2 className="text-base font-semibold text-slate-900">Sign out</h2>
          <p className="text-sm text-slate-500">End your session on this device.</p>
        </div>
        <LogoutBtn />
      </section>

      <DeveloperCard />
    </Container>
  );
};

export default AccountPage;
