import account from '../../assets/account.svg';
import campaign from '../../assets/campaign.svg';
import feedback from '../../assets/feedback.svg';
import forecast from '../../assets/forecast.svg';
import home from '../../assets/home.svg';
import managesystem from '../../assets/managesystem.svg';
import manageuser from '../../assets/manageuser.svg';
import monitor from '../../assets/monitor.svg';
import systemlog from '../../assets/systemlog.svg';
import save from '../../assets/save.svg'; // Lấy icon này từ nhánh của Uy
import type { AppUserRole } from '../../lib/rbac';

export type UserRole = AppUserRole;

export interface NavItem {
    label: string;
    path: string;
    icon: string;
}

export interface NavSection {
    sectionTitle: string;
    items: NavItem[];
}

export interface RoleNavConfig {
    local_government: NavSection[];
    admin: NavSection[];
    citizen: NavSection[];
}

export const SIDEBAR_ITEMS: RoleNavConfig = {
    local_government: [
        {
            sectionTitle: 'MENU',
            items: [
                { label: 'Dashboard', path: '/dashboard/local-government', icon: home },
                { label: 'Feedback Page', path: '/feedback', icon: feedback },
                { label: 'Forecast', path: '/forecast', icon: forecast },
                { label: 'Campaign & Activity', path: '/campaign', icon: campaign },
                { label: 'Agencies', path: '/agencies', icon: managesystem },
                { label: 'What-If Simulation', path: '/simulation', icon: monitor },
                { label: 'Reporting', path: '/reporting', icon: systemlog },
            ],
        },
        {
            sectionTitle: 'OTHERS',
            items: [
                { label: 'Local Storage', path: '/saved-scenario', icon: save },
                { label: 'Account Setting', path: '/account', icon: account },
            ],
        },
    ],
    admin: [
        {
            sectionTitle: 'MENU',
            items: [
                { label: 'Admin Dashboard', path: '/admin', icon: home },
                { label: 'Monitor Pipeline', path: '/monitor', icon: monitor },
                { label: 'Manage User', path: '/users', icon: manageuser },
                { label: 'Approve Feedback', path: '/approve-feedback', icon: feedback },
                { label: 'Manage System Service', path: '/services', icon: managesystem },
                { label: 'View System Log', path: '/logs', icon: systemlog },
            ],
        },
        {
            sectionTitle: 'OTHERS',
            items: [
                { label: 'Account Setting', path: '/account', icon: account },
            ],
        },
    ],
    citizen: [
        {
            sectionTitle: 'MENU',
            items: [
                { label: 'Dashboard', path: '/dashboard/local-government', icon: home },
                { label: 'Feedback Page', path: '/feedback', icon: feedback },
                { label: 'Forecast', path: '/forecast', icon: forecast },
                { label: 'Campaign & Activity', path: '/campaign', icon: campaign },
                { label: 'Agencies', path: '/agencies', icon: managesystem },
            ],
        },
        {
            sectionTitle: 'OTHERS',
            items: [
                { label: 'Account Setting', path: '/account', icon: account },
            ],
        },
    ],
};