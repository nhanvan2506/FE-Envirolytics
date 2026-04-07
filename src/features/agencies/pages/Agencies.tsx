import AddIcon from '@mui/icons-material/Add';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import avatarDog from '../../../assets/avatar/dog.jpg';
import avatarFox from '../../../assets/avatar/fox.jpg';
import avatarPanda from '../../../assets/avatar/panda.jpg';
import searchIcon from '../../../assets/search.svg';
import sendIcon from '../../../assets/send.svg';
import { useUser } from '../../../context/UserContext';
import {
    canAccessReporting,
    canManageAgencies,
    getUserRole,
} from '../../../lib/rbac';
import styles from './Agencies.module.css';

export interface Agency {
    id: string;
    name: string;
    logo: string;
    type: string;
    description: string;
    phone: string;
    email: string;
    location: string;
}

const mockAgencies: Agency[] = [
    {
        id: 'tuoitre',
        name: 'Tuoi Tre News',
        logo: avatarPanda,
        type: 'Emergency Agency',
        description:
            'Tuoi Tre News is a major Vietnamese news agency providing real-time updates and emergency dispatch information across the region.',
        phone: '+84 123 456 789',
        email: 'contact@tuoitre.vn',
        location: 'Ho Chi Minh City',
    },
    {
        id: 'agency-2',
        name: 'Green Relief',
        logo: avatarFox,
        type: 'Emergency Agency',
        description:
            'Green Relief coordinates rapid environmental response and community aid after natural incidents.',
        phone: '+84 987 654 321',
        email: 'info@greenrelief.org',
        location: 'Hanoi',
    },
    {
        id: 'agency-3',
        name: 'Coastal Watch',
        logo: avatarDog,
        type: 'Monitoring Agency',
        description:
            'Coastal Watch monitors shoreline conditions and provides early warnings to coastal communities.',
        phone: '+84 555 000 123',
        email: 'hello@coastalwatch.vn',
        location: 'Da Nang',
    },
];

const Agencies: React.FC = () => {
    const [query, setQuery] = useState('');
    const navigate = useNavigate();
    const { user } = useUser();
    const userRole = getUserRole(user);
    const canCreateAgency = canManageAgencies(userRole);
    const canSendReport = canAccessReporting(userRole);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return mockAgencies;
        return mockAgencies.filter((a) =>
            [a.name, a.type, a.location, a.description, a.email, a.phone]
                .join(' ')
                .toLowerCase()
                .includes(q)
        );
    }, [query]);

    return (
        <div className={styles.container}>
            <div className={styles.topBar}>
                <div className={styles.title}>Agencies</div>

                <div className={styles.searchWrapper}>
                    <input
                        className={styles.searchInput}
                        placeholder="Search Agency"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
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

            <div className={styles.grid}>
                {filtered.map((agency) => (
                    <div key={agency.id} className={styles.card}>
                        {/* Row 1: Header */}
                        <div className={styles.cardHeader}>
                            <div className={styles.leftHeader}>
                                <img
                                    src={agency.logo}
                                    alt={`${agency.name} logo`}
                                    className={styles.avatar}
                                    loading="lazy"
                                />
                                <div className={styles.agencyName}>
                                    {agency.name}
                                </div>
                            </div>
                            <div className={styles.badge}>{agency.type}</div>
                        </div>

                        {/* Row 2: Description */}
                        <div className={styles.row}>
                            <div className={styles.labelPill}>Description</div>
                            <div className={styles.content}>
                                {agency.description}
                            </div>
                        </div>

                        {/* Row 3: Contact & Location */}
                        <div className={styles.rowSplit}>
                            <div className={styles.leftGroup}>
                                <div className={styles.labelPill}>Contact</div>
                                <div className={styles.meta}>
                                    <div>{agency.phone}</div>
                                    <div className={styles.metaEmail}>
                                        {agency.email}
                                    </div>
                                </div>
                            </div>

                            <div className={styles.rightGroup}>
                                <div className={styles.labelPill}>Location</div>
                                <div className={styles.meta}>
                                    {agency.location}
                                </div>
                            </div>
                        </div>

                        {/* Row 4: Action */}
                        {canSendReport && (
                            <div className={styles.actionRow}>
                                <button className={styles.sendButton}>
                                    <img
                                        src={sendIcon}
                                        alt="send"
                                        className={styles.iconImg}
                                    />
                                    <span>Send Report</span>
                                </button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Agencies;
