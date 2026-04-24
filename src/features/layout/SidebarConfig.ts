import account from '../../assets/account.svg';
import campaign from '../../assets/campaign.svg';
import feedback from '../../assets/feedback.svg';
import forecast from '../../assets/forecast.svg';
import home from '../../assets/home.svg';
import managesystem from '../../assets/managesystem.svg';
import manageuser from '../../assets/manageuser.svg';
import monitor from '../../assets/monitor.svg';
import save from '../../assets/save.svg';
import systemlog from '../../assets/systemlog.svg';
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
                {
                    label: 'Dashboard',
                    path: '/dashboard/local-government',
                    icon: home,
                },
                { label: 'Feedback Page', path: '/feedback', icon: feedback },
                { label: 'Forecast', path: '/forecast', icon: forecast },
                {
                    label: 'Campaign & Activity',
                    path: '/campaign',
                    icon: campaign,
                },
                { label: 'Agencies', path: '/agencies', icon: managesystem },
                {
                    label: 'What-If Simulation',
                    path: '/simulation',
                    icon: monitor,
                },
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
                {
                    label: 'System Overview',
                    path: '/admin/overview',
                    icon: home,
                },
                {
                    label: 'Services Control',
                    path: '/admin/services',
                    icon: managesystem,
                },
                {
                    label: 'Pipelines Monitoring',
                    path: '/admin/pipelines',
                    icon: monitor,
                },
                {
                    label: 'System Metrics',
                    path: '/admin/metrics',
                    icon: monitor,
                },
                {
                    label: 'Approve Feedback',
                    path: '/admin/approve-feedback',
                    icon: feedback,
                },
                {
                    label: 'Agencies',
                    path: '/agencies',
                    icon: managesystem,
                },
                {
                    label: 'Manage User',
                    path: '/users',
                    icon: manageuser,
                },
                {
                    label: 'Audit Logs',
                    path: '/admin/audit-logs',
                    icon: systemlog,
                },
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
                {
                    label: 'Dashboard',
                    path: '/dashboard/local-government',
                    icon: home,
                },
                { label: 'Feedback Page', path: '/feedback', icon: feedback },
                { label: 'Forecast', path: '/forecast', icon: forecast },
                {
                    label: 'Campaign & Activity',
                    path: '/campaign',
                    icon: campaign,
                },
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
