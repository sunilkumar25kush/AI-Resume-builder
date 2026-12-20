/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from "react";
import { Navigate, createBrowserRouter } from "react-router";

import { PageLoader } from "@/components/common/PageLoader";
import { AdminRoute, GuestOnlyRoute, ProtectedRoute } from "@/routes/ProtectedRoute";
import { useAuthStore } from "@/stores/auth";

/*
 * Layouts are lazy too: guests on the landing page never download the app shell
 * (sidebar, radix tooltip/sheet/dropdown), and signed-in users never download
 * the marketing page.
 */
const loadAppLayout = () => import("@/layouts/AppLayout");
const loadPublicLayout = () => import("@/layouts/PublicLayout");
const loadDashboard = () => import("@/pages/DashboardPage");
const loadLanding = () => import("@/pages/LandingPage");

const AppLayoutLazy = lazy(() => loadAppLayout().then((m) => ({ default: m.AppLayout })));
const PublicLayoutLazy = lazy(() => loadPublicLayout().then((m) => ({ default: m.PublicLayout })));
const AuthLayoutLazy = lazy(() =>
  import("@/layouts/AuthLayout").then((m) => ({ default: m.AuthLayout })),
);
const AdminLayoutLazy = lazy(() =>
  import("@/layouts/AdminLayout").then((m) => ({ default: m.AdminLayout })),
);

const LandingPage = lazy(loadLanding);
const DashboardPage = lazy(loadDashboard);
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));

// Public SEO & marketing pages
const AiResumeBuilderPage = lazy(() => import("@/pages/public/AiResumeBuilderPage"));
const AtsResumeCheckerPage = lazy(() => import("@/pages/public/AtsResumeCheckerPage"));
const AiResumeOptimizerPage = lazy(() => import("@/pages/public/AiResumeOptimizerPage"));
const ResumeTemplatesPublicPage = lazy(() => import("@/pages/public/ResumeTemplatesPublicPage"));
const ResumeTemplateDetailPage = lazy(() => import("@/pages/public/ResumeTemplateDetailPage"));
const PortfolioTemplatesPublicPage = lazy(() => import("@/pages/public/PortfolioTemplatesPublicPage"));
const PortfolioTemplateDetailPage = lazy(() => import("@/pages/public/PortfolioTemplateDetailPage"));
const PortfolioBuilderPublicPage = lazy(() => import("@/pages/public/PortfolioBuilderPublicPage"));
const GithubReadmeGeneratorPublicPage = lazy(() => import("@/pages/public/GithubReadmeGeneratorPublicPage"));
const PricingPublicPage = lazy(() => import("@/pages/public/PricingPublicPage"));
const AboutPage = lazy(() =>
  import("@/pages/public/AboutContactFaqPages").then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import("@/pages/public/AboutContactFaqPages").then((m) => ({ default: m.ContactPage })),
);
const FaqPublicPage = lazy(() =>
  import("@/pages/public/AboutContactFaqPages").then((m) => ({ default: m.FaqPublicPage })),
);
const BlogIndexPage = lazy(() =>
  import("@/pages/public/BlogPages").then((m) => ({ default: m.BlogIndexPage })),
);
const BlogPostPage = lazy(() =>
  import("@/pages/public/BlogPages").then((m) => ({ default: m.BlogPostPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import("@/pages/public/LegalPages").then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() =>
  import("@/pages/public/LegalPages").then((m) => ({ default: m.TermsPage })),
);
const AdminLoginPage = lazy(() => import("@/pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage"));
const AdminUserDetailPage = lazy(() => import("@/pages/admin/AdminUserDetailPage"));
const AdminAuditLogsPage = lazy(() => import("@/pages/admin/AdminAuditLogsPage"));
const AdminSupportPage = lazy(() => import("@/pages/admin/AdminSupportPage"));
const AdminResumesPage = lazy(() => import("@/pages/admin/AdminResumesPage"));
const AdminResumeDetailPage = lazy(() => import("@/pages/admin/AdminResumeDetailPage"));
const AdminPortfoliosPage = lazy(() => import("@/pages/admin/AdminPortfoliosPage"));
const AdminPortfolioDetailPage = lazy(() => import("@/pages/admin/AdminPortfolioDetailPage"));
const AdminReadmesPage = lazy(() => import("@/pages/admin/AdminReadmesPage"));
const AdminReadmeDetailPage = lazy(() => import("@/pages/admin/AdminReadmeDetailPage"));
const AdminTemplatesPage = lazy(() => import("@/pages/admin/AdminTemplatesPage"));
const AdminAiUsagePage = lazy(() => import("@/pages/admin/AdminAiUsagePage"));
const AdminSubscriptionsPage = lazy(() => import("@/pages/admin/AdminSubscriptionsPage"));
const AdminAnalyticsPage = lazy(() => import("@/pages/admin/AdminAnalyticsPage"));
const AdminSettingsPage = lazy(() => import("@/pages/admin/AdminSettingsPage"));
const AdminBlogPage = lazy(() => import("@/pages/admin/AdminBlogPage"));
const AdminContentPage = lazy(() => import("@/pages/admin/AdminContentPage"));

// Authenticated workspace pages
const ProfilePage = lazy(() => import("@/pages/ProfilePage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const NotificationsPage = lazy(() => import("@/pages/NotificationsPage"));
const ResumeIntelligencePage = lazy(() => import("@/pages/ResumeIntelligencePage"));
const PlansPage = lazy(() => import("@/pages/PlansPage"));
const UsageAnalyticsPage = lazy(() => import("@/pages/UsageAnalyticsPage"));
const HelpSupportPage = lazy(() => import("@/pages/HelpSupportPage"));
const ResumesPage = lazy(() => import("@/pages/ResumesPage"));
const CreateResumePage = lazy(() => import("@/pages/CreateResumePage"));
const ResumePreviewPage = lazy(() => import("@/pages/ResumePreviewPage"));
const ResumeEditorPage = lazy(() => import("@/pages/ResumeEditorPage"));
const JDsPage = lazy(() => import("@/pages/JDsPage"));
const JDPreviewPage = lazy(() => import("@/pages/JDPreviewPage"));
const JDEditPage = lazy(() => import("@/pages/JDEditPage"));
const OptimizationsPage = lazy(() => import("@/pages/OptimizationsPage"));
const OptimizeResultPage = lazy(() => import("@/pages/OptimizeResultPage"));
const ResumeWizardPage = lazy(() => import("@/pages/ResumeWizardPage"));
const AtsCheckPage = lazy(() => import("@/pages/AtsCheckPage"));
const ScratchBuildPage = lazy(() => import("@/pages/ScratchBuildPage"));
const PrintResumePage = lazy(() => import("@/pages/PrintResumePage"));
const PortfoliosPage = lazy(() => import("@/pages/PortfoliosPage"));
const PortfolioPreviewPage = lazy(() => import("@/pages/PortfolioPreviewPage"));
const PortfolioEditorPage = lazy(() => import("@/pages/PortfolioEditorPage"));
const PublicPortfolioPage = lazy(() => import("@/pages/PublicPortfolioPage"));
const GithubReadmeLandingPage = lazy(() => import("@/pages/GithubReadmeLandingPage"));
const GithubReadmeEditorPage = lazy(() => import("@/pages/GithubReadmeEditorPage"));
const GithubReadmePreviewPage = lazy(() => import("@/pages/GithubReadmePreviewPage"));

if (typeof window !== "undefined" && window.location.pathname === "/") {
  if (useAuthStore.getState().user) {
    void loadAppLayout();
    void loadDashboard();
  } else {
    void loadLanding();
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
  },

  // Public SEO Marketing, Templates, Blog & Legal Routes
  {
    element: <PublicLayout />,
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
  },
  {
    path: "/portfolio-templates/:templateId/preview",
    element: <PortfolioPreviewPage />,
  },
  {
    path: "/portfolios/:id",
    element: (
      <ProtectedRoute>
        <PortfolioPreviewPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/github-readme/:id/preview",
    element: (
      <ProtectedRoute>
        <GithubReadmePreviewPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/print/:id",
    element: <PrintResumePage />,
  },

  // Protected Application Shell Routes
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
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
  },
  {
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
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
