/* eslint-disable react-refresh/only-export-components */
import { Suspense } from "react";
import { Navigate, createBrowserRouter } from "react-router";

import { PageLoader } from "@/components/common/PageLoader";
import { RouteErrorFallback } from "@/components/common/RouteErrorFallback";
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from "@/routes/ProtectedRoute";
import { useAuthStore } from "@/stores/auth";
import { lazyWithRetry } from "@/utils/lazyWithRetry";

/*
 * Layouts are lazy too: guests on the landing page never download the app shell
 * (sidebar, radix tooltip/sheet/dropdown), and signed-in users never download
 * the marketing page.
 */
const loadAppLayout = () => import("@/layouts/AppLayout");
const loadPublicLayout = () => import("@/layouts/PublicLayout");
const loadDashboard = () => import("@/pages/DashboardPage");
const loadLanding = () => import("@/pages/LandingPage");

const AppLayoutLazy = lazyWithRetry(() => loadAppLayout().then((m) => ({ default: m.AppLayout })));
const PublicLayoutLazy = lazyWithRetry(() => loadPublicLayout().then((m) => ({ default: m.PublicLayout })));
const AuthLayoutLazy = lazyWithRetry(() =>
  import("@/layouts/AuthLayout").then((m) => ({ default: m.AuthLayout })),
);
const AdminLayoutLazy = lazyWithRetry(() =>
  import("@/layouts/AdminLayout").then((m) => ({ default: m.AdminLayout })),
);

