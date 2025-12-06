import React from "react";
import { NavLink } from "react-router-dom";
import "./layout.css";
import logo from "../../assets/full_logo.png";
import home from "../../assets/home.svg";
import monitor from "../../assets/monitor.svg";
import moderate from "../../assets/moderate.svg";
import systemlog from "../../assets/systemlog.svg";
import managesystem from "../../assets/managesystem.svg";
import manageuser from "../../assets/manageuser.svg";
import account from "../../assets/account.svg";

const Sidebar: React.FC = () => {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <img src={logo} alt="Envirolytic" />
      </div>

      <nav className="sidebar__nav">
        <div className="sidebar__section">MENU</div>
        <ul>
          <li>
            <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={home} alt="Home" /> </span>
              <span>Main Page</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/monitor" className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={monitor} alt="Monitor" /> </span>
              <span>Monitor Pipeline</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/moderate" className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={moderate} alt="Moderate" /> </span>
              <span>Moderate Feedback</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/logs" className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={systemlog} alt="System Log" /> </span>
              <span>View System Log</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/services" className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={managesystem} alt="Manage System" /> </span>
              <span>Manage System Service</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/users" className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={manageuser} alt="Manage User" /> </span>
              <span>Manage User</span>
            </NavLink>
          </li>
        </ul>

        <div className="sidebar__section">OTHERS</div>
        <ul>
          <li>
            <NavLink to="/account" className={({ isActive }) => (isActive ? "active" : "") }>
              <span className="icon"> <img src={account} alt="Account" /> </span>
              <span>Account Setting</span>
            </NavLink>
          </li>
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
