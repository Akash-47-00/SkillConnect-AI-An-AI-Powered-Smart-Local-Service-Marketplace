import { useId, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Briefcase, Check, Circle, Eye, EyeOff, Search } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { getHomePath } from "../components/common/ProtectedRoute.jsx";
import AuthLayout from "../components/auth/AuthLayout.jsx";
import FormField from "../components/ui/FormField.jsx";
import { Alert, Button, Input, Spinner } from "../components/ui/index.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{7,15}$/;
const HAS_LETTER_RE = /[A-Za-z]/;
const HAS_NUMBER_RE = /\d/;

function getPasswordChecks(password) {
  return {
    length: password.length >= 8,
    letter: HAS_LETTER_RE.test(password),
    number: HAS_NUMBER_RE.test(password),
  };
}

function validateField(name, value, values) {
  if (name === "full_name") {
    if (!value.trim()) return "Please enter your full name.";
  }
  if (name === "email") {
    const trimmed = value.trim();
    if (!trimmed) return "Please enter your email address.";
    if (!EMAIL_RE.test(trimmed)) return "Please enter a valid email address.";
  }
  if (name === "phone") {
    const trimmed = value.trim();
    if (trimmed && !PHONE_RE.test(trimmed)) {
      return "Phone must be 7-15 digits (optional leading +).";
    }
  }
  if (name === "password") {
    if (!value) return "Please create a password.";
    const checks = getPasswordChecks(value);
    if (!checks.length || !checks.letter || !checks.number) {
      return "Password must be at least 8 characters and include a letter and a number.";
    }
  }
  if (name === "confirmPassword") {
    if (!value) return "Please confirm your password.";
    if (value !== values.password) return "Passwords do not match.";
  }
  if (name === "role") {
    if (value !== "customer" && value !== "provider") {
      return "Please choose whether you need or offer services.";
    }
  }
  return "";
}