const LandingPage = lazyWithRetry(loadLanding);
const DashboardPage = lazyWithRetry(loadDashboard);
const NotFoundPage = lazyWithRetry(() => import("@/pages/NotFoundPage"));
const LoginPage = lazyWithRetry(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazyWithRetry(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazyWithRetry(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazyWithRetry(() => import("@/pages/auth/ResetPasswordPage"));

// Public SEO & marketing pages
const AiResumeBuilderPage = lazyWithRetry(() => import("@/pages/public/AiResumeBuilderPage"));
const AtsResumeCheckerPage = lazyWithRetry(() => import("@/pages/public/AtsResumeCheckerPage"));
const AiResumeOptimizerPage = lazyWithRetry(() => import("@/pages/public/AiResumeOptimizerPage"));
const ResumeTemplatesPublicPage = lazyWithRetry(() => import("@/pages/public/ResumeTemplatesPublicPage"));
const ResumeTemplateDetailPage = lazyWithRetry(() => import("@/pages/public/ResumeTemplateDetailPage"));
const PortfolioTemplatesPublicPage = lazyWithRetry(() => import("@/pages/public/PortfolioTemplatesPublicPage"));
const PortfolioTemplateDetailPage = lazyWithRetry(() => import("@/pages/public/PortfolioTemplateDetailPage"));
const PortfolioBuilderPublicPage = lazyWithRetry(() => import("@/pages/public/PortfolioBuilderPublicPage"));
const GithubReadmeGeneratorPublicPage = lazyWithRetry(() => import("@/pages/public/GithubReadmeGeneratorPublicPage"));
const PricingPublicPage = lazyWithRetry(() => import("@/pages/public/PricingPublicPage"));
const AboutPage = lazyWithRetry(() =>
  import("@/pages/public/AboutContactFaqPages").then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazyWithRetry(() =>
  import("@/pages/public/AboutContactFaqPages").then((m) => ({ default: m.ContactPage })),
);
const FaqPublicPage = lazyWithRetry(() =>
  import("@/pages/public/AboutContactFaqPages").then((m) => ({ default: m.FaqPublicPage })),
);
const BlogIndexPage = lazyWithRetry(() =>
  import("@/pages/public/BlogPages").then((m) => ({ default: m.BlogIndexPage })),
);
const BlogPostPage = lazyWithRetry(() =>
  import("@/pages/public/BlogPages").then((m) => ({ default: m.BlogPostPage })),
);
const PrivacyPolicyPage = lazyWithRetry(() =>
  import("@/pages/public/LegalPages").then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazyWithRetry(() =>
  import("@/pages/public/LegalPages").then((m) => ({ default: m.TermsPage })),
);
const AdminLoginPage = lazyWithRetry(() => import("@/pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazyWithRetry(() => import("@/pages/admin/AdminDashboardPage"));
const AdminUsersPage = lazyWithRetry(() => import("@/pages/admin/AdminUsersPage"));
const AdminUserDetailPage = lazyWithRetry(() => import("@/pages/admin/AdminUserDetailPage"));
const AdminAuditLogsPage = lazyWithRetry(() => import("@/pages/admin/AdminAuditLogsPage"));
const AdminSupportPage = lazyWithRetry(() => import("@/pages/admin/AdminSupportPage"));
const AdminResumesPage = lazyWithRetry(() => import("@/pages/admin/AdminResumesPage"));
const AdminResumeDetailPage = lazyWithRetry(() => import("@/pages/admin/AdminResumeDetailPage"));
const AdminPortfoliosPage = lazyWithRetry(() => import("@/pages/admin/AdminPortfoliosPage"));
const AdminPortfolioDetailPage = lazyWithRetry(() => import("@/pages/admin/AdminPortfolioDetailPage"));
const AdminReadmesPage = lazyWithRetry(() => import("@/pages/admin/AdminReadmesPage"));
const AdminReadmeDetailPage = lazyWithRetry(() => import("@/pages/admin/AdminReadmeDetailPage"));
const AdminTemplatesPage = lazyWithRetry(() => import("@/pages/admin/AdminTemplatesPage"));
const AdminAiUsagePage = lazyWithRetry(() => import("@/pages/admin/AdminAiUsagePage"));
const AdminSubscriptionsPage = lazyWithRetry(() => import("@/pages/admin/AdminSubscriptionsPage"));
const AdminAnalyticsPage = lazyWithRetry(() => import("@/pages/admin/AdminAnalyticsPage"));
const AdminSettingsPage = lazyWithRetry(() => import("@/pages/admin/AdminSettingsPage"));
const AdminBlogPage = lazyWithRetry(() => import("@/pages/admin/AdminBlogPage"));
const AdminContentPage = lazyWithRetry(() => import("@/pages/admin/AdminContentPage"));

// Authenticated workspace pages
const ProfilePage = lazyWithRetry(() => import("@/pages/ProfilePage"));
const SettingsPage = lazyWithRetry(() => import("@/pages/SettingsPage"));
const NotificationsPage = lazyWithRetry(() => import("@/pages/NotificationsPage"));
const ResumeIntelligencePage = lazyWithRetry(() => import("@/pages/ResumeIntelligencePage"));
const PlansPage = lazyWithRetry(() => import("@/pages/PlansPage"));
const UsageAnalyticsPage = lazyWithRetry(() => import("@/pages/UsageAnalyticsPage"));
const HelpSupportPage = lazyWithRetry(() => import("@/pages/HelpSupportPage"));
const ResumesPage = lazyWithRetry(() => import("@/pages/ResumesPage"));
const CreateResumePage = lazyWithRetry(() => import("@/pages/CreateResumePage"));
const ResumePreviewPage = lazyWithRetry(() => import("@/pages/ResumePreviewPage"));
const ResumeEditorPage = lazyWithRetry(() => import("@/pages/ResumeEditorPage"));
const JDsPage = lazyWithRetry(() => import("@/pages/JDsPage"));
const JDPreviewPage = lazyWithRetry(() => import("@/pages/JDPreviewPage"));
const JDEditPage = lazyWithRetry(() => import("@/pages/JDEditPage"));
const OptimizationsPage = lazyWithRetry(() => import("@/pages/OptimizationsPage"));
const OptimizeResultPage = lazyWithRetry(() => import("@/pages/OptimizeResultPage"));
const ResumeWizardPage = lazyWithRetry(() => import("@/pages/ResumeWizardPage"));
const AtsCheckPage = lazyWithRetry(() => import("@/pages/AtsCheckPage"));
const ScratchBuildPage = lazyWithRetry(() => import("@/pages/ScratchBuildPage"));
const PrintResumePage = lazyWithRetry(() => import("@/pages/PrintResumePage"));
const PortfoliosPage = lazyWithRetry(() => import("@/pages/PortfoliosPage"));
const PortfolioPreviewPage = lazyWithRetry(() => import("@/pages/PortfolioPreviewPage"));
const PortfolioEditorPage = lazyWithRetry(() => import("@/pages/PortfolioEditorPage"));
const PublicPortfolioPage = lazyWithRetry(() => import("@/pages/PublicPortfolioPage"));
const GithubReadmeLandingPage = lazyWithRetry(() => import("@/pages/GithubReadmeLandingPage"));
const GithubReadmeEditorPage = lazyWithRetry(() => import("@/pages/GithubReadmeEditorPage"));
const GithubReadmePreviewPage = lazyWithRetry(() => import("@/pages/GithubReadmePreviewPage"));

if (typeof window !== "undefined" && window.location.pathname === "/") {
  if (useAuthStore.getState().user) {
    void loadAppLayout().catch(() => {});
    void loadDashboard().catch(() => {});
  } else {
    void loadLanding().catch(() => {});
  }
}

function AppLayout() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AppLayoutLazy />
    </Suspense>
  );
}

function PublicLayout() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <PublicLayoutLazy />
    </Suspense>
  );
}

function AuthLayout() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AuthLayoutLazy />
    </Suspense>
  );
}

function AdminLayout() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <AdminLayoutLazy />
    </Suspense>
  );
}

