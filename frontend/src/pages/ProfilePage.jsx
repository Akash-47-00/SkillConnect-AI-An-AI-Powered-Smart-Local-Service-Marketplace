import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Skeleton,
} from "../components/ui/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { userService } from "../services/userService.js";
import "../styles/profile.css";

const PHONE_RE = /^\+?\d{7,15}$/;

function validateField(name, value) {
  if (name === "full_name") {
    if (!String(value || "").trim()) return "Please enter your full name.";
  }
  if (name === "phone") {
    const trimmed = String(value || "").trim();
    if (trimmed && !PHONE_RE.test(trimmed)) {
      return "Phone must be 7-15 digits (optional leading +).";
    }
  }
  return "";
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [values, setValues] = useState({ full_name: "", phone: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [serverMessages, setServerMessages] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await userService.getProfile();
      const loadedUser = data?.user ?? null;
      setProfile(loadedUser);
      setValues({
        full_name: loadedUser?.full_name || "",
        phone: loadedUser?.phone || "",
      });
    } catch (error) {
      setLoadError(error.message || "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function updateField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
      setServerMessages([]);
    }
  }

  function handleBlur(name) {
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, values[name]) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    setServerMessages([]);

    const nextErrors = {
      full_name: validateField("full_name", values.full_name),
      phone: validateField("phone", values.phone),
    };
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const trimmedName = values.full_name.trim();
    const trimmedPhone = values.phone.trim();

    setSaving(true);
    try {
      const data = await userService.updateProfile({
        full_name: trimmedName,
        phone: trimmedPhone || null,
      });
      const updatedUser = data?.user ?? {
        ...profile,
        full_name: trimmedName,
        phone: trimmedPhone || null,
      };
      setProfile(updatedUser);
      setValues({
        full_name: updatedUser.full_name || "",
        phone: updatedUser.phone || "",
      });
      updateUser(updatedUser);
      toast.success("Profile updated");
    } catch (error) {
      const message = error?.message || "Could not update your profile.";
      const messages = Array.isArray(error?.errors)
        ? error.errors.map((item) => (typeof item === "string" ? item : item?.message || item?.msg)).filter(Boolean)
        : [];
      setServerError(message);
      setServerMessages(messages);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const activeUser = profile ?? user;
  const isProvider = activeUser?.role === "Provider";

  return (
    <main className="container profile-page">
      <div className="profile-card">
        <PageHeader
          title="My Profile"
          subtitle="Manage your account details and contact information."
        />

        {loading && (
          <Card padding="lg" aria-label="Loading profile">
            <div className="profile-identity">
              <Skeleton circle height="5rem" />
              <div style={{ flex: 1, inlineSize: "100%" }}>
                <Skeleton lines={2} />
              </div>
            </div>
            <Skeleton lines={3} height="2.75rem" />
          </Card>
        )}

        {!loading && loadError && (
          <Alert variant="error" title="Could not load profile" onRetry={loadProfile}>
            {loadError}
          </Alert>
        )}

        {!loading && !loadError && activeUser && (
          <Card padding="lg">
            <div className="profile-identity">
              <Avatar
                name={activeUser.full_name}
                size="lg"
                className="profile-identity__avatar"
              />
              <div className="profile-identity__info">
                <h2 className="profile-identity__name">{activeUser.full_name}</h2>
                <p className="profile-identity__email">{activeUser.email}</p>
                <Badge variant="brand">{activeUser.role}</Badge>
              </div>
            </div>

            <form className="profile-form" onSubmit={handleSubmit} noValidate>
              {serverError && (
                <Alert variant="error">
                  <div>{serverError}</div>
                  {serverMessages.length > 0 && (
                    <ul className="profile-server-errors">
                      {serverMessages.map((msg, index) => (
                        <li key={`${msg}-${index}`}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </Alert>
              )}

              <Input
                label="Email address"
                name="email"
                type="email"
                value={activeUser.email || ""}
                readOnly
                disabled
                hint="Your email address cannot be changed."
              />

              <Input
                label="Full name"
                name="full_name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Rahim Uddin"
                value={values.full_name}
                onChange={(e) => updateField("full_name", e.target.value)}
                onBlur={() => handleBlur("full_name")}
                error={fieldErrors.full_name}
                required
              />

              <Input
                label="Phone number"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+8801712345678"
                hint="Optional. 7–15 digits, optional leading +."
                value={values.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                onBlur={() => handleBlur("phone")}
                error={fieldErrors.phone}
              />

              <div className="profile-form__actions">
                <Button type="submit" size="lg" loading={saving}>
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>

            {isProvider && (
              <div className="profile-provider-link">
                <div>
                  <p className="profile-provider-link__title">Service Provider Settings</p>
                  <p className="profile-provider-link__text">
                    Update your bio, skills, location, budget range, and availability.
                  </p>
                </div>
                <Link to="/provider/profile" className="ui-btn ui-btn--secondary ui-btn--sm">
                  <span>Edit your provider profile</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}
          </Card>
        )}
      </div>
    </main>
  );
}
