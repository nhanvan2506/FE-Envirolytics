import "./App.css";
import React, { Suspense } from "react";
import { BrowserRouter as Router, Routes, Route} from "react-router-dom";
import { ThemeProvider } from "../context/ThemeContext";
import Login from "../features/account/pages/Login.tsx";
import Register from "../features/account/pages/Register.tsx";
import MainLayout from "../features/layout/MainLayout";
import { UserProvider } from "../context/UserContext/index";

// --- Lazy Load Components ---
const Campaign_Dashboard = React.lazy(
  () => import("../features/campaign/pages/Dashboard.tsx"),
);
const LocalGovDashboard = React.lazy(
  () => import("../features/dashboard/dashboard.tsx"),
);
const Campaign_Activity = React.lazy(
  () => import("../features/campaign/pages/Activity.tsx"),
);
const Campaign_Activity_Create = React.lazy(
  () => import("../features/campaign/pages/ActivityCreate.tsx"),
);
const Campaign_Activity_Detail = React.lazy(
  () => import("../features/campaign/pages/ActivityDetail.tsx"),
);
const Campaign_Create = React.lazy(
  () => import("../features/campaign/pages/CampaignCreate.tsx"),
);
const Agencies = React.lazy(
  () => import("../features/agencies/pages/Agencies"),
);
const AgencyCreate = React.lazy(
  () => import("../features/agencies/pages/AgencyCreate"),
);
const Feedback = React.lazy(
  () => import("../features/feedback/pages/Feedback"),
);
const Settings = React.lazy(() => import("../features/settings/Settings"));
const Forecast = React.lazy(() => import("../features/forecast/Forecast.tsx"));
const RecommendedAction = React.lazy(() => import("../features/forecast/pages/RecommendedAction.tsx"));
const ActionDetail = React.lazy(() => import("../features/forecast/pages/ActionDetail.tsx"));
const WhatIfSimulation = React.lazy(() => import("../features/simulation/pages/WhatIfSimulation.tsx"));
const ReportingPage = React.lazy(() => import("../features/reporting/pages/ReportingPage.tsx"));
const LandingPage = React.lazy(() => import("../features/public/pages/LandingPage.tsx"));
const AdminDashboard = React.lazy(() => import("../features/admin/pages/AdminDashboard.tsx"));
const ManageUsers = React.lazy(() => import("../features/admin/pages/ManageUsers.tsx"));
const ApproveFeedback = React.lazy(() => import("../features/admin/pages/ApproveFeedback.tsx"));
const SavedScenario = React.lazy(() => import("../features/saved-scenario/pages/SavedScenario.tsx"));
const HazardDetail = React.lazy(() => import("../features/hazard/pages/HazardDetail.tsx"));
const SolutionDetail = React.lazy(() => import("../features/hazard/pages/SolutionDetail.tsx"));

// --- Components ---

function PageLoader() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        minHeight: "400px",
        color: "#666",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <div
          className="spinner"
          style={{
            width: "40px",
            height: "40px",
            border: "3px solid #e0e0e0",
            borderTopColor: "#4caf50",
            borderRadius: "50%",
          }}
        />
        <span>Loading...</span>
        <style>{` .spinner { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } } `}</style>
      </div>
    </div>
  );
}

// Helper to wrap components in Suspense automatically
// This keeps your Route definitions clean!
const withSuspense = (
  Component:
    | React.LazyExoticComponent<React.ComponentType>
    | React.ComponentType,
) => (
  <Suspense fallback={<PageLoader />}>
    <Component />
  </Suspense>
);

function SimplePage({ title }: { title: string }) {
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      <p>
        This is a placeholder page for "{title}". Replace with real components.
      </p>
    </div>
  );
}

function NotFound() {
  return (
    <div className="p-6 text-center text-red-500 font-bold">
      404 - Page not found
    </div>
  );
}

// --- Main App ---

function App() {
  return (
    <UserProvider>
      <ThemeProvider>
        <Router>
          <Routes>
            {/* --- Public Routes --- */}
            <Route path="/landing" element={withSuspense(LandingPage)} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* --- Protected Routes (Wrapped in MainLayout) --- */}
            <Route element={<MainLayout />}>
              
              {/* Dashboard & Home */}
              <Route index element={withSuspense(AdminDashboard)} />
              <Route path="dashboard/local-government" element={withSuspense(LocalGovDashboard)} />
              <Route path="monitor" element={<SimplePage title="Monitor Pipeline" />} />
              <Route path="moderate" element={<SimplePage title="Moderate Feedback" />} />
              <Route path="feedback" element={withSuspense(Feedback)} />
              
              {/* Forecast & Actions */}
              <Route path="forecast">
                <Route index element={withSuspense(Forecast)} />
                <Route path="actions" element={withSuspense(RecommendedAction)} />
                <Route path="actions/:id" element={withSuspense(ActionDetail)} />
              </Route>
              
              <Route path="hazard-detail/:id" element={withSuspense(HazardDetail)} />
              <Route path="hazard-detail/:id/solution/:index" element={withSuspense(SolutionDetail)} />
              
              <Route path="simulation" element={withSuspense(WhatIfSimulation)} />
              <Route path="reporting" element={withSuspense(ReportingPage)} />
              <Route path="saved-scenario" element={withSuspense(SavedScenario)} />

              {/* System Management */}
              <Route path="logs" element={<SimplePage title="View System Log" />} />
              <Route path="services" element={<SimplePage title="Manage System Service" />} />
              <Route path="users" element={withSuspense(ManageUsers)} />
              <Route path="approve-feedback" element={withSuspense(ApproveFeedback)} />
              <Route path="account" element={withSuspense(Settings)} />

              {/* Agency Routes */}
              <Route path="agencies">
                <Route index element={withSuspense(Agencies)} />
                <Route path="create" element={withSuspense(AgencyCreate)} />
              </Route>

              {/* Campaign Routes (From Main Branch) */}
              <Route path="campaign">
                <Route index element={withSuspense(Campaign_Dashboard)} />
                <Route path="create" element={withSuspense(Campaign_Create)} />
                <Route path=":campaignId" element={withSuspense(Campaign_Activity)} />
                <Route path=":campaignId/activity/create" element={withSuspense(Campaign_Activity_Create)} />
                <Route path=":campaignId/activity/:id" element={withSuspense(Campaign_Activity_Detail)} />
              </Route>

              {/* 404 Page */}
              <Route path="*" element={<NotFound />} />

            </Route>
          </Routes>
        </Router>
      </ThemeProvider>
    </UserProvider>
  );
}

export default App;