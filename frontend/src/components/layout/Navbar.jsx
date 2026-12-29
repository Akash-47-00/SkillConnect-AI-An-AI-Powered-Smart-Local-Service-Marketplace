import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { notificationService } from "../../services/notificationService.js";
import { getHomePath } from "../common/ProtectedRoute.jsx";
import { Avatar, Button } from "../ui/index.js";

function navLinkClass({ isActive }) {
  return `site-nav__link${isActive ? " site-nav__link--active" : ""}`;
}

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const [menu, setMenu] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const navRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setMenu(null), [location.pathname]);

  useEffect(() => {
    if (!user || loading) {
      setUnreadCount(0);
      return undefined;
    }
    let active = true;
    const updateUnread = async () => {
      try {
        const data = await notificationService.list({ limit: 1 });
        if (active) setUnreadCount(Number(data?.unread_count) || 0);
      } catch {
        if (active) setUnreadCount(0);
      }
    };
    updateUnread();
    const timer = window.setInterval(updateUnread, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user, loading]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menu && navRef.current && !navRef.current.contains(event.target)) setMenu(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menu]);

  async function handleLogout() {
    setMenu(null);
    try {
      await logout();
    } catch {
      // AuthContext clears the local session even when the API call fails.
    }
    navigate("/", { replace: true });
  }

  const homePath = user ? getHomePath(user.role) : "/";

  return (
    <header className="site-header" ref={navRef}>
      <div className="site-header__bar container">
        <Link className="site-brand" to="/" aria-label="SkillConnect home">
          <span className="site-brand__mark" aria-hidden="true">S</span>
          <span className="site-brand__name">SkillConnect<span>AI</span></span>
        </Link>

        <nav className="site-nav site-nav--desktop" aria-label="Main navigation">
          <NavLink to="/services" className={navLinkClass}>Browse Services</NavLink>
          <NavLink to="/assistant" className={navLinkClass}>AI Assistant</NavLink>
        </nav>

        <div className="site-header__actions site-header__actions--desktop">
          {!loading && !user && <>
            <Link className="site-login-link" to="/login">Log in</Link>
            <Button size="sm" onClick={() => navigate("/register")}>Join</Button>
          </>}
          {user && <>
            <Link className="site-bell" to="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>
              <Bell size={20} aria-hidden="true" />
              {unreadCount > 0 && <span className="site-bell__badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </Link>
            <button
              className="site-profile-toggle"
              type="button"
              aria-expanded={menu === "profile"}
              aria-haspopup="menu"
              onClick={() => setMenu(menu === "profile" ? null : "profile")}
            >
              <Avatar name={user.full_name} size="sm" />
              <span className="site-profile-toggle__name">{user.full_name}</span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            {menu === "profile" && <div className="site-dropdown" role="menu">
              <Link role="menuitem" to={homePath}>Dashboard</Link>
              <Link role="menuitem" to="/profile">Profile</Link>
              <button role="menuitem" type="button" onClick={handleLogout}>Log out</button>
            </div>}
          </>}
        </div>

        <button
          type="button"
          className="site-menu-toggle"
          aria-label={menu === "mobile" ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menu === "mobile"}
          aria-controls="mobile-navigation"
          onClick={() => setMenu(menu === "mobile" ? null : "mobile")}
        >
          {menu === "mobile" ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {menu === "mobile" && <nav id="mobile-navigation" className="site-mobile-menu" aria-label="Mobile navigation">
        <NavLink to="/services" className={navLinkClass}>Browse Services</NavLink>
        <NavLink to="/assistant" className={navLinkClass}>AI Assistant</NavLink>
        {!loading && !user && <>
          <Link className="site-mobile-menu__link" to="/login">Log in</Link>
          <Button fullWidth onClick={() => navigate("/register")}>Join</Button>
        </>}
        {user && <>
          <Link className="site-mobile-menu__link" to="/notifications">Notifications{unreadCount > 0 ? ` (${unreadCount} unread)` : ""}</Link>
          <Link className="site-mobile-menu__link" to={homePath}>Dashboard</Link>
          <Link className="site-mobile-menu__link" to="/profile">Profile</Link>
          <Button variant="secondary" fullWidth onClick={handleLogout}>Log out</Button>
        </>}
      </nav>}
    </header>
  );
}
