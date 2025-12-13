import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "../features/account/pages/Login.tsx";
import Register from "../features/account/pages/Register.tsx";
import MainLayout from "../features/layout/MainLayout";
import Campaign_Dashboard from "../features/campaign/pages/Dashboard.tsx";
import LocalGovDashboard from "../features/dashboard/dashboard.tsx";
import Campaign_Activity from "../features/campaign/pages/Activity.tsx";
import Campaign_Activity_Create from "../features/campaign/pages/ActivityCreate.tsx";
import Campaign_Activity_Detail from "../features/campaign/pages/ActivityDetail.tsx";
import Campaign_Create from "../features/campaign/pages/CampaignCreate.tsx";
import Agencies from "../features/agencies/pages/Agencies";
import AgencyCreate from "../features/agencies/pages/AgencyCreate";
import Feedback from "../features/feedback/pages/Feedback";
import Settings from "../features/settings/Settings";
import Forecast from "../features/forecast/Forecast.tsx";

function App() {
  return (
    <Router>
      <Routes>
        {/* Public / auth pages (no sidebar/header) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected / app pages inside MainLayout */}
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="dashboard/local-government" element={<LocalGovDashboard />} />
          <Route
            path="monitor"
            element={<SimplePage title="Monitor Pipeline" />}
          />
          <Route
            path="moderate"
            element={<SimplePage title="Moderate Feedback" />}
          />
          <Route path="feedback" element={<Feedback />} />
          <Route path="forecast" element={<Forecast />} />

          <Route path="logs" element={<SimplePage title="View System Log" />} />
          <Route
            path="services"
            element={<SimplePage title="Manage System Service" />}
          />
          <Route path="users" element={<SimplePage title="Manage User" />} />
          <Route path="account" element={<Settings />} />
          <Route path="agencies/create" element={<AgencyCreate />} />
          <Route path="agencies" element={<Agencies />} />
        </Route>

        {/* Campaign pages */}
        <Route path="/campaign" element={<MainLayout />}>
          <Route index element={<Campaign_Dashboard />} />
          <Route path="create" element={<Campaign_Create />} />
          <Route path=":campaignId" element={<Campaign_Activity />} />
          <Route
            path=":campaignId/activity/create"
            element={<Campaign_Activity_Create />}
          />
          <Route
            path=":campaignId/activity/:id"
            element={<Campaign_Activity_Detail />}
          />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

function Home() {
  return (
    <div>
      <h1>Dashboard</h1>
      <p>
        Welcome to the Envirolytic dashboard. Select a page from the sidebar.
      </p>
    </div>
  );
}

function SimplePage({ title }: { title: string }) {
  return (
    <div>
      <h2>{title}</h2>
      <p>
        This is a placeholder page for "{title}". Replace with real components.
      </p>
    </div>
  );
}

function NotFound() {
  return <h2>Page not found</h2>;
}

export default App;
