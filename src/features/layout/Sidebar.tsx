import React from "react";
import { NavLink } from "react-router-dom";
import "./layout.css";
import logo from "../../assets/full_logo-optimized.png";
import type { UserRole } from "./SidebarConfig";
import { SIDEBAR_ITEMS } from "./SidebarConfig";
import LogOut from "lucide-react/dist/esm/icons/log-out";

interface SidebarProps {
  isSidebarVisible: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isSidebarVisible }) => {
  // Mocked user role; can be replaced with actual role from context/props
  const userRole: UserRole = "local_government";

  // Get navigation sections for the current role
  const navSections = SIDEBAR_ITEMS[userRole];

  const handleLogout = () => {
    // TODO: Implement actual logout logic
    console.log("Logout clicked");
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
            {/* Render divider between sections, but not after the last one */}
            {sectionIndex < navSections.length - 1}
          </div>
        ))}
      </nav>

      <button className="sidebar__logout" onClick={handleLogout}>
        <LogOut size={18} />
        <span>Log Out</span>
      </button>
    </aside>
  );
};

export default Sidebar;
