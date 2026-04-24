import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './RecommendedAction.css';

interface RecommendationActionTrace {
    generator_model?: string | null;
    judge_model?: string | null;
    severity?: number | null;
    scenario_type?: string | null;
}

interface RecommendationActionItem {
    id: string;
    rank: number;
    title: string;
    summary: string;
    priority: 'Low' | 'Medium' | 'High';
    score: string;
    rationale: string;
    actions: string[];
    category: string;
    trace: RecommendationActionTrace;
}

interface RecommendationActionState {
    requestId: string;
    regionName: string;
    scenarioType: string;
    generatedAt: string;
    cards: RecommendationActionItem[];
}

const STORAGE_KEY = 'envirolytics.latestSolutionsRecommendation';

function formatScenarioLabel(value: string): string {
    return value
        .toLowerCase()
        .split('_')
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(' ');
}

type SortBy = 'priority' | 'score';

const PRIORITY_ORDER: Record<RecommendationActionItem['priority'], number> = {
    High: 0,
    Medium: 1,
    Low: 2,
};

function readStoredRecommendationState(): RecommendationActionState | null {
    try {
        const rawValue = window.sessionStorage.getItem(STORAGE_KEY);
        if (!rawValue) {
            return null;
        }

        const parsedValue = JSON.parse(rawValue) as RecommendationActionState;
        if (!Array.isArray(parsedValue.cards)) {
            return null;
        }

        return parsedValue;
    } catch {
        return null;
    }
}

const RecommendedAction = () => {
    const [sortBy, setSortBy] = useState<SortBy>('priority');
    const navigate = useNavigate();

    const storedRecommendationState = useMemo(
        () => readStoredRecommendationState(),
        []
    );

    const selectedProvince =
        storedRecommendationState?.regionName ?? 'Unknown region';
    const selectedScenario =
        storedRecommendationState?.scenarioType ?? 'UNKNOWN_SCENARIO';
    const recommendationItems = useMemo(
        () => storedRecommendationState?.cards ?? [],
        [storedRecommendationState]
    );
    const hasRecommendations = recommendationItems.length > 0;
    const scenarioLabel = formatScenarioLabel(selectedScenario);

    const sortedActions = useMemo(() => {
        const actionsToSort = [...recommendationItems];

        if (sortBy === 'priority') {
            return actionsToSort.sort((a, b) => {
                const priorityCompare =
                    PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
                if (priorityCompare !== 0) {
                    return priorityCompare;
                }
                return Number(b.score) - Number(a.score);
            });
        }

        return actionsToSort.sort((a, b) => Number(b.score) - Number(a.score));
    }, [recommendationItems, sortBy]);

    const getPriorityClass = (
        priority: RecommendationActionItem['priority']
    ) => {
        switch (priority) {
            case 'High':
                return 'urgency-critical';
            case 'Medium':
                return 'urgency-medium';
            case 'Low':
                return 'urgency-low';
            default:
                return '';
        }
    };

    const getEffectivenessClass = (score: number) => {
        if (score >= 80) {
            return 'badge-high';
        }
        if (score >= 60) {
            return 'badge-effective';
        }
        return 'badge-limited';
    };

    const getEffectivenessLabel = (score: number) => {
        if (score >= 80) {
            return 'Highly Effective';
        }
        if (score >= 60) {
            return 'Effective';
        }
        return 'Limited Impact';
    };

    if (!hasRecommendations) {
        return (
            <div className="recommended-action-container">
                <div className="action-header">
                    <div className="header-content">
                        <h1 className="page-title">Recommended Action</h1>
                        <p className="page-subtitle">
                            No generated recommendation bundle is currently
                            available.
                        </p>
                    </div>
                </div>

                <div className="action-cards-list">
                    <div className="action-card">
                        <div className="card-row-2">
                            <span className="pill-label">Empty State</span>
                            <p className="action-description">
                                Generate a what-if scenario first so this page
                                can load real recommendation cards from session
                                storage.
                            </p>
                        </div>
                        <div className="card-row-3">
                            <div className="grid-col-1">
                                <span className="pill-label">Next Step</span>
                                <p className="grid-text">
                                    Open the simulation page and generate a
                                    scenario.
                                </p>
                            </div>
                            <div className="grid-col-3">
                                <button
                                    className="view-details-btn"
                                    onClick={() => navigate('/simulation')}
                                >
                                    Go to What-if Simulation
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="recommended-action-container">
            <div className="action-header">
                <div className="header-content">
                    <h1 className="page-title">Recommended Action</h1>
                    <p className="page-subtitle">
                        Scenario {scenarioLabel} for {selectedProvince}
                    </p>
                </div>

                <div className="sort-controls">
                    <span className="sort-label">Sort by:</span>
                    <button
                        className={`sort-button ${sortBy === 'priority' ? 'active' : ''}`}
                        onClick={() => setSortBy('priority')}
                    >
                        Priority
                    </button>
                    <button
                        className={`sort-button ${sortBy === 'score' ? 'active' : ''}`}
                        onClick={() => setSortBy('score')}
                    >
                        Score
                    </button>
                </div>
            </div>

            <div className="action-cards-list">
                {sortedActions.map((action) => {
                    const numericScore = Number(action.score);
                    const effectivenessLabel =
                        getEffectivenessLabel(numericScore);

                    return (
                        <div key={action.id} className="action-card">
                            <div className="card-row-1">
                                <h2 className="action-title">{action.title}</h2>
                                <div className="badge-container">
                                    <span
                                        className={`urgency-badge ${getPriorityClass(action.priority)}`}
                                    >
                                        {action.priority}
                                    </span>
                                    <span
                                        className={`effectiveness-badge ${getEffectivenessClass(numericScore)}`}
                                    >
                                        {effectivenessLabel}
                                    </span>
                                </div>
                            </div>

                            <div className="card-row-2">
                                <span className="pill-label">Description</span>
                                <p className="action-description">
                                    {action.summary}
                                </p>
                            </div>

                            <div className="card-row-3">
                                <div className="grid-col-1">
                                    <span className="pill-label">Category</span>
                                    <p className="grid-text">
                                        {action.category}
                                    </p>
                                </div>

                                <div className="grid-col-2">
                                    <span className="pill-label">Reason</span>
                                    <p className="grid-text">
                                        {action.rationale}
                                    </p>
                                </div>

                                <div className="grid-col-3">
                                    <button
                                        className="view-details-btn"
                                        onClick={() =>
                                            navigate(
                                                `/forecast/actions/${encodeURIComponent(action.id)}`
                                            )
                                        }
                                    >
                                        View Details
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default RecommendedAction;
