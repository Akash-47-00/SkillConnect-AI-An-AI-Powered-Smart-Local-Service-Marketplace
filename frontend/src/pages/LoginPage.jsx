import { useId, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { getHomePath } from "../components/common/ProtectedRoute.jsx";
import AuthLayout from "../components/auth/AuthLayout.jsx";
import FormField from "../components/ui/FormField.jsx";
import { Alert, Button, Input, Spinner } from "../components/ui/index.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSafeReturnPath(location, role) {
  const from = location.state?.from;
  if (from && typeof from.pathname === "string") {
    const pathname = from.pathname;
    if (pathname.startsWith("/") && pathname !== "/login" && pathname !== "/register") {
      return `${pathname}${from.search || ""}${from.hash || ""}`;
    }
  }
  return getHomePath(role);
}

function validateField(name, value) {
  if (name === "email") {
    const trimmed = value.trim();
    if (!trimmed) return "Please enter your email address.";
    if (!EMAIL_RE.test(trimmed)) return "Please enter a valid email address.";
  }
  if (name === "password") {
    if (!value) return "Please enter your password.";
  }
  return "";
}

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const passwordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <main className="protected-route-loading">
        <Spinner label="Checking your session" />
      </main>
    );
  }

  if (user) {
    return <Navigate to={getSafeReturnPath(location, user.role)} replace />;
  }

  function handleBlur(name, value) {
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const nextErrors = {
      email: validateField("email", email),
      password: validateField("password", password),
    };
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${loggedInUser.full_name}!`);
      navigate(getSafeReturnPath(location, loggedInUser.role), { replace: true });
    } catch (error) {
      const message = error?.message || "Could not log you in. Please check your details and try again.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card__header">
        <h1>Log in</h1>
        <p>Sign in to your SkillConnect AI account to continue.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <Alert variant="error" message={serverError} className="auth-form__alert" />
        )}

        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
            if (serverError) setServerError("");
          }}
          onBlur={(e) => handleBlur("email", e.target.value)}
          error={fieldErrors.email}
          required
        />

        <FormField id={passwordId} label="Password" error={fieldErrors.password} required>
          {(describedBy) => (
            <div className="auth-password">
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                  if (serverError) setServerError("");
                }}
                onBlur={(e) => handleBlur("password", e.target.value)}
                required
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={describedBy}
                className={`ui-control ${fieldErrors.password ? "ui-control--error" : ""}`.trim()}
              />
              <button
                type="button"
                className="auth-password__toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          )}
        </FormField>

        <Button type="submit" fullWidth size="lg" loading={submitting}>
          {submitting ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <p className="auth-card__footer">
        Don&apos;t have an account? <Link to="/register">Create one</Link>
      </p>
    </AuthLayout>
  );
}
