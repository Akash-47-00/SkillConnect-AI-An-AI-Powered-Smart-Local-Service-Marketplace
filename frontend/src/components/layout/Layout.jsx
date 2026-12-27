import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer.jsx";
import Navbar from "./Navbar.jsx";

export default function Layout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div className="site-layout">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <div id="main-content" className="site-page-area" tabIndex={-1} key={location.pathname}>
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}
