import { useEffect } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OnboardingPage from "./pages/OnboardingPage";
import DashboardPage from "./pages/DashboardPage";
import UploadPage from "./pages/UploadPage";
import ReviewPage from "./pages/ReviewPage";
import EmailImportPage from "./pages/EmailImportPage";
import TransactionsPage from "./pages/TransactionsPage";
import CategoriesPage from "./pages/CategoriesPage";
import ReportsPage from "./pages/ReportsPage";
import EvolutionPage from "./pages/EvolutionPage";
import PaymentsPage from "./pages/PaymentsPage";
import FixedExpensesPage from "./pages/FixedExpensesPage";
import HelpPage from "./pages/HelpPage";
import LandingPage from "./pages/LandingPage";
import PrivacyPage from "./pages/PrivacyPage";
import ProfilePage from "./pages/ProfilePage";
import NotFoundPage from "./pages/NotFoundPage";
import PurchaseDashboardPage from "./pages/purchase/PurchaseDashboardPage";
import PurchaseCartPage from "./pages/purchase/PurchaseCartPage";
import PurchaseListsPage from "./pages/purchase/PurchaseListsPage";
import PurchaseListDetailPage from "./pages/purchase/PurchaseListDetailPage";
import PurchaseStatsPage from "./pages/purchase/PurchaseStatsPage";
import PurchaseStoresPage from "./pages/purchase/PurchaseStoresPage";
import PurchaseProductsPage from "./pages/purchase/PurchaseProductsPage";
import PurchaseAnalysisPage from "./pages/purchase/PurchaseAnalysisPage";
import { useAuthStore } from "./store/authStore";
import { fetchMe } from "./api/auth";

function App() {
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    if (isAuthenticated && !user) {
      fetchMe()
        .then(setUser)
        .catch((err) => {
          // Only an invalid or expired token ends the session; a network
          // hiccup or a slow cold start shouldn't send the user to the login.
          if (err.response?.status === 401) {
            useAuthStore.getState().logout();
          }
        });
    }
  }, [isAuthenticated, user, setUser]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <Routes>
        <Route
          path="/"
          element={isAuthenticated ? <DashboardPage /> : <LandingPage />}
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route
          path="/profile"
          element={isAuthenticated ? <ProfilePage /> : <Navigate to="/login" replace />}
        />
        {/* Old Spanish paths, kept so saved links (and the privacy policy URL
            of the Google consent screen) keep working. */}
        <Route path="/privacidad" element={<Navigate to="/privacy" replace />} />
        <Route path="/perfil" element={<Navigate to="/profile" replace />} />
        <Route
          path="/onboarding"
          element={isAuthenticated ? <OnboardingPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/dashboard"
          element={isAuthenticated ? <DashboardPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/transactions"
          element={isAuthenticated ? <TransactionsPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/categories"
          element={isAuthenticated ? <CategoriesPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/reports"
          element={isAuthenticated ? <ReportsPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/evolution"
          element={isAuthenticated ? <EvolutionPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/payments"
          element={isAuthenticated ? <PaymentsPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/payments/fixed"
          element={isAuthenticated ? <FixedExpensesPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/upload"
          element={isAuthenticated ? <UploadPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/email-import"
          element={isAuthenticated ? <EmailImportPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/review/:id"
          element={isAuthenticated ? <ReviewPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase"
          element={isAuthenticated ? <PurchaseDashboardPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/cart/:id"
          element={isAuthenticated ? <PurchaseCartPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/lists"
          element={isAuthenticated ? <PurchaseListsPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/lists/:id"
          element={isAuthenticated ? <PurchaseListDetailPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/categories"
          element={isAuthenticated ? <Navigate to="/purchase/stores#categorias" replace /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/stores"
          element={isAuthenticated ? <PurchaseStoresPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/products"
          element={isAuthenticated ? <PurchaseProductsPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/analysis"
          element={isAuthenticated ? <PurchaseAnalysisPage /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/purchase/stats"
          element={isAuthenticated ? <PurchaseStatsPage /> : <Navigate to="/login" replace />}
        />
        {/* Anything else: a 404 page instead of an empty screen. */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}

export default App;
