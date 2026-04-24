import AddIcon from '@mui/icons-material/Add';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import searchIcon from '../../../assets/search.svg';
import sendIcon from '../../../assets/send.svg';
import { useUser } from '../../../context/UserContext';
import {
    canAccessReporting,
    canManageAgencies,
    getUserRole,
} from '../../../lib/rbac';
import { listAgencies, verifyAgency } from '../../../services/agenciesService';
import type { Agency } from '../../../types/agency';
import styles from './Agencies.module.css';

interface AgenciesLocationState {
    notice?: {
        type: 'success' | 'warning';
        message: string;
    };
}

const getAgencyPhone = (agency: Agency): string => {
    return (
        agency.contactInformation.phone ??
        agency.contactInformation.phoneNumber ??
        ''
    );
};

const getAgencyDescription = (agency: Agency): string => {
    return (
        agency.contactInformation.description ??
        agency.contactInformation.contact_person ??
        agency.domain
    );
};

const getErrorMessage = (error: unknown, fallbackMessage: string): string => {
    if (
        typeof error === 'object' &&
        error !== null &&
        'response' in error &&
        typeof error.response === 'object' &&
        error.response !== null &&
        'data' in error.response
    ) {
        const responseData = error.response.data;

        if (
            typeof responseData === 'object' &&
            responseData !== null &&
            'detail' in responseData &&
            typeof responseData.detail === 'string' &&
            responseData.detail.trim().length > 0
        ) {
            return responseData.detail;
        }
    }

    return fallbackMessage;
};

const Agencies: React.FC = () => {
    const [query, setQuery] = useState('');
    const [agencies, setAgencies] = useState<Agency[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);
    const [verifyingAgencyId, setVerifyingAgencyId] = useState<string | null>(
        null
    );
    const navigate = useNavigate();
    const location = useLocation();
    const notice =
        (location.state as AgenciesLocationState | null)?.notice ?? null;
    const { user } = useUser();
    const userRole = getUserRole(user);
    const canCreateAgency = canManageAgencies(userRole);
    const canSendReport = canAccessReporting(userRole);
    const isAdmin = userRole === 'admin';

    const loadAgencies = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const directoryAgencies = await listAgencies();
            console.info('Loaded agencies for agencies page', {
                userRole,
                agencyCount: directoryAgencies.length,
            });
            setAgencies(directoryAgencies);
        } catch (loadError) {
            console.error('Failed to load agencies:', loadError);
            setError(getErrorMessage(loadError, 'Failed to load agencies'));
        } finally {
            setLoading(false);
        }
    }, [userRole]);

    useEffect(() => {
        void loadAgencies();
    }, [loadAgencies]);

    useEffect(() => {
        if (!notice) {
            return;
        }

        navigate(location.pathname, {
            replace: true,
            state: {},
        });
    }, [location.pathname, navigate, notice]);

    const pendingAgencyCount = useMemo(() => {
        return agencies.filter((agency) => !agency.isVerified).length;
    }, [agencies]);

    const filtered = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        const searchableAgencies = !normalizedQuery
            ? agencies
            : agencies.filter((agency) =>
                  [
                      agency.name,
                      agency.location,
                      getAgencyDescription(agency),
                      agency.email,
                      getAgencyPhone(agency),
                  ]
                      .join(' ')
                      .toLowerCase()
                      .includes(normalizedQuery)
              );

        if (!isAdmin) {
            return searchableAgencies;
        }

        return [...searchableAgencies].sort((leftAgency, rightAgency) => {
            if (leftAgency.isVerified === rightAgency.isVerified) {
                return leftAgency.name.localeCompare(rightAgency.name);
            }

            return leftAgency.isVerified ? 1 : -1;
        });
    }, [agencies, isAdmin, query]);

    const handleVerifyAgency = async (agencyId: string) => {
        setVerifyingAgencyId(agencyId);
        setActionError(null);
        setActionSuccess(null);

        try {
            console.info('Verifying agency from agencies page', {
                agencyId,
                userRole,
            });
            const verifiedAgency = await verifyAgency(agencyId);
            setAgencies((currentAgencies) =>
                currentAgencies.map((agency) =>
                    agency.id === verifiedAgency.id ? verifiedAgency : agency
                )
            );
            setActionSuccess(`Agency ${verifiedAgency.name} was verified.`);
        } catch (verifyError) {
            console.error('Failed to verify agency:', verifyError);
            setActionError(
                getErrorMessage(verifyError, 'Failed to verify agency')
            );
        } finally {
            setVerifyingAgencyId(null);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.topBar}>
                <div className={styles.title}>Agencies</div>

                <div className={styles.searchWrapper}>
                    <input
                        className={styles.searchInput}
                        placeholder="Search Agency"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                    <div className={styles.searchIcon}>
                        <img
                            src={searchIcon}
                            alt="search"
                            className={styles.iconImg}
                        />
                    </div>
                </div>

                {canCreateAgency && (
                    <button
                        className={styles.addButton}
                        onClick={() => navigate('/agencies/create')}
                    >
                        <AddIcon fontSize="small" />
                        <span>Add New Agency</span>
                    </button>
                )}
            </div>

            {notice && (
                <div
                    className={`${styles.notice} ${notice.type === 'warning' ? styles.noticeWarning : styles.noticeSuccess}`}
                >
                    {notice.message}
                </div>
            )}

            {isAdmin && (
                <div className={`${styles.notice} ${styles.noticeSuccess}`}>
                    {pendingAgencyCount > 0
                        ? `${pendingAgencyCount} agency ${pendingAgencyCount === 1 ? 'is' : 'are'} waiting for verification.`
                        : 'All agencies are verified.'}
                </div>
            )}

            {actionSuccess && (
                <div className={`${styles.notice} ${styles.noticeSuccess}`}>
                    {actionSuccess}
                </div>
            )}

            {loading && (
                <div className={styles.content}>Loading agencies...</div>
            )}
            {error && <div className={styles.content}>{error}</div>}
            {actionError && (
                <div className={`${styles.notice} ${styles.noticeWarning}`}>
                    {actionError}
                </div>
            )}

            {!loading && !error && (
                <div className={styles.grid}>
                    {filtered.map((agency) => (
                        <div key={agency.id} className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.leftHeader}>
                                    {agency.logoUrl ? (
                                        <img
                                            src={agency.logoUrl}
                                            alt={`${agency.name} logo`}
                                            className={styles.avatar}
                                        />
                                    ) : (
                                        <div
                                            className={styles.avatarPlaceholder}
                                        >
                                            {agency.name
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>
                                    )}
                                    <div className={styles.agencyHeading}>
                                        <div className={styles.agencyName}>
                                            {agency.name}
                                        </div>
                                        {isAdmin && (
                                            <div className={styles.statusRow}>
                                                <span
                                                    className={`${styles.badge} ${agency.isVerified ? styles.badgeVerified : styles.badgePending}`}
                                                >
                                                    {agency.isVerified
                                                        ? 'Verified'
                                                        : 'Pending verification'}
                                                </span>
                                                <span
                                                    className={`${styles.badge} ${agency.status === 'Active' ? styles.badgeActive : styles.badgeInactive}`}
                                                >
                                                    {agency.status ||
                                                        'Unknown status'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {!isAdmin && agency.isVerified && (
                                    <div
                                        className={`${styles.badge} ${styles.badgeVerified}`}
                                    >
                                        Verified Agency
                                    </div>
                                )}
                            </div>

                            <div className={styles.row}>
                                <div className={styles.labelPill}>
                                    Description
                                </div>
                                <div className={styles.content}>
                                    {getAgencyDescription(agency)}
                                </div>
                            </div>

                            <div className={styles.rowSplit}>
                                <div className={styles.leftGroup}>
                                    <div className={styles.labelPill}>
                                        Contact
                                    </div>
                                    <div className={styles.meta}>
                                        <div>
                                            {getAgencyPhone(agency) ||
                                                'No phone provided'}
                                        </div>
                                        <div className={styles.metaEmail}>
                                            {agency.email}
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.rightGroup}>
                                    <div className={styles.labelPill}>
                                        Location
                                    </div>
                                    <div className={styles.meta}>
                                        {agency.location}
                                    </div>
                                </div>
                            </div>

                            <div className={styles.actionRow}>
                                {isAdmin && !agency.isVerified && (
                                    <button
                                        className={styles.verifyButton}
                                        onClick={() =>
                                            void handleVerifyAgency(agency.id)
                                        }
                                        disabled={
                                            verifyingAgencyId === agency.id
                                        }
                                    >
                                        {verifyingAgencyId === agency.id
                                            ? 'Verifying...'
                                            : 'Verify agency'}
                                    </button>
                                )}

                                {canSendReport &&
                                    agency.acceptsSituationalReports && (
                                        <button
                                            className={styles.sendButton}
                                            onClick={() =>
                                                navigate('/reporting')
                                            }
                                        >
                                            <img
                                                src={sendIcon}
                                                alt="send"
                                                className={styles.iconImg}
                                            />
                                            <span>Send Report</span>
                                        </button>
                                    )}
                            </div>
                        </div>
                    ))}

                    {filtered.length === 0 && (
                        <div className={styles.content}>No agencies found</div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Agencies;
