import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import ProviderHeader from "../components/common/ProviderHeader.jsx";
import {
  Alert,
  Button,
  Card,
  Input,
  Skeleton,
  Textarea,
} from "../components/ui/index.js";
import { providerService } from "../services/providerService.js";
import "../styles/provider.css";

function parseSkills(skillsText) {
  if (typeof skillsText !== "string") return [];
  return skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getCompleteness(values, skillTags) {
  const checks = [
    { label: "bio", done: Boolean(values.bio.trim()) },
    { label: "skills", done: skillTags.length > 0 },
    { label: "location", done: Boolean(values.location.trim()) },
    {
      label: "budget",
      done: values.min_budget !== "" || values.max_budget !== "",
    },
    { label: "availability", done: Boolean(values.availability.trim()) },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  return {
    percent: Math.round((doneCount / checks.length) * 100),
    missing: checks.filter((c) => !c.done).map((c) => c.label),
  };
}

export default function ProviderProfilePage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [values, setValues] = useState({
    bio: "",
    location: "",
    min_budget: "",
    max_budget: "",
    availability: "",
  });
  const [skillTags, setSkillTags] = useState([]);
  const [skillInput, setSkillInput] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [serverMessages, setServerMessages] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await providerService.getProfile();
      const profile = data?.provider;
      if (!profile) throw new Error("Provider profile not found.");
      setValues({
        bio: profile.bio || "",
        location: profile.location || "",
        min_budget: profile.min_budget ?? "",
        max_budget: profile.max_budget ?? "",
        availability: profile.availability || "",
      });
      setSkillTags(parseSkills(profile.skills));
      setSkillInput("");
    } catch (err) {
      setLoadError(err.message || "Could not load your provider profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function addSkillTags(rawText) {
    const incoming = parseSkills(rawText);
    if (incoming.length === 0) return;
    setSkillTags((prev) => {
      const next = [...prev];
      const existingLower = new Set(prev.map((t) => t.toLowerCase()));
      for (const tag of incoming) {
        if (!existingLower.has(tag.toLowerCase())) {
          existingLower.add(tag.toLowerCase());
          next.push(tag);
        }
      }
      return next;
    });
  }

  function handleSkillInputChange(e) {
    const raw = e.target.value;
    if (raw.includes(",")) {
      const parts = raw.split(",");
      const remainder = parts.pop();
      addSkillTags(parts.join(","));
      setSkillInput(remainder);
    } else {
      setSkillInput(raw);
    }
  }

  function handleSkillKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (skillInput.trim()) {
        addSkillTags(skillInput);
        setSkillInput("");
      }
    } else if (e.key === "Backspace" && !skillInput && skillTags.length > 0) {
      setSkillTags((prev) => prev.slice(0, -1));
    }
  }

  function removeSkillTag(tagToRemove) {
    setSkillTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  function updateField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name] || fieldErrors.min_budget || fieldErrors.max_budget) {
      setFieldErrors((prev) => ({
        ...prev,
        [name]: "",
        ...(name === "min_budget" || name === "max_budget"
          ? { min_budget: "", max_budget: "" }
          : {}),
      }));
    }
    if (serverError) {
      setServerError("");
      setServerMessages([]);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    setServerError("");
    setServerMessages([]);

    const nextErrors = {};
    const hasMin = values.min_budget !== "" && values.min_budget !== null;
    const hasMax = values.max_budget !== "" && values.max_budget !== null;
    const minVal = hasMin ? Number(values.min_budget) : null;
    const maxVal = hasMax ? Number(values.max_budget) : null;

    if (hasMin && (Number.isNaN(minVal) || minVal < 0)) {
      nextErrors.min_budget = "Minimum budget must be 0 or more.";
    }
    if (hasMax && (Number.isNaN(maxVal) || maxVal < 0)) {
      nextErrors.max_budget = "Maximum budget must be 0 or more.";
    }
    if (!nextErrors.min_budget && !nextErrors.max_budget && hasMin && hasMax && minVal > maxVal) {
      nextErrors.min_budget = "Minimum budget cannot be greater than maximum budget.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // Include any pending text typed in the skill box
    const finalTags = [...skillTags];
    if (skillInput.trim()) {
      const existingLower = new Set(finalTags.map((t) => t.toLowerCase()));
      for (const extra of parseSkills(skillInput)) {
        if (!existingLower.has(extra.toLowerCase())) {
          existingLower.add(extra.toLowerCase());
          finalTags.push(extra);
        }
      }
    }

    const payload = {
      bio: values.bio.trim(),
      skills: finalTags.join(", "),
      location: values.location.trim(),
      min_budget: minVal,
      max_budget: maxVal,
      availability: values.availability.trim(),
    };

    setSaving(true);
    try {
      const data = await providerService.updateProfile(payload);
      const updated = data?.provider;
      if (updated) {
        setValues({
          bio: updated.bio || "",
          location: updated.location || "",
          min_budget: updated.min_budget ?? "",
          max_budget: updated.max_budget ?? "",
          availability: updated.availability || "",
        });
        setSkillTags(parseSkills(updated.skills));
      } else {
        setSkillTags(finalTags);
      }
      setSkillInput("");
      toast.success("Provider profile saved");
    } catch (err) {
      const message = err?.message || "Could not save provider profile.";
      const messages = Array.isArray(err?.errors)
        ? err.errors
            .map((item) => (typeof item === "string" ? item : item?.message || item?.msg))
            .filter(Boolean)
        : [];
      setServerError(message);
      setServerMessages(messages);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const completeness = getCompleteness(values, skillTags);

  return (
    <main className="container provider-area-page">
      <ProviderHeader
        title="Provider Profile"
        subtitle="Help customers understand your skills, location, budget, and availability."
      />

      {loading && (
        <Card padding="lg" aria-label="Loading provider profile">
          <Skeleton lines={5} height="2.5rem" />
        </Card>
      )}

      {!loading && loadError && (
        <Alert variant="error" title="Could not load profile" onRetry={loadProfile}>
          {loadError}
        </Alert>
      )}

      {!loading && !loadError && (
        <div className="provider-profile-wrap">
          <section className="provider-completion" aria-label="Profile completeness">
            <div className="provider-completion__content">
              <h2 className="provider-completion__title">
                Profile completeness: {completeness.percent}%
              </h2>
              <p className="provider-completion__text">
                {completeness.missing.length === 0
                  ? "Your provider profile details are complete."
                  : `Add ${completeness.missing.join(", ")} to complete your profile.`}
              </p>
              <div className="provider-completion__progress-row">
                <progress
                  className="provider-completion__bar"
                  max={100}
                  value={completeness.percent}
                  aria-label="Profile completeness"
                />
                <span className="provider-completion__pct">{completeness.percent}%</span>
              </div>
            </div>
          </section>

          <Card padding="lg">
            <form className="provider-form" onSubmit={handleSubmit} noValidate>
              {serverError && (
                <Alert variant="error">
                  <div>{serverError}</div>
                  {serverMessages.length > 0 && (
                    <ul className="provider-server-errors">
                      {serverMessages.map((msg, index) => (
                        <li key={`${msg}-${index}`}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </Alert>
              )}

              <Textarea
                label="Bio"
                rows={4}
                placeholder="Tell customers about your experience and the work you do..."
                value={values.bio}
                onChange={(e) => updateField("bio", e.target.value)}
              />

              <div className="ui-field">
                <label className="ui-field__label" htmlFor="provider-skills-input">
                  Skills
                </label>
                <p className="ui-field__hint">
                  Press Enter or type a comma to add a skill tag.
                </p>
                <div className="provider-skills-box">
                  {skillTags.map((tag) => (
                    <span key={tag} className="provider-skill-tag">
                      <span>{tag}</span>
                      <button
                        type="button"
                        className="provider-skill-tag__remove"
                        aria-label={`Remove ${tag}`}
                        onClick={() => removeSkillTag(tag)}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="provider-skills-input"
                    type="text"
                    className="provider-skills-input"
                    placeholder={skillTags.length === 0 ? "e.g. wiring, fan repair" : "Add another skill..."}
                    value={skillInput}
                    onChange={handleSkillInputChange}
                    onKeyDown={handleSkillKeyDown}
                  />
                </div>
              </div>

              <Input
                label="Location"
                placeholder="e.g. Dhanmondi, Dhaka"
                value={values.location}
                onChange={(e) => updateField("location", e.target.value)}
              />

              <div className="provider-budget-grid">
                <Input
                  label="Minimum budget (৳)"
                  type="number"
                  min="0"
                  placeholder="e.g. 500"
                  value={values.min_budget}
                  onChange={(e) => updateField("min_budget", e.target.value)}
                  error={fieldErrors.min_budget}
                />
                <Input
                  label="Maximum budget (৳)"
                  type="number"
                  min="0"
                  placeholder="e.g. 2000"
                  value={values.max_budget}
                  onChange={(e) => updateField("max_budget", e.target.value)}
                  error={fieldErrors.max_budget}
                />
              </div>

              <Input
                label="Availability"
                placeholder="e.g. Sat-Thu, 9am-6pm"
                value={values.availability}
                onChange={(e) => updateField("availability", e.target.value)}
              />

              <div>
                <Button type="submit" size="lg" loading={saving}>
                  {saving ? "Saving..." : "Save profile"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </main>
  );
}
