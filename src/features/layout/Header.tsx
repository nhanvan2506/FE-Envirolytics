import React from 'react';
import { FiMenu } from 'react-icons/fi';
import notificationIcon from '../../assets/notificationn.svg';
import ThemeToggle from '../../components/ThemeToggle';
import UserAvatar from '../../components/UserAvatar';
import { useUser } from '../../context/UserContext'; // Từ nhánh main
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

    const displayName = user
        ? `${user.first_name} ${user.last_name}`
        : loading
          ? 'Loading...'
          : 'Unknown User';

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

            <div className="header__search">
                <input
                    type="search"
                    placeholder="Search..."
                    aria-label="Search"
                />
            </div>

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
