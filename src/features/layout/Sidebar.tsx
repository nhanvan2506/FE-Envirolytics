import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import "./layout.css";
import logo from "../../assets/full_logo-optimized.png";
import type { UserRole } from "./SidebarConfig";
import { SIDEBAR_ITEMS } from "./SidebarConfig";
import LogOut from "lucide-react/dist/esm/icons/log-out";
import apiClient from "../../services/apiClient";

// Resolve: Giữ lại Interface từ nhánh uy-darkmode để điều khiển ẩn/hiện
interface SidebarProps {
  isSidebarVisible: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isSidebarVisible }) => {
  const [loading, setLoading] = useState(false);

  // Mocked user role; can be replaced with actual role from context/props
  const userRole: UserRole = "local_government"; // Change to "user" to test user view

  // Get navigation sections for the current role
  const navSections = SIDEBAR_ITEMS[userRole];

  const handleLogout = async () => {
    setLoading(true);
    try {
      await apiClient.post("/auth/logout/");
      window.location.href = "/login";
    } catch (error: any) {
      console.error("Logout failed:", error);
      window.location.href = "/login";
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className={`sidebar ${isSidebarVisible ? "" : "hidden"}`}>
      <div className="sidebar__brand">
        <img 
          src={logo} 
          alt="Envirolytic" 
          width="180" 
          height="61"
        />
      </div>

      <nav className="sidebar__nav">
        {navSections.map((section, sectionIndex) => (
          <div key={sectionIndex}>
            <div className="sidebar__section">{section.sectionTitle}</div>
            <ul>
              {section.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <NavLink
                    to={item.path}
                    end={item.path === "/"}
                    className={({ isActive }) => (isActive ? "active" : "")}
                  >
                    <span className="icon">
                      <img src={item.icon} alt={item.label} />
                    </span>
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <button
        className="sidebar__logout"
        onClick={handleLogout}
        disabled={loading}
      >
        <LogOut size={18} />
        <span>{loading ? "Logging out..." : "Log Out"}</span>
      </button>
    </aside>
  );
};

export default Sidebar;