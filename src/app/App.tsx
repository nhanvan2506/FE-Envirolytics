import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "../features/account/pages/Login.tsx";
import Register from "../features/account/pages/Register.tsx";
import MainLayout from "../features/layout/MainLayout";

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
          <Route path="monitor" element={<SimplePage title="Monitor Pipeline" />} />
          <Route path="moderate" element={<SimplePage title="Moderate Feedback" />} />
          <Route path="logs" element={<SimplePage title="View System Log" />} />
          <Route path="services" element={<SimplePage title="Manage System Service" />} />
          <Route path="users" element={<SimplePage title="Manage User" />} />
          <Route path="account" element={<SimplePage title="Account Settings" />} />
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
      <p>Welcome to the Envirolytic dashboard. Select a page from the sidebar.</p>
    </div>
  );
}

function SimplePage({ title }: { title: string }) {
  return (
    <div>
      <h2>{title}</h2>
      <p>This is a placeholder page for "{title}". Replace with real components.</p>
    </div>
  );
}

function NotFound() {
  return <h2>Page not found</h2>;
}

export default App;
