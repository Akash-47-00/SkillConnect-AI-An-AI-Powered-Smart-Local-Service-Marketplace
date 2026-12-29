import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand-block">
          <Link className="site-brand" to="/" aria-label="SkillConnect home">
            <span className="site-brand__mark" aria-hidden="true">S</span>
            <span className="site-brand__name">SkillConnect<span>AI</span></span>
          </Link>
          <p>Find trusted local services and skilled professionals in your community.</p>
        </div>
        <div className="site-footer__links">
          <div>
            <h2>Explore</h2>
            <Link to="/services">Browse services</Link>
            <Link to="/assistant">AI Assistant</Link>
          </div>
          <div>
            <h2>Your account</h2>
            <Link to="/login">Log in</Link>
            <Link to="/register">Join SkillConnect</Link>
          </div>
        </div>
      </div>
      <div className="container site-footer__bottom">© {new Date().getFullYear()} SkillConnect AI</div>
    </footer>
  );
}