function parseServerErrors(errors) {
  const fieldErrors = {};
  const messages = [];
  if (!Array.isArray(errors)) return { fieldErrors, messages };

  for (const item of errors) {
    if (typeof item === "string") {
      messages.push(item);
      continue;
    }
    const key = item?.field || item?.path || item?.param;
    const msg = item?.message || item?.msg;
    if (key && msg) {
      fieldErrors[key] = msg;
      messages.push(msg);
    } else if (msg) {
      messages.push(msg);
    }
  }
  return { fieldErrors, messages };
}

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const justRegisteredRef = useRef(false);

  const [values, setValues] = useState({
    role: "customer",
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [serverMessages, setServerMessages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <main className="protected-route-loading">
        <Spinner label="Checking your session" />
      </main>
    );
  }

  if (user && !justRegisteredRef.current) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  const passwordChecks = getPasswordChecks(values.password);

  function updateField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (name === "password" && fieldErrors.confirmPassword && values.confirmPassword) {
      setFieldErrors((prev) => ({
        ...prev,
        confirmPassword: value === values.confirmPassword ? "" : "Passwords do not match.",
      }));
    }
    if (serverError) {
      setServerError("");
      setServerMessages([]);
    }
  }

  function handleBlur(name) {
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, values[name], values) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    setServerMessages([]);

    const nextErrors = {
      role: validateField("role", values.role, values),
      full_name: validateField("full_name", values.full_name, values),
      email: validateField("email", values.email, values),
      phone: validateField("phone", values.phone, values),
      password: validateField("password", values.password, values),
      confirmPassword: validateField("confirmPassword", values.confirmPassword, values),
    };
    setFieldErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) return;

    const payload = {
      full_name: values.full_name.trim(),
      email: values.email.trim(),
      password: values.password,
      role: values.role,
    };
    const trimmedPhone = values.phone.trim();
    if (trimmedPhone) payload.phone = trimmedPhone;

    setSubmitting(true);
    justRegisteredRef.current = true;
    try {
      const createdUser = await register(payload);
      if (createdUser.role === "Provider") {
        toast.success("Welcome! Complete your profile so customers can find you");
        navigate("/provider/profile", { replace: true });
      } else {
        toast.success(`Welcome to SkillConnect AI, ${createdUser.full_name}!`);
        navigate("/dashboard", { replace: true });
      }
    } catch (error) {
      justRegisteredRef.current = false;
      const message = error?.message || "Could not create your account. Please check the form and try again.";
      const parsed = parseServerErrors(error?.errors);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...parsed.fieldErrors }));
      }
      setServerError(message);
      setServerMessages(parsed.messages);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout wide>
      <div className="auth-card__header">
        <h1>Create an account</h1>
        <p>Join SkillConnect AI as a customer or a local service provider.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <Alert variant="error" className="auth-form__alert">
            <div>{serverError}</div>
            {serverMessages.length > 0 && (
              <ul className="auth-form__server-errors">
                {serverMessages.map((msg, index) => (
                  <li key={`${msg}-${index}`}>{msg}</li>
                ))}
              </ul>
            )}
          </Alert>
        )}

        <div className="auth-role-section">
          <span className="auth-role-section__label" id="role-group-label">
            How do you want to use SkillConnect AI?
          </span>
          <div className="auth-role-grid" role="radiogroup" aria-labelledby="role-group-label">
            <button
              type="button"
              role="radio"
              aria-checked={values.role === "customer"}
              className={`auth-role-card ${values.role === "customer" ? "auth-role-card--selected" : ""}`.trim()}
              onClick={() => updateField("role", "customer")}
            >
              <span className="auth-role-card__icon" aria-hidden="true">
                <Search size={20} />
              </span>
              <span className="auth-role-card__content">
                <span className="auth-role-card__title">I need a service</span>
                <span className="auth-role-card__desc">Find and book local pros</span>
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={values.role === "provider"}
              className={`auth-role-card ${values.role === "provider" ? "auth-role-card--selected" : ""}`.trim()}
              onClick={() => updateField("role", "provider")}
            >
              <span className="auth-role-card__icon" aria-hidden="true">
                <Briefcase size={20} />
              </span>
              <span className="auth-role-card__content">
                <span className="auth-role-card__title">I offer services</span>
                <span className="auth-role-card__desc">Get booked by local customers</span>
              </span>
            </button>
          </div>
          {fieldErrors.role && (
            <p className="ui-field__error" role="alert">
              {fieldErrors.role}
            </p>
          )}
        </div>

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
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={(e) => updateField("email", e.target.value)}
          onBlur={() => handleBlur("email")}
          error={fieldErrors.email}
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

        <div>
          <FormField id={passwordId} label="Password" error={fieldErrors.password} required>
            {(describedBy) => (
              <div className="auth-password">
                <input
                  id={passwordId}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={values.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  onBlur={() => handleBlur("password")}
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
          <ul className="auth-password-hints" aria-label="Password requirements">
            <li className={`auth-password-hints__item ${passwordChecks.length ? "auth-password-hints__item--met" : ""}`.trim()}>
              {passwordChecks.length ? <Check size={14} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}
              <span>8+ characters</span>
            </li>
            <li className={`auth-password-hints__item ${passwordChecks.letter ? "auth-password-hints__item--met" : ""}`.trim()}>
              {passwordChecks.letter ? <Check size={14} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}
              <span>One letter</span>
            </li>
            <li className={`auth-password-hints__item ${passwordChecks.number ? "auth-password-hints__item--met" : ""}`.trim()}>
              {passwordChecks.number ? <Check size={14} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}
              <span>One number</span>
            </li>
          </ul>
        </div>

        <FormField id={confirmPasswordId} label="Confirm password" error={fieldErrors.confirmPassword} required>
          {(describedBy) => (
            <div className="auth-password">
              <input
                id={confirmPasswordId}
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={values.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                onBlur={() => handleBlur("confirmPassword")}
                required
                aria-invalid={fieldErrors.confirmPassword ? true : undefined}
                aria-describedby={describedBy}
                className={`ui-control ${fieldErrors.confirmPassword ? "ui-control--error" : ""}`.trim()}
              />
              <button
                type="button"
                className="auth-password__toggle"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          )}
        </FormField>

        <Button type="submit" fullWidth size="lg" loading={submitting}>
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="auth-card__footer">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}
