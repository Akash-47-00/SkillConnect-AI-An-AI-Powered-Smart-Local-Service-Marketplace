import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext.jsx";
import { NotificationsProvider } from "./context/NotificationsContext.jsx";
import ProtectedRoute from "./components/common/ProtectedRoute.jsx";
import Layout from "./components/layout/Layout.jsx";
import { Spinner } from "./components/ui/index.js";
import StyleguidePage from "./pages/StyleguidePage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ServicesPage from "./pages/ServicesPage.jsx";
import ProviderDetailsPage from "./pages/ProviderDetailsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import CustomerDashboardPage from "./pages/CustomerDashboardPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import AssistantPage from "./pages/AssistantPage.jsx";
import ProviderDashboardPage from "./pages/ProviderDashboardPage.jsx";
import ProviderRequestsPage from "./pages/ProviderRequestsPage.jsx";
import ProviderServicesPage from "./pages/ProviderServicesPage.jsx";
import ProviderProfilePage from "./pages/ProviderProfilePage.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import "./styles/layout.css";

const PlaceholderPage = lazy(() => import("./pages/PlaceholderPage.jsx"));

function Page({ title }) {
  return <PlaceholderPage title={title} />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationsProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Suspense fallback={<main className="protected-route-loading"><Spinner label="Loading page" /></main>}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/providers/:id" element={<ProviderDetailsPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/styleguide" element={<StyleguidePage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={["Customer"]} />}>
                <Route path="/dashboard" element={<CustomerDashboardPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={["Provider"]} />}>
                <Route path="/provider" element={<ProviderDashboardPage />} />
                <Route path="/provider/requests" element={<ProviderRequestsPage />} />
                <Route path="/provider/services" element={<ProviderServicesPage />} />
                <Route path="/provider/profile" element={<ProviderProfilePage />} />
              </Route>
              <Route element={<ProtectedRoute roles={["Admin"]} />}>
                <Route path="/admin" element={<Page title="Admin dashboard" />} />
                <Route path="/admin/users" element={<Page title="Users" />} />
                <Route path="/admin/categories" element={<Page title="Categories" />} />
                <Route path="/admin/services" element={<Page title="Services" />} />
                <Route path="/admin/reviews" element={<Page title="Reviews" />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
        </NotificationsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
