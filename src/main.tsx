/**
 * نقطه ورود اصلی برنامه React و تعریف مسیرها
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import "@vly-ai/integrations";
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { AppSettingsEffect } from "@/components/AppSettingsEffect";
import { SupportChatWidget } from "@/components/SupportChatWidget";
import { VlyToolbar } from "./components/vly-toolbar-readonly.tsx";
import { InstrumentationProvider } from "@/instrumentation.tsx";
import SocialIntegrationPage from "./pages/crm/marketing/SocialIntegrationPage";
import SurveysPage from "./pages/crm/marketing/SurveysPage";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { DEFAULT_THEME, THEME_IDS } from "@/lib/themes";
import { ThemeProvider } from "next-themes";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from "react-router";
import "./index.css";
import "./types/global.d.ts";

// Pages are imported statically (no runtime dynamic imports): the platform's
// dev server intermittently fails to serve lazy chunks right after file
// syncs, which surfaced as "Failed to fetch dynamically imported module".
import Landing from "./pages/public/Landing.tsx";
import AuthPage from "./pages/public/Auth.tsx";
import Dashboard from "./pages/customer/Dashboard.tsx";
import ProfilePage from "./pages/customer/ProfilePage.tsx";
import NotificationsPage from "./pages/customer/NotificationsPage.tsx";
import Catalog from "./pages/public/Catalog.tsx";
import ItemDetail from "./pages/public/ItemDetail.tsx";
import PublicSurveyPage from "./pages/public/PublicSurveyPage.tsx";
import Checkout from "./pages/customer/Checkout.tsx";
import Community from "./pages/customer/Community.tsx";
import Inbox from "./pages/customer/Inbox.tsx";
import Chat from "./pages/customer/Chat.tsx";
import Tickets from "./pages/customer/Tickets.tsx";
import PaymentResult from "./pages/public/PaymentResult.tsx";
import CustomerProfile from "./pages/admin/CustomerProfile.tsx";
import SettingsPage from "./pages/admin/SettingsPage.tsx";
import AdminPage from "./pages/admin/Admin.tsx";
import Guide from "./pages/public/Guide.tsx";
import PipelinePage from "./pages/crm/PipelinePage.tsx";
import LeadsPage from "./pages/crm/LeadsPage.tsx";
import AccountsPage from "./pages/crm/AccountsPage.tsx";
import ActivitiesPage from "./pages/crm/ActivitiesPage.tsx";
import ReportsPage from "./pages/crm/ReportsPage.tsx";
import CrmContactsPage from "./pages/crm/CrmContactsPage.tsx";
import QuotesPage from "./pages/crm/QuotesPage.tsx";
import InvoicesPage from "./pages/crm/InvoicesPage.tsx";
import CampaignsPage from "./pages/crm/CampaignsPage.tsx";
import WorkflowsPage from "./pages/crm/WorkflowsPage.tsx";
import TemplatesPage from "./pages/crm/TemplatesPage.tsx";
import UsersPage from "./pages/admin/UsersPage.tsx";
import UserProfile from "./pages/admin/UserProfile.tsx";
import SupportQueue from "./pages/admin/SupportQueue.tsx";
import NotFound from "./pages/public/NotFound.tsx";

import ForecastingPage from "./pages/crm/sales/ForecastingPage.tsx";
import QuotasPage from "./pages/crm/sales/QuotasPage.tsx";
import TerritoriesPage from "./pages/crm/sales/TerritoriesPage.tsx";
import SubscriptionsPage from "./pages/crm/finance/SubscriptionsPage.tsx";
import ExpensesPage from "./pages/crm/finance/ExpensesPage.tsx";
import InventoryPage from "./pages/crm/finance/InventoryPage.tsx";
import KnowledgeBaseAdminPage from "./pages/crm/support/KnowledgeBaseAdminPage.tsx";
import SlaPoliciesPage from "./pages/crm/support/SlaPoliciesPage.tsx";
import NotificationsAdminPage from "./pages/admin/notifications/NotificationsAdminPage.tsx";
import KnowledgeBasePage from "./pages/public/KnowledgeBasePage.tsx";
import KnowledgeBaseArticlePage from "./pages/public/KnowledgeBaseArticlePage.tsx";
import FormBuilderPage from "./pages/crm/marketing/FormBuilderPage.tsx";
import PublicFormPage from "./pages/public/PublicFormPage.tsx";
import CallCenterPage from "./pages/crm/support/CallCenterPage.tsx";
import AccountingSyncPage from "./pages/crm/finance/AccountingSyncPage.tsx";
import ProjectsPage from "./pages/crm/productivity/ProjectsPage.tsx";
import ProjectKanbanPage from "./pages/crm/productivity/ProjectKanbanPage.tsx";
import DocumentsPage from "./pages/crm/productivity/DocumentsPage.tsx";
import ChatbotPage from "./pages/crm/ai/ChatbotPage.tsx";
import CustomDashboardPage from "./pages/crm/ai/CustomDashboardPage.tsx";

// First-run seeding, run in order: super admin account → demo catalog →
// demo data for every section. All three are idempotent, so repeated boot
// calls are harmless.
export function SeedOnBoot() {
  const ensureSuperAdmin = useMutation(api.seed.ensureSuperAdmin);
  const seedCatalog = useMutation(api.products.seedIfEmpty);
  const seedDemoData = useMutation(api.demo.seedDemoData);
  const seedCrmDemo = useMutation(api.crmSeed.seedCrmDemo);
  const seedSalesDemo = useMutation(api.crmSeed.seedSalesDemo);
  const seedSupportDemo = useMutation(api.support.seedSupportDemo);
  const seedFaqs = useMutation(api.support.seedFaqsIfEmpty);
  const seedSlides = useMutation(api.slides.seedSlides);
  // Demo data seeding can be disabled from Settings → demo data card. Real
  // content (super admin, catalog, FAQ, hero slides) always seeds.
  const settings = useQuery(api.settings.appSettings);
  const demoEnabled = settings?.demoDataEnabled !== "0";
  useEffect(() => {
    // Run every seeder independently: one failure must never leave the other
    // sections empty. Each mutation is idempotent, so repeat boots are safe.

    (async () => {
      const steps = [
        ["seed.ensureSuperAdmin", ensureSuperAdmin, true],
        ["products.seedIfEmpty", seedCatalog, true],
        ["demo.seedDemoData", seedDemoData, demoEnabled],
        ["crmSeed.seedCrmDemo", seedCrmDemo, demoEnabled],
        ["crmSeed.seedSalesDemo", seedSalesDemo, demoEnabled],
        ["support.seedSupportDemo", seedSupportDemo, demoEnabled],
        ["support.seedFaqsIfEmpty", seedFaqs, true],
        ["slides.seedSlides", seedSlides, true],
      ] as const;

      for (const [name, run, enabled] of steps) {
        if (!enabled) continue;
        try {
          await run();
        } catch (err) {
          console.warn(`[SeedOnBoot] ${name} failed:`, err);
        }
      }
    })();
  }, [
    ensureSuperAdmin,
    seedCatalog,
    seedDemoData,
    seedCrmDemo,
    seedSalesDemo,
    seedSupportDemo,
    seedFaqs,
    seedSlides,
    demoEnabled,
  ]);
  return null;
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

export function RouteSyncer() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  // Keep the user's scroll position per page ("save active position"):
  // going back/forward restores it; a fresh navigation starts at the top.
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useEffect(() => {
    const key = `scroll:${location.pathname}${location.search}`;
    if (navigationType === "POP") {
      const saved = Number(sessionStorage.getItem(key) ?? 0);
      // Restore after the new page paints (double rAF for safety).
      requestAnimationFrame(() =>
        requestAnimationFrame(() => window.scrollTo(0, saved)),
      );
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.search, navigationType]);

  useEffect(() => {
    const key = `scroll:${location.pathname}${location.search}`;
    const save = () => sessionStorage.setItem(key, String(window.scrollY));
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <VlyToolbar />
    <InstrumentationProvider>
      <ConvexAuthProvider client={convex}>
        <SeedOnBoot />
        <ThemeProvider
          attribute="class"
          defaultTheme={DEFAULT_THEME}
          themes={THEME_IDS}
          enableSystem={false}
          disableTransitionOnChange
        >
          <AppSettingsEffect />
          <BrowserRouter>
            <RouteSyncer />
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/catalog/:id" element={<ItemDetail />} />
              <Route path="/s/:id" element={<PublicSurveyPage />} />
              <Route path="/f/:slug" element={<PublicFormPage />} />
              <Route
                path="/auth"
                element={<AuthPage redirectAfterAuth="/dashboard" />}
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireAuth>
                    <ProfilePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/notifications"
                element={
                  <RequireAuth>
                    <NotificationsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/checkout/:id"
                element={
                  <RequireAuth>
                    <Checkout />
                  </RequireAuth>
                }
              />
              <Route
                path="/checkout/result"
                element={
                  <RequireAuth>
                    <PaymentResult />
                  </RequireAuth>
                }
              />
              <Route
                path="/community"
                element={
                  <RequireAuth>
                    <Community />
                  </RequireAuth>
                }
              />
              <Route
                path="/inbox"
                element={
                  <RequireAuth>
                    <Inbox />
                  </RequireAuth>
                }
              />
              <Route
                path="/chat"
                element={
                  <RequireAuth>
                    <Chat />
                  </RequireAuth>
                }
              />
              <Route
                path="/tickets"
                element={
                  <RequireAuth>
                    <Tickets />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAuth>
                    <AdminPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <RequireAuth>
                    <SettingsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <RequireAuth>
                    <NotificationsAdminPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/customer/:id"
                element={
                  <RequireAuth>
                    <CustomerProfile />
                  </RequireAuth>
                }
              />
              <Route
                path="/guide"
                element={
                  <RequireAuth>
                    <Guide />
                  </RequireAuth>
                }
              />
              <Route path="/help" element={<KnowledgeBasePage />} />
              <Route
                path="/help/:slug"
                element={<KnowledgeBaseArticlePage />}
              />
              <Route
                path="/crm/pipeline"
                element={
                  <RequireAuth>
                    <PipelinePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/leads"
                element={
                  <RequireAuth>
                    <LeadsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/accounts"
                element={
                  <RequireAuth>
                    <AccountsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/activities"
                element={
                  <RequireAuth>
                    <ActivitiesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/reports"
                element={
                  <RequireAuth>
                    <ReportsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/contacts"
                element={
                  <RequireAuth>
                    <CrmContactsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/quotes"
                element={
                  <RequireAuth>
                    <QuotesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/invoices"
                element={
                  <RequireAuth>
                    <InvoicesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/sales/forecast"
                element={
                  <RequireAuth>
                    <ForecastingPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/sales/quotas"
                element={
                  <RequireAuth>
                    <QuotasPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/territories"
                element={
                  <RequireAuth>
                    <TerritoriesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/finance/subscriptions"
                element={
                  <RequireAuth>
                    <SubscriptionsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/finance/expenses"
                element={
                  <RequireAuth>
                    <ExpensesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/finance/inventory"
                element={
                  <RequireAuth>
                    <InventoryPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/support/knowledge-base"
                element={
                  <RequireAuth>
                    <KnowledgeBaseAdminPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/support/sla"
                element={
                  <RequireAuth>
                    <SlaPoliciesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/support/call-center"
                element={
                  <RequireAuth>
                    <CallCenterPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/finance/accounting-sync"
                element={
                  <RequireAuth>
                    <AccountingSyncPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/campaigns"
                element={
                  <RequireAuth>
                    <CampaignsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/marketing/social"
                element={
                  <RequireAuth>
                    <SocialIntegrationPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/marketing/surveys"
                element={
                  <RequireAuth>
                    <SurveysPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/marketing/forms"
                element={
                  <RequireAuth>
                    <FormBuilderPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/projects"
                element={
                  <RequireAuth>
                    <ProjectsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/projects/:projectId"
                element={
                  <RequireAuth>
                    <ProjectKanbanPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/productivity/documents"
                element={
                  <RequireAuth>
                    <DocumentsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/ai/chatbot"
                element={
                  <RequireAuth>
                    <ChatbotPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/ai/dashboards"
                element={
                  <RequireAuth>
                    <CustomDashboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/workflows"
                element={
                  <RequireAuth>
                    <WorkflowsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/crm/templates"
                element={
                  <RequireAuth>
                    <TemplatesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RequireAuth>
                    <UsersPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/user/:id"
                element={
                  <RequireAuth>
                    <UserProfile />
                  </RequireAuth>
                }
              />
              <Route
                path="/support"
                element={
                  <RequireAuth>
                    <SupportQueue />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          <SupportChatWidget />
          <Toaster />
        </ThemeProvider>
      </ConvexAuthProvider>
    </InstrumentationProvider>
  </StrictMode>,
);
