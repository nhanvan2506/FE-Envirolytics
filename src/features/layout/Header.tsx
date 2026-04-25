import React, { useState, useRef, useEffect } from "react";
import "./layout.css";
import ThemeToggle from "../../components/ThemeToggle";
import avatarImg from "../../assets/avatar/cow-optimized.jpg";
import notificationIcon from "../../assets/notificationn.svg";
import { FiMenu } from "react-icons/fi";
import { useUser } from "../../context/UserContext";

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarVisible: boolean;
}

const Header: React.FC<HeaderProps> = ({ onToggleSidebar, isSidebarVisible }) => {
  const { user, loading } = useUser();
  
  // State quản lý việc hiển thị pop-up thông báo
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const displayName = user
    ? `${user.first_name} ${user.last_name}`
    : loading
      ? "Loading..."
      : "Unknown User";

  const avatarSrc =
    user?.avatar_url && user.avatar_url.trim() !== ""
      ? user.avatar_url
      : avatarImg;

  // Xử lý sự kiện click ra ngoài để đóng pop-up
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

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
          src={avatarSrc}
          alt="User Avatar"
          className="avatar"
          width="40"
          height="40"
        />
        
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 14, fontWeight: 400 }}>{displayName}</div>
        </div>

        {/* Wrapper cho Notification */}
        <div className="header__notification-wrapper" ref={notificationRef}>
          <button
            title="Notifications"
            aria-label="Notifications"
            className="header__notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <img src={notificationIcon} alt="Notifications" />
          </button>

          {/* Pop-up thông báo */}
          {showNotifications && (
            <div className="notification-popup">
              <div className="notification-popup__header">
                <h4>Notifications</h4>
              </div>
              <div className="notification-popup__body">
                {/* Các item thông báo mẫu (Có thể thay thế bằng data thật từ API) */}
                <div className="notification-item unread">
                  <p>Hệ thống vừa cập nhật dữ liệu môi trường mới nhất.</p>
                  <span className="notification-time">Vài giây trước</span>
                </div>
                <div className="notification-item">
                  <p>Báo cáo dự báo chất lượng không khí tuần này đã sẵn sàng.</p>
                  <span className="notification-time">2 giờ trước</span>
                </div>
                <div className="notification-item">
                  <p>Có 3 phản hồi mới từ người dân chờ được phê duyệt.</p>
                  <span className="notification-time">Hôm qua</span>
                </div>
              </div>
              <div className="notification-popup__footer">
                <button>Đánh dấu tất cả đã đọc</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;