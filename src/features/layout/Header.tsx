import React, { useEffect, useRef, useState } from 'react';
import { FiMenu } from 'react-icons/fi';
import notificationIcon from '../../assets/notificationn.svg';
import ThemeToggle from '../../components/ThemeToggle';
import UserAvatar from '../../components/UserAvatar';
import { useUser } from '../../context/UserContext';
import './layout.css';

interface HeaderProps {
    onToggleSidebar: () => void;
    isSidebarVisible: boolean;
}

const Header: React.FC<HeaderProps> = ({
    onToggleSidebar,
    isSidebarVisible,
}) => {
    const { user, loading } = useUser();
    const [showNotifications, setShowNotifications] = useState(false);
    const notificationRef = useRef<HTMLDivElement>(null);

    const displayName = user
        ? `${user.first_name} ${user.last_name}`
        : loading
          ? 'Loading...'
          : 'Unknown User';

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target as Node)
            ) {
                setShowNotifications(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <header className="header">
            <button
                className="header__menu-toggle"
                onClick={onToggleSidebar}
                title={isSidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
                aria-label={isSidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
            >
                <FiMenu size={24} />
            </button>

            {/* <div className="header__search">
                <input
                    type="search"
                    placeholder="Search..."
                    aria-label="Search"
                />
            </div> */}

            <div className="header__user">
                <ThemeToggle />

                <UserAvatar
                    name={displayName}
                    src={user?.avatar_url}
                    alt="User Avatar"
                    size={40}
                    className="avatar"
                />

                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 14, fontWeight: 400 }}>
                        {displayName}
                    </div>
                </div>

                <div
                    className="header__notification-wrapper"
                    ref={notificationRef}
                >
                    <button
                        title="Notifications"
                        aria-label="Notifications"
                        className="header__notification-btn"
                        onClick={() => setShowNotifications(!showNotifications)}
                    >
                        <img src={notificationIcon} alt="Notifications" />
                    </button>

                    {showNotifications && (
                        <div className="notification-popup">
                            <div className="notification-popup__header">
                                <h4>Notifications</h4>
                            </div>
                            <div className="notification-popup__body">
                                <div className="notification-item unread">
                                    <p>
                                        The system has updated the latest
                                        environmental data.
                                    </p>
                                    <span className="notification-time">
                                        Just now
                                    </span>
                                </div>
                                <div className="notification-item">
                                    <p>
                                        This week's air quality forecast report
                                        is ready.
                                    </p>
                                    <span className="notification-time">
                                        2 hours ago
                                    </span>
                                </div>
                                <div className="notification-item">
                                    <p>
                                        There are 3 new citizen feedback items
                                        waiting for approval.
                                    </p>
                                    <span className="notification-time">
                                        Yesterday
                                    </span>
                                </div>
                            </div>
                            <div className="notification-popup__footer">
                                <button>Mark all as read</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;
