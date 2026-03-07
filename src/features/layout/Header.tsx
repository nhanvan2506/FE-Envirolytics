import React from "react";
import "./layout.css";
import ThemeToggle from "../../components/ThemeToggle";
import avatarImg from "../../assets/avatar/cow-optimized.jpg";
import notificationIcon from "../../assets/notificationn.svg";
import { FiMenu } from "react-icons/fi";

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarVisible: boolean;
}

const Header: React.FC<HeaderProps> = ({ onToggleSidebar, isSidebarVisible }) => {
  return (
    <header className="header">
      <button
        className="header__menu-toggle"
        onClick={onToggleSidebar}
        title={isSidebarVisible ? "Hide sidebar" : "Show sidebar"}
        aria-label={isSidebarVisible ? "Hide sidebar" : "Show sidebar"}
      >
        <FiMenu size={24} />
      </button>

      <div className="header__search">
        <input type="search" placeholder="Search..." aria-label="Search" />
      </div>

      <div className="header__user">
        <ThemeToggle />
        <img
          src={avatarImg}
          alt="User Avatar"
          className="avatar"
          width="40"
          height="40"
        />
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 14, fontWeight: 400 }}>uyhunghang</div>
        </div>
        <button
          title="Notifications"
          aria-label="Notifications"
          className="header__notification-btn"
        >
          <img src={notificationIcon} alt="Notifications" />
        </button>
      </div>
    </header>
  );
};

export default Header;
