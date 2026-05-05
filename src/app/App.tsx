import React, { Suspense, type ReactNode } from 'react';
import {
    Link,
    Navigate,
    Outlet,
    Route,
    BrowserRouter as Router,
    Routes,
} from 'react-router-dom';
import fullLogo from '../assets/full_logo-optimized.png';
import { ThemeProvider } from '../context/ThemeContext';
import { UserProvider, useUser } from '../context/UserContext/index';
import ActivateAccount from '../features/account/pages/ActivateAccount.tsx';
import ForgotPassword from '../features/account/pages/ForgotPassword.tsx';
import Login from '../features/account/pages/Login.tsx';
import Register from '../features/account/pages/Register.tsx';
import ResetPassword from '../features/account/pages/ResetPassword.tsx';
import MainLayout from '../features/layout/MainLayout';
import {
    ALL_APP_ROLES,
    getDefaultRouteForRole,
    getUserRole,
    hasResolvedUserRole,
    hasRole,
    type AppUserRole,
} from '../lib/rbac';
import './App.css';

// --- Lazy Load Components ---
const Campaign_Dashboard = React.lazy(
    () => import('../features/campaign/pages/Dashboard.tsx')
);
const LocalGovDashboard = React.lazy(
    () => import('../features/dashboard/dashboard.tsx')
);
const Campaign_Activity = React.lazy(
    () => import('../features/campaign/pages/Activity.tsx')
);
const Campaign_Activity_Create = React.lazy(
    () => import('../features/campaign/pages/ActivityCreate.tsx')
);
const Campaign_Activity_Detail = React.lazy(
    () => import('../features/campaign/pages/ActivityDetail.tsx')
);
const Campaign_Create = React.lazy(
    () => import('../features/campaign/pages/CampaignCreate.tsx')
);
const Campaign_Edit = React.lazy(
    () => import('../features/campaign/pages/CampaignEdit.tsx')
);
const Agencies = React.lazy(
    () => import('../features/agencies/pages/Agencies')
);
const AgencyCreate = React.lazy(
    () => import('../features/agencies/pages/AgencyCreate')
);
const Feedback = React.lazy(
    () => import('../features/feedback/pages/Feedback')
);
const Settings = React.lazy(() => import('../features/settings/Settings'));
const Forecast = React.lazy(() => import('../features/forecast/Forecast.tsx'));
const RecommendedAction = React.lazy(
    () => import('../features/forecast/pages/RecommendedAction.tsx')
);
const ActionDetail = React.lazy(
    () => import('../features/forecast/pages/ActionDetail.tsx')
);
const WhatIfSimulation = React.lazy(
    () => import('../features/simulation/pages/WhatIfSimulation.tsx')
);
const LandingPage = React.lazy(
    () => import('../features/public/pages/LandingPage.tsx')
);
const AdminSystemOverviewPage = React.lazy(
    () => import('../features/admin/pages/AdminSystemOverviewPage.tsx')
);
const AdminMetricsPage = React.lazy(
    () => import('../features/admin/pages/AdminMetricsPage.tsx')
);
const ManageUsers = React.lazy(
    () => import('../features/admin/pages/ManageUsers.tsx')
);
const AuditLogsPage = React.lazy(
    () => import('../features/admin/pages/AuditLogsPage.tsx')
);
const HazardDetail = React.lazy(
    () => import('../features/hazard/pages/HazardDetail.tsx')
);
const SavedScenario = React.lazy(
    () => import('../features/saved-scenario/pages/SavedScenario.tsx')
);
const ApproveFeedback = React.lazy(
    () => import('../features/admin/pages/ApproveFeedback.tsx')
);
const AdminMasterDataPage = React.lazy(
    () => import('../features/admin/pages/AdminMasterDataPage.tsx')
);
const ReportingPage = React.lazy(
    () => import('../features/reporting/pages/ReportingPage.tsx')
);
const WhatIfDetail = React.lazy(
    () => import('../features/saved-scenario/pages/WhatIfDetail.tsx')
);
const SolutionDetail = React.lazy(
    () => import('../features/hazard/pages/SolutionDetail.tsx')
);

// --- Components ---

function PageLoader() {
    return (
        <div
            style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100%',
                minHeight: '400px',
                color: '#666',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                }}
            >
                <div
                    className="spinner"
                    style={{
                        width: '40px',
                        height: '40px',
                        border: '3px solid #e0e0e0',
                        borderTopColor: '#4caf50',
                        borderRadius: '50%',
                    }}
                />
                <span>Loading...</span>
                <style>{` .spinner { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } } `}</style>
            </div>
        </div>
    );
}

// Helper to wrap components in Suspense automatically
const withSuspense = (
    Component:
        | React.LazyExoticComponent<React.ComponentType>
        | React.ComponentType
) => (
    <Suspense fallback={<PageLoader />}>
        <Component />
    </Suspense>
);

function NotFound() {
    const { user, loading } = useUser();
    const showLoginLink = !loading && !hasResolvedUserRole(user);

    return (
        <main className="not-found-page">
            <section
                className="not-found-card"
                aria-labelledby="not-found-title"
            >
                <img
                    className="not-found-logo"
                    src={fullLogo}
                    alt="Envirolytics Logo"
                />
                <p className="not-found-eyebrow">404</p>
                <h1 id="not-found-title" className="not-found-title">
                    Page not found
                </h1>
                <p className="not-found-message">
                    The page you are looking for does not exist or has been
                    moved.
                </p>
                <div className="not-found-actions">
                    <Link className="not-found-primary-link" to="/">
                        Back to home
                    </Link>
                    {showLoginLink && (
                        <Link className="not-found-secondary-link" to="/login">
                            Log in
                        </Link>
                    )}
                </div>
            </section>
        </main>
    );
}

// --- Protected Route Component ---

type RoleGuardProps = {
    allowedRoles: AppUserRole[];
    children: ReactNode;
};

const ProtectedRoute = () => {
    const { user, loading } = useUser();

    if (loading) return <PageLoader />;
    if (!user) return <Navigate to="/login" replace />;

    return <Outlet />;
};

const PublicAuthRoute = () => {
    const { user, loading } = useUser();
    const defaultRoute = getDefaultRouteForRole(getUserRole(user));

    if (loading) return <PageLoader />;
    if (user && defaultRoute) return <Navigate to={defaultRoute} replace />;
    if (user) return <Navigate to="/" replace />;

    return <Outlet />;
};

const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
    const { user, loading } = useUser();
    const role = getUserRole(user);
    const defaultRoute = getDefaultRouteForRole(role);

    if (loading) {
        return <PageLoader />;
    }

    if (!user || !hasResolvedUserRole(user)) {
        return <Navigate to="/login" replace />;
    }

    if (!hasRole(role, allowedRoles)) {
        if (!defaultRoute) {
            return <Navigate to="/login" replace />;
        }

        return <Navigate to={defaultRoute} replace />;
    }

    return <>{children}</>;
};

const withRoleGuard = (
    Component:
        | React.LazyExoticComponent<React.ComponentType>
        | React.ComponentType,
    allowedRoles: AppUserRole[]
) => (
    <RoleGuard allowedRoles={allowedRoles}>{withSuspense(Component)}</RoleGuard>
);

// --- Main App ---

