import { NavLink } from "react-router-dom";
import { PageHeader } from "../ui/index.js";

const PROVIDER_TABS = [
  { to: "/provider", label: "Overview", end: true },
  { to: "/provider/requests", label: "Requests" },
  { to: "/provider/services", label: "My Services" },
  { to: "/provider/profile", label: "Profile" },
];

export default function ProviderHeader({ title = "Provider Dashboard", subtitle, actions }) {
  return (
    <div className="provider-nav">
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <nav aria-label="Provider sections" className="ui-tabs">
        <div className="ui-tabs__list">
          {PROVIDER_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `ui-tabs__tab provider-nav__tab ${isActive ? "provider-nav__tab--active" : ""}`.trim()
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
