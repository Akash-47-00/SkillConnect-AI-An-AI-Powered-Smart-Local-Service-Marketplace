import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/index.js";

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <section className="container not-found-page" aria-labelledby="not-found-title">
      <p className="not-found-page__code">404</p>
      <h1 id="not-found-title">We couldn’t find that page</h1>
      <p>The link may be out of date, or the page may have moved.</p>
      <div className="not-found-page__actions">
        <Button onClick={() => navigate("/")}>Go home</Button>
        <Link className="ui-btn ui-btn--secondary ui-btn--md" to="/services">Browse services</Link>
      </div>
    </section>
  );
}
