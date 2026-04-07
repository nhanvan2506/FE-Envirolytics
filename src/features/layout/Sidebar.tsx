import LogOut from 'lucide-react/dist/esm/icons/log-out';
import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import logo from '../../assets/full_logo-optimized.png';
import { useUser } from '../../context/UserContext';
import { getUserRole, hasResolvedUserRole } from '../../lib/rbac';
import apiClient from '../../services/apiClient';
import './layout.css';
import { SIDEBAR_ITEMS } from './SidebarConfig';

// Resolve: Giữ lại Interface từ nhánh uy-darkmode để điều khiển ẩn/hiện
interface SidebarProps {
    isSidebarVisible: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isSidebarVisible }) => {
    const [loading, setLoading] = useState(false);
    const { user, clearUser, loading: userLoading } = useUser();

    const userRole = getUserRole(user);
    const navSections = userRole ? SIDEBAR_ITEMS[userRole] : [];

    const handleLogout = async () => {
        setLoading(true);
        try {
            await apiClient.post('/auth/logout/');
            clearUser();
            window.location.href = '/login';
        } catch (error: unknown) {
            console.error('Logout failed:', error);
            clearUser();
            window.location.href = '/login';
        } finally {
            setLoading(false);
        }
    };

    if (userLoading || (user && !hasResolvedUserRole(user))) {
        return (
            <aside className={`sidebar ${isSidebarVisible ? '' : 'hidden'}`}>
                <div className="sidebar__brand">
                    <img src={logo} alt="Envirolytic" width="180" height="61" />
                </div>
            </aside>
        );
    }

    return (
        <aside className={`sidebar ${isSidebarVisible ? '' : 'hidden'}`}>
            <div className="sidebar__brand">
                <img src={logo} alt="Envirolytic" width="180" height="61" />
            </div>

            <nav className="sidebar__nav">
                {navSections.map((section, sectionIndex) => (
                    <div key={sectionIndex}>
                        <div className="sidebar__section">
                            {section.sectionTitle}
                        </div>
                        <ul>
                            {section.items.map((item, itemIndex) => (
                                <li key={itemIndex}>
                                    <NavLink
                                        to={item.path}
                                        end={item.path === '/'}
                                        className={({ isActive }) =>
                                            isActive ? 'active' : ''
                                        }
                                    >
                                        <span className="icon">
                                            <img
                                                src={item.icon}
                                                alt={item.label}
                                            />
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
                <span>{loading ? 'Logging out...' : 'Log Out'}</span>
            </button>
        </aside>
    );
};

export default Sidebar;