function LandingRoute() {
  return (
    <Suspense fallback={<PageLoader />}>
      <LandingPage />
    </Suspense>
  );
}

function NotFoundRoute() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <NotFoundPage />
    </Suspense>
  );
}

function RootGate() {
  const status = useAuthStore((state) => state.status);
  const hasPersistedUser = useAuthStore((state) => state.user !== null);

  if (status === "guest" || (status === "loading" && !hasPersistedUser)) {
    return <LandingRoute />;
  }
  return (
    <ProtectedRoute>
      <AppLayout />
    </ProtectedRoute>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootGate />,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
    ],
  },
  {
    path: "/landing",
    element: <LandingRoute />,
    errorElement: <RouteErrorFallback />,
  },

  // Public SEO Marketing, Templates, Blog & Legal Routes
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      { path: "/ai-resume-builder", element: <AiResumeBuilderPage /> },
      { path: "/ats-resume-checker", element: <AtsResumeCheckerPage /> },
      { path: "/ai-resume-optimizer", element: <AiResumeOptimizerPage /> },
      { path: "/portfolio-builder", element: <PortfolioBuilderPublicPage /> },
      { path: "/github-readme-generator", element: <GithubReadmeGeneratorPublicPage /> },
      { path: "/resume-templates", element: <ResumeTemplatesPublicPage /> },
      { path: "/resume-templates/:slug", element: <ResumeTemplateDetailPage /> },
      { path: "/portfolio-templates", element: <PortfolioTemplatesPublicPage /> },
      { path: "/portfolio-templates/:slug", element: <PortfolioTemplateDetailPage /> },
      { path: "/pricing", element: <PricingPublicPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/contact", element: <ContactPage /> },
      { path: "/faq", element: <FaqPublicPage /> },
      { path: "/blog", element: <BlogIndexPage /> },
      { path: "/blog/:slug", element: <BlogPostPage /> },
      { path: "/privacy-policy", element: <PrivacyPolicyPage /> },
      { path: "/terms-and-conditions", element: <TermsPage /> },
      { path: "/privacy", element: <Navigate to="/privacy-policy" replace /> },
      { path: "/terms", element: <Navigate to="/terms-and-conditions" replace /> },
    ],
  },

  // Public user portfolio & template full-screen previews
  {
    path: "/p/:slug",
    element: <PublicPortfolioPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    path: "/portfolio-templates/:templateId/preview",
    element: <PortfolioPreviewPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    path: "/portfolios/:id",
    element: (
      <ProtectedRoute>
        <PortfolioPreviewPage />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
  },
  {
    path: "/github-readme/:id/preview",
    element: (
      <ProtectedRoute>
        <GithubReadmePreviewPage />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
  },
  {
    path: "/print/:id",
    element: <PrintResumePage />,
    errorElement: <RouteErrorFallback />,
  },

  // Protected Application Shell Routes
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/notifications", element: <NotificationsPage /> },
      { path: "/intelligence", element: <ResumeIntelligencePage /> },
      { path: "/plans", element: <PlansPage /> },
      { path: "/usage", element: <UsageAnalyticsPage /> },
      { path: "/support", element: <HelpSupportPage /> },
      { path: "/wizard", element: <ResumeWizardPage /> },
      { path: "/ats-check", element: <AtsCheckPage /> },
      { path: "/build", element: <ScratchBuildPage /> },
      { path: "/resumes", element: <ResumesPage /> },
      { path: "/resumes/new", element: <CreateResumePage /> },
      { path: "/resumes/:id", element: <ResumePreviewPage /> },
      { path: "/resumes/:id/edit", element: <ResumeEditorPage /> },
      { path: "/jds", element: <JDsPage /> },
      { path: "/jds/:id", element: <JDPreviewPage /> },
      { path: "/jds/:id/edit", element: <JDEditPage /> },
      { path: "/optimize", element: <OptimizationsPage /> },
      { path: "/optimize/:id", element: <OptimizeResultPage /> },
      { path: "/portfolios", element: <PortfoliosPage /> },
      { path: "/portfolios/:id/edit", element: <PortfolioEditorPage /> },
      { path: "/github-readme", element: <GithubReadmeLandingPage /> },
      { path: "/github-readme/:id/edit", element: <GithubReadmeEditorPage /> },
    ],
  },

  // Admin Login & Role-Protected Admin Console Routes
  {
    path: "/admin/login",
    element: (
      <Suspense fallback={<PageLoader fullScreen />}>
        <AdminLoginPage />
      </Suspense>
    ),
    errorElement: <RouteErrorFallback />,
  },
  {
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      { path: "/admin", element: <Navigate to="/admin/dashboard" replace /> },
      {
        path: "/admin/dashboard",
        element: (
          <AdminRoute permission="dashboard:read">
            <AdminDashboardPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/users",
        element: (
          <AdminRoute permission="users:read">
            <AdminUsersPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/users/:id",
        element: (
          <AdminRoute permission="users:read">
            <AdminUserDetailPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/resumes",
        element: (
          <AdminRoute permission="resumes:read">
            <AdminResumesPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/resumes/:id",
        element: (
          <AdminRoute permission="resumes:read">
            <AdminResumeDetailPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/portfolios",
        element: (
          <AdminRoute permission="portfolios:read">
            <AdminPortfoliosPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/portfolios/:id",
        element: (
          <AdminRoute permission="portfolios:read">
            <AdminPortfolioDetailPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/readmes",
        element: (
          <AdminRoute permission="portfolios:read">
            <AdminReadmesPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/readmes/:id",
        element: (
          <AdminRoute permission="portfolios:read">
            <AdminReadmeDetailPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/templates",
        element: (
          <AdminRoute permission="templates:read">
            <AdminTemplatesPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/ai-usage",
        element: (
          <AdminRoute permission="ai_usage:read">
            <AdminAiUsagePage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/subscriptions",
        element: (
          <AdminRoute permission="subscriptions:read">
            <AdminSubscriptionsPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/analytics",
        element: (
          <AdminRoute permission="analytics:read">
            <AdminAnalyticsPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/support",
        element: (
          <AdminRoute permission="support:manage">
            <AdminSupportPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/content",
        element: (
          <AdminRoute permission="content:manage">
            <AdminContentPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/blog",
        element: (
          <AdminRoute permission="content:manage">
            <AdminBlogPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/settings",
        element: (
          <AdminRoute permission="settings:read">
            <AdminSettingsPage />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/audit-logs",
        element: (
          <AdminRoute permission="audit:read">
            <AdminAuditLogsPage />
          </AdminRoute>
        ),
      },
    ],
  },

  // Guest-only Authentication Routes
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: "/login",
        element: (
          <GuestOnlyRoute>
            <LoginPage />
          </GuestOnlyRoute>
        ),
      },
      {
        path: "/register",
        element: (
          <GuestOnlyRoute>
            <RegisterPage />
          </GuestOnlyRoute>
        ),
      },
      {
        path: "/forgot-password",
        element: (
          <GuestOnlyRoute>
            <ForgotPasswordPage />
          </GuestOnlyRoute>
        ),
      },
      {
        path: "/reset-password",
        element: (
          <GuestOnlyRoute>
            <ResetPasswordPage />
          </GuestOnlyRoute>
        ),
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundRoute />,
  },
]);