function App() {
    return (
        <UserProvider>
            <ThemeProvider>
                <Router>
                    <Routes>
                        {/* Public Routes */}
                        <Route path="/" element={withSuspense(LandingPage)} />
                        <Route
                            path="/landing"
                            element={withSuspense(LandingPage)}
                        />
                        <Route element={<PublicAuthRoute />}>
                            <Route path="/login" element={<Login />} />
                            <Route path="/register" element={<Register />} />
                            <Route
                                path="/activate-account"
                                element={<ActivateAccount />}
                            />
                            <Route
                                path="/activation"
                                element={<ActivateAccount />}
                            />
                            <Route
                                path="/validation"
                                element={<ActivateAccount />}
                            />
                            <Route
                                path="/forgot-password"
                                element={<ForgotPassword />}
                            />
                            <Route
                                path="/reset-password"
                                element={<ResetPassword />}
                            />
                        </Route>

                        {/* Protected Routes (Wrapped in ProtectedRoute -> MainLayout) */}
                        <Route element={<ProtectedRoute />}>
                            <Route element={<MainLayout />}>
                                <Route
                                    path="dashboard"
                                    element={withRoleGuard(LocalGovDashboard, [
                                        'citizen',
                                        'local_government',
                                    ])}
                                />
                                <Route
                                    path="feedback"
                                    element={withRoleGuard(Feedback, [
                                        'citizen',
                                        'local_government',
                                    ])}
                                />

                                <Route path="forecast">
                                    <Route
                                        index
                                        element={withRoleGuard(Forecast, [
                                            'citizen',
                                            'local_government',
                                        ])}
                                    />
                                    <Route
                                        path="actions"
                                        element={withRoleGuard(
                                            RecommendedAction,
                                            ['local_government']
                                        )}
                                    />
                                    <Route
                                        path="actions/:id"
                                        element={withRoleGuard(ActionDetail, [
                                            'local_government',
                                        ])}
                                    />
                                </Route>

                                <Route
                                    path="hazard-detail/:id"
                                    element={withRoleGuard(HazardDetail, [
                                        'citizen',
                                        'local_government',
                                    ])}
                                />
                                <Route
                                    path="hazard-detail/:id/solution/:index"
                                    element={withRoleGuard(SolutionDetail, [
                                        'citizen',
                                        'local_government',
                                    ])}
                                />
                                <Route
                                    path="simulation"
                                    element={withRoleGuard(WhatIfSimulation, [
                                        'local_government',
                                    ])}
                                />
                                <Route
                                    path="reporting"
                                    element={withRoleGuard(ReportingPage, [
                                        'local_government',
                                    ])}
                                />
                                <Route
                                    path="saved-scenario"
                                    element={withRoleGuard(SavedScenario, [
                                        'local_government',
                                    ])}
                                />
                                <Route
                                    path="saved-scenario/what-if/:id"
                                    element={withRoleGuard(WhatIfDetail, [
                                        'local_government',
                                    ])}
                                />

                                {/* Admin Section */}
                                <Route
                                    path="admin"
                                    element={
                                        <RoleGuard allowedRoles={['admin']}>
                                            <Outlet />
                                        </RoleGuard>
                                    }
                                >
                                    <Route
                                        index
                                        element={
                                            <Navigate to="overview" replace />
                                        }
                                    />
                                    <Route
                                        path="overview"
                                        element={withSuspense(
                                            AdminSystemOverviewPage
                                        )}
                                    />
                                    <Route
                                        path="services"
                                        element={
                                            <Navigate to="overview" replace />
                                        }
                                    />
                                    <Route
                                        path="pipelines"
                                        element={
                                            <Navigate to="overview" replace />
                                        }
                                    />
                                    <Route
                                        path="metrics"
                                        element={withSuspense(AdminMetricsPage)}
                                    />
                                    <Route
                                        path="audit-logs"
                                        element={withSuspense(AuditLogsPage)}
                                    />
                                    <Route
                                        path="approve-feedback"
                                        element={withSuspense(ApproveFeedback)}
                                    />
                                    <Route
                                        path="master-data"
                                        element={withSuspense(
                                            AdminMasterDataPage
                                        )}
                                    />
                                </Route>

                                <Route
                                    path="users"
                                    element={withRoleGuard(ManageUsers, [
                                        'admin',
                                    ])}
                                />
                                <Route
                                    path="account"
                                    element={withRoleGuard(
                                        Settings,
                                        ALL_APP_ROLES
                                    )}
                                />

                                {/* Agency Routes */}
                                <Route path="agencies">
                                    <Route
                                        index
                                        element={withRoleGuard(Agencies, [
                                            'admin',
                                            'citizen',
                                            'local_government',
                                        ])}
                                    />
                                    <Route
                                        path="create"
                                        element={withRoleGuard(AgencyCreate, [
                                            'admin',
                                            'local_government',
                                        ])}
                                    />
                                    <Route
                                        path=":agencyId/edit"
                                        element={withRoleGuard(AgencyCreate, [
                                            'admin',
                                            'local_government',
                                        ])}
                                    />
                                </Route>

                                {/* Campaign Routes - Nested under 'campaign' path */}
                                <Route path="campaign">
                                    <Route
                                        index
                                        element={withRoleGuard(
                                            Campaign_Dashboard,
                                            ['citizen', 'local_government']
                                        )}
                                    />
                                    <Route
                                        path="create"
                                        element={withRoleGuard(
                                            Campaign_Create,
                                            ['local_government']
                                        )}
                                    />
                                    <Route
                                        path=":campaignId"
                                        element={withRoleGuard(
                                            Campaign_Activity,
                                            ['citizen', 'local_government']
                                        )}
                                    />
                                    <Route
                                        path=":campaignId/edit"
                                        element={withRoleGuard(Campaign_Edit, [
                                            'local_government',
                                        ])}
                                    />
                                    <Route
                                        path=":campaignId/activity/create"
                                        element={withRoleGuard(
                                            Campaign_Activity_Create,
                                            ['local_government']
                                        )}
                                    />
                                    <Route
                                        path=":campaignId/activity/:id"
                                        element={withRoleGuard(
                                            Campaign_Activity_Detail,
                                            ['citizen', 'local_government']
                                        )}
                                    />
                                </Route>
                            </Route>
                        </Route>

                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </Router>
            </ThemeProvider>
        </UserProvider>
    );
}

export default App;
