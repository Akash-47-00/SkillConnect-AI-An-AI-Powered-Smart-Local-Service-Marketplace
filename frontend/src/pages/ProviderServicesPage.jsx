import { useCallback, useEffect, useState } from "react";
import { Plus, Wrench } from "lucide-react";
import toast from "react-hot-toast";
import ProviderHeader from "../components/common/ProviderHeader.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from "../components/ui/index.js";
import { categoryService } from "../services/categoryService.js";
import { providerService } from "../services/providerService.js";
import { serviceService } from "../services/serviceService.js";
import { formatMoney } from "../utils/format.js";
import "../styles/provider.css";

function validateServiceForm(values) {
  const errors = {};
  if (!values.category_id) errors.category_id = "Please select a category.";
  if (!values.title.trim()) errors.title = "Please enter a service title.";
  if (values.price !== "") {
    const num = Number(values.price);
    if (Number.isNaN(num) || num < 0) {
      errors.price = "Price must be a number of 0 or more.";
    }
  }
  return errors;
}

export default function ProviderServicesPage() {
  const [providerId, setProviderId] = useState(null);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [values, setValues] = useState({
    category_id: "",
    title: "",
    description: "",
    price: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [serverMessages, setServerMessages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const profileData = await providerService.getProfile();
      const id = profileData?.provider?.provider_id;
      if (!id) throw new Error("Could not find your provider profile.");
      setProviderId(String(id));

      const [servicesData, categoriesData] = await Promise.all([
        serviceService.list({ provider_id: String(id), limit: 50 }),
        categoryService.list(),
      ]);
      setServices(Array.isArray(servicesData?.services) ? servicesData.services : []);
      setCategories(Array.isArray(categoriesData?.categories) ? categoriesData.categories : []);
    } catch (err) {
      setError(err.message || "Could not load your services.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshServices = useCallback(
    async (idOverride) => {
      const targetId = idOverride ?? providerId;
      if (!targetId) return;
      const data = await serviceService.list({ provider_id: String(targetId), limit: 50 });
      setServices(Array.isArray(data?.services) ? data.services : []);
    },
    [providerId]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openAddModal() {
    setValues({ category_id: "", title: "", description: "", price: "" });
    setFieldErrors({});
    setServerError("");
    setServerMessages([]);
    setModalOpen(true);
  }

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

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    setServerError("");
    setServerMessages([]);

    const nextErrors = validateServiceForm(values);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      category_id: String(values.category_id),
      title: values.title.trim(),
    };
    const trimmedDesc = values.description.trim();
    if (trimmedDesc) payload.description = trimmedDesc;
    if (values.price !== "") payload.price = Number(values.price);

    setSubmitting(true);
    try {
      await serviceService.create(payload);
      toast.success("Service added");
      setModalOpen(false);
      await refreshServices();
    } catch (err) {
      const message = err?.message || "Could not add service.";
      const messages = Array.isArray(err?.errors)
        ? err.errors
            .map((item) => (typeof item === "string" ? item : item?.message || item?.msg))
            .filter(Boolean)
        : [];
      setServerError(message);
      setServerMessages(messages);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container provider-area-page">
      <ProviderHeader
        title="My Services"
        subtitle="Manage the services customers can discover and book from you."
        actions={
          <Button onClick={openAddModal}>
            <Plus size={18} aria-hidden="true" />
            <span>Add service</span>
          </Button>
        }
      />

      {loading && (
        <div className="provider-services-grid" aria-label="Loading services">
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index} padding="lg">
              <Skeleton width="60%" height="1.25rem" />
              <div style={{ marginBlockStart: "var(--space-3)" }}>
                <Skeleton lines={2} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Alert variant="error" title="Could not load services" onRetry={loadData}>
          {error}
        </Alert>
      )}

      {!loading && !error && services.length === 0 && (
        <EmptyState
          icon={Wrench}
          title="No services listed yet"
          description="Customers can only find you after you add a service."
          action={
            <Button onClick={openAddModal}>
              <Plus size={18} aria-hidden="true" />
              <span>Add service</span>
            </Button>
          }
        />
      )}

      {!loading && !error && services.length > 0 && (
        <div className="provider-services-grid">
          {services.map((service) => (
            <Card key={String(service.service_id)} padding="lg" className="provider-my-service">
              <div className="provider-my-service__top">
                <h2 className="provider-my-service__title">{service.title}</h2>
                {service.category_name && <Badge variant="neutral">{service.category_name}</Badge>}
              </div>
              {service.description && (
                <p className="provider-my-service__desc">{service.description}</p>
              )}
              <div className="provider-my-service__footer">
                <span className="provider-my-service__price">
                  {service.price == null ? "Price on request" : formatMoney(service.price)}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!submitting) setModalOpen(false);
        }}
        title="Add a service"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="add-service-form" loading={submitting}>
              {submitting ? "Adding..." : "Add service"}
            </Button>
          </>
        }
      >
        <form id="add-service-form" className="provider-form" onSubmit={handleSubmit} noValidate>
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

          <Select
            label="Category"
            placeholder="Select a category"
            required
            value={values.category_id}
            onChange={(e) => updateField("category_id", e.target.value)}
            error={fieldErrors.category_id}
            options={categories.map((cat) => ({
              value: String(cat.category_id),
              label: cat.category_name,
            }))}
          />

          <Input
            label="Service title"
            required
            placeholder="e.g. Ceiling fan repair"
            value={values.title}
            onChange={(e) => updateField("title", e.target.value)}
            error={fieldErrors.title}
          />

          <Textarea
            label="Description (optional)"
            rows={3}
            placeholder="Explain what is included in this service..."
            value={values.description}
            onChange={(e) => updateField("description", e.target.value)}
          />

          <Input
            label="Price in ৳ (optional)"
            type="number"
            min="0"
            placeholder="e.g. 800"
            hint="Leave blank if price depends on the job."
            value={values.price}
            onChange={(e) => updateField("price", e.target.value)}
            error={fieldErrors.price}
          />
        </form>
      </Modal>
    </main>
  );
}
