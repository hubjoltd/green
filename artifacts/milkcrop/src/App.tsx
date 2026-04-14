import { useState, useEffect, useLayoutEffect, lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/context/CartContext";
import { UserProvider } from "@/context/UserContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import UserAccount from "@/pages/UserAccount";
import ShippingPolicy from "@/pages/ShippingPolicy";
import RefundPolicy from "@/pages/RefundPolicy";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import LabReports from "@/pages/LabReports";
import PaymentSuccess from "@/pages/PaymentSuccess";
import PaymentFailure from "@/pages/PaymentFailure";
import TrackOrder from "@/pages/TrackOrder";
import LoginModal from "@/components/LoginModal";
import { usePageTracking } from "@/hooks/usePageTracking";
import NotFound from "@/pages/not-found";
import AdminLogin, { isAdminAuthenticated, adminLogout } from "@/pages/admin/AdminLogin";

// Lazy-load ALL admin pages — never shipped to regular users
const AdminLayout        = lazy(() => import("@/pages/admin/AdminLayout"));
const AdminDashboard     = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminAnalytics     = lazy(() => import("@/pages/admin/AdminAnalytics"));
const AdminProducts      = lazy(() => import("@/pages/admin/AdminProducts"));
const AdminOrders        = lazy(() => import("@/pages/admin/AdminOrders"));
const AdminCustomers     = lazy(() => import("@/pages/admin/AdminCustomers"));
const AdminCustomerDetail = lazy(() => import("@/pages/admin/AdminCustomerDetail"));
const AdminLabReports    = lazy(() => import("@/pages/admin/AdminLabReports"));
const AdminSettings      = lazy(() => import("@/pages/admin/AdminSettings"));
const AdminOffers        = lazy(() => import("@/pages/admin/AdminOffers"));
const AdminReviews       = lazy(() => import("@/pages/admin/AdminReviews"));
const AdminSalesReport   = lazy(() => import("@/pages/admin/AdminSalesReport"));
const AdminRoles         = lazy(() => import("@/pages/admin/AdminRoles"));
const AdminUsers         = lazy(() => import("@/pages/admin/AdminUsers"));
const AdminAuditLogs     = lazy(() => import("@/pages/admin/AdminAuditLogs"));
const AdminApiDocs       = lazy(() => import("@/pages/admin/AdminApiDocs"));
const AdminFship         = lazy(() => import("@/pages/admin/AdminFship"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
    },
  },
});

function AdminFallback() {
  return (
    <div className="min-h-screen bg-dark-green flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
        <span className="text-yellow-300 text-sm font-semibold">Loading admin…</span>
      </div>
    </div>
  );
}

function StoreLayout({ children }: { children: React.ReactNode }) {
  usePageTracking();
  return (
    <div>
      <Navbar />
      {children}
      <Footer />
      <WhatsAppButton />
      <LoginModal />
    </div>
  );
}

function AdminSection() {
  const [authed, setAuthed] = useState(isAdminAuthenticated());
  const [, navigate] = useLocation();

  const handleLogout = () => {
    adminLogout();
    setAuthed(false);
  };

  const handleLoginSuccess = () => {
    setAuthed(true);
    navigate("/admin");
  };

  if (!authed) {
    return <AdminLogin onSuccess={handleLoginSuccess} />;
  }

  return (
    <Suspense fallback={<AdminFallback />}>
      <AdminLayout onLogout={handleLogout}>
        <Switch>
          <Route path="/admin" component={AdminDashboard} />
          <Route path="/admin/analytics" component={AdminAnalytics} />
          <Route path="/admin/products" component={AdminProducts} />
          <Route path="/admin/orders" component={AdminOrders} />
          <Route path="/admin/customers" component={AdminCustomers} />
          <Route path="/admin/customers/:phone" component={AdminCustomerDetail} />
          <Route path="/admin/lab-reports" component={AdminLabReports} />
          <Route path="/admin/settings" component={AdminSettings} />
          <Route path="/admin/offers" component={AdminOffers} />
          <Route path="/admin/reviews" component={AdminReviews} />
          <Route path="/admin/sales" component={AdminSalesReport} />
          <Route path="/admin/roles" component={AdminRoles} />
          <Route path="/admin/users" component={AdminUsers} />
          <Route path="/admin/audit-logs" component={AdminAuditLogs} />
          <Route path="/admin/api-docs" component={AdminApiDocs} />
          <Route path="/admin/fship" component={AdminFship} />
          <Route component={NotFound} />
        </Switch>
      </AdminLayout>
    </Suspense>
  );
}

function ScrollToTop() {
  const [location] = useLocation();
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [location]);
  return null;
}

function Router() {
  const [location] = useLocation();
  const isAdmin = location.startsWith("/admin");

  if (isAdmin) {
    return <AdminSection />;
  }

  return (
    <StoreLayout>
      <ScrollToTop />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/products" component={Products} />
        <Route path="/products/:id" component={ProductDetail} />
        <Route path="/cart" component={Cart} />
        <Route path="/account" component={UserAccount} />
        <Route path="/shipping-policy" component={ShippingPolicy} />
        <Route path="/refund-policy" component={RefundPolicy} />
        <Route path="/privacy-policy" component={PrivacyPolicy} />
        <Route path="/lab-reports" component={LabReports} />
        <Route path="/payment/success" component={PaymentSuccess} />
        <Route path="/payment/failure" component={PaymentFailure} />
        <Route path="/track-order" component={TrackOrder} />
        <Route component={NotFound} />
      </Switch>
    </StoreLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
      <CartProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
          <SonnerToaster position="top-center" richColors />
        </TooltipProvider>
      </CartProvider>
      </UserProvider>
    </QueryClientProvider>
  );
}

export default App;
