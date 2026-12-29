import { CalendarCheck2, ShieldCheck, Sparkles } from "lucide-react";
import "../../styles/auth.css";

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Trusted local professionals",
    text: "Connect with skilled electricians, plumbers, tutors, and more across Bangladesh.",
  },
  {
    icon: CalendarCheck2,
    title: "Simple booking flow",
    text: "Pick a date, add your address, and track every booking request in one place.",
  },
  {
    icon: Sparkles,
    title: "Clear pricing upfront",
    text: "Compare services and budgets in BDT before you send a request.",
  },
];

export default function AuthLayout({ children, wide = false }) {
  return (
    <section className="auth-page">
      <aside className="auth-page__panel" aria-label="Why use SkillConnect AI">
        <div className="auth-panel__inner">
          <span className="auth-panel__eyebrow">SkillConnect AI</span>
          <h2 className="auth-panel__title">Find trusted local professionals</h2>
          <p className="auth-panel__subtitle">
            Book reliable home and personal services near you, or offer your skills to customers every day.
          </p>
          <ul className="auth-panel__benefits">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="auth-panel__benefit">
                <span className="auth-panel__benefit-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <div>
                  <h3 className="auth-panel__benefit-title">{title}</h3>
                  <p className="auth-panel__benefit-text">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="auth-page__main">
        <div className={`auth-card ${wide ? "auth-card--wide" : ""}`.trim()}>
          {children}
        </div>
      </div>
    </section>
  );
}
