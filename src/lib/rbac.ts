export type BackendUserRole =
    | 'Admin'
    | 'ADMIN'
    | 'Civilian'
    | 'Citizen'
    | 'LocalGovernment'
    | 'Local_Government'
    | string;

export type AppUserRole = 'admin' | 'citizen' | 'local_government';

export type RoleAwareUser = {
    role?: string | null;
};

export const ALL_APP_ROLES: AppUserRole[] = [
    'admin',
    'citizen',
    'local_government',
];

export const normalizeUserRole = (
    role?: BackendUserRole | null
): AppUserRole | null => {
    if (!role) {
        return null;
    }

    const normalized = String(role).trim().toLowerCase();

    switch (normalized) {
        case 'admin':
            return 'admin';
        case 'civilian':
        case 'citizen':
            return 'citizen';
        case 'localgovernment':
        case 'local_government':
        case 'local government':
            return 'local_government';
        default:
            return null;
    }
};

export const getUserRole = (
    user?: RoleAwareUser | null
): AppUserRole | null => {
    if (!user) {
        return null;
    }

    return normalizeUserRole(user.role);
};

export const hasResolvedUserRole = (user?: RoleAwareUser | null): boolean => {
    return getUserRole(user) !== null;
};

export const hasRole = (
    role: AppUserRole | null | undefined,
    allowedRoles: AppUserRole[]
): boolean => {
    if (!role) {
        return false;
    }

    return allowedRoles.includes(role);
};

export const isAdminRole = (role?: AppUserRole | null): boolean => {
    return role === 'admin';
};

export const isCitizenRole = (role?: AppUserRole | null): boolean => {
    return role === 'citizen';
};

export const isLocalGovernmentRole = (role?: AppUserRole | null): boolean => {
    return role === 'local_government';
};

export const canAccessLocalGovernmentDashboard = (
    role?: AppUserRole | null
): boolean => {
    return hasRole(role, ['local_government', 'citizen']);
};

export const canAccessAdminArea = (role?: AppUserRole | null): boolean => {
    return isAdminRole(role);
};

export const canAccessSimulation = (role?: AppUserRole | null): boolean => {
    return isLocalGovernmentRole(role);
};

export const canAccessReporting = (role?: AppUserRole | null): boolean => {
    return isLocalGovernmentRole(role);
};

export const canManageCampaign = (role?: AppUserRole | null): boolean => {
    return isLocalGovernmentRole(role);
};

export const canManageAgencies = (role?: AppUserRole | null): boolean => {
    return hasRole(role, ['admin', 'local_government']);
};

export const canModerateFeedback = (role?: AppUserRole | null): boolean => {
    return isAdminRole(role);
};

export const canViewForecastActions = (role?: AppUserRole | null): boolean => {
    return isLocalGovernmentRole(role);
};

export const canJoinActivities = (role?: AppUserRole | null): boolean => {
    return hasRole(role, ['citizen']);
};

export const getDefaultRouteForRole = (
    role?: AppUserRole | null
): string | null => {
    switch (role) {
        case 'admin':
            return '/admin';
        case 'local_government':
            return '/dashboard/local-government';
        case 'citizen':
            return '/dashboard/local-government';
        default:
            return null;
    }
};

export const canAccessPath = (
    role: AppUserRole | null | undefined,
    path: string
): boolean => {
    if (!role) {
        return false;
    }

    if (
        path === '/' ||
        path === '/account' ||
        path.startsWith('/feedback') ||
        path.startsWith('/forecast') ||
        path.startsWith('/campaign')
    ) {
        return hasRole(role, ['admin', 'citizen', 'local_government']);
    }

    if (path === '/dashboard/local-government') {
        return canAccessLocalGovernmentDashboard(role);
    }

    if (path.startsWith('/agencies/create')) {
        return canManageAgencies(role);
    }

    if (path.startsWith('/agencies')) {
        return hasRole(role, ['admin', 'citizen', 'local_government']);
    }

    if (path.startsWith('/simulation')) {
        return canAccessSimulation(role);
    }

    if (path.startsWith('/reporting')) {
        return canAccessReporting(role);
    }

    if (path.startsWith('/admin') || path.startsWith('/users')) {
        return canAccessAdminArea(role);
    }

    return false;
};
