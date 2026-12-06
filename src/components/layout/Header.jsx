import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { Logo, Container, Avatar } from "../common";
import { useAuthStatus } from "../../hooks/useAuthStatus";

const linkClass = ({ isActive }) =>
  `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
    isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

// Logout lives on the account page; signed-in users reach it via their avatar.
const Header = () => {
  const { isAuthenticated, user } = useAuthStatus();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const navItems = [
    { name: "Home", url: "/", icon: "ri-home-4-line", isActive: true },
    { name: "Login", url: "/login", icon: "ri-login-box-line", isActive: !isAuthenticated },
    { name: "Signup", url: "/signup", icon: "ri-user-add-line", isActive: !isAuthenticated },
    { name: "All Posts", url: "/all-posts", icon: "ri-gallery-view-2", isActive: isAuthenticated },
    { name: "Add Post", url: "/add-post", icon: "ri-sticky-note-add-line", isActive: isAuthenticated },
    { name: "Saved", url: "/saved", icon: "ri-bookmark-line", isActive: isAuthenticated },
  ].filter((item) => item.isActive);

  const renderLinks = (onClick) =>
    navItems.map((item) => (
      <li key={item.url}>
        <NavLink to={item.url} end={item.url === "/"} className={linkClass} onClick={onClick}>
          <i className={item.icon}></i>
          {item.name}
        </NavLink>
      </li>
    ));

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-slate-200">
      <Container>
        <nav className="w-full flex items-center justify-between py-2.5">
          <Link to="/" className="flex items-center gap-2" onClick={close}>
            <Logo />
            <span className="font-semibold text-slate-900 hidden sm:inline">Lafz Diary</span>
          </Link>

          <div className="flex items-center gap-1">
            {/* desktop nav */}
            <ul className="hidden md:flex items-center gap-1">{renderLinks()}</ul>

            {isAuthenticated && (
              <NavLink
                to="/account"
                onClick={close}
                title="Account"
                aria-label="Account"
                className={({ isActive }) =>
                  `ml-1 rounded-full transition-shadow hover:ring-2 hover:ring-indigo-200 ${isActive ? "ring-2 ring-indigo-500" : ""}`
                }
              >
                <Avatar src={user?.avatar} name={user?.name} size="sm" />
              </NavLink>
            )}

            {/* mobile toggle */}
            <button
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              <i className={open ? "ri-close-line text-xl" : "ri-menu-3-line text-xl"}></i>
            </button>
          </div>
        </nav>

        {/* mobile menu */}
        {open && <ul className="md:hidden flex flex-col gap-1 pb-4">{renderLinks(close)}</ul>}
      </Container>
    </header>
  );
};

export default Header;
