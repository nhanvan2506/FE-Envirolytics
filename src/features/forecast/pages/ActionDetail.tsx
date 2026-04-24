import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './ActionDetail.css';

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

function getPriorityClass(priority: RecommendationActionItem['priority']) {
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
}

function getEffectivenessClass(score: number) {
    if (score >= 80) {
        return 'badge-high';
    }
    if (score >= 60) {
        return 'badge-effective';
    }
    return 'badge-limited';
}

function getEffectivenessLabel(score: number) {
    if (score >= 80) {
        return 'Highly Effective';
    }
    if (score >= 60) {
        return 'Effective';
    }
    return 'Limited Impact';
}

const ActionDetail = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const storedRecommendationState = useMemo(
        () => readStoredRecommendationState(),
        []
    );
    const recommendationItems = storedRecommendationState?.cards ?? [];
    const hasRecommendations = recommendationItems.length > 0;
    const action = recommendationItems.find(
        (item) => item.id === decodeURIComponent(id ?? '')
    );

    if (!hasRecommendations) {
        return (
            <div className="action-detail-container">
                <div className="error-page">
                    <p className="error-message">
                        No generated recommendation bundle is available.
                    </p>
                    <button
                        className="back-btn"
                        onClick={() => navigate('/simulation')}
                    >
                        ← Go to What-if Simulation
                    </button>
                </div>
            </div>
        );
    }

    if (!action) {
        return (
            <div className="action-detail-container">
                <div className="error-page">
                    <p className="error-message">Action not found</p>
                    <button
                        className="back-btn"
                        onClick={() => navigate('/forecast/actions')}
                    >
                        ← Back to Actions
                    </button>
                </div>
            </div>
        );
    }

    const numericScore = Number(action.score);
    const effectivenessLabel = getEffectivenessLabel(numericScore);
    const regionName =
        storedRecommendationState?.regionName ?? 'Unknown region';
    const generatedAt = storedRecommendationState?.generatedAt
        ? new Date(storedRecommendationState.generatedAt).toLocaleString()
        : 'Unavailable';
    const scenarioLabel = formatScenarioLabel(
        storedRecommendationState?.scenarioType ?? 'UNKNOWN_SCENARIO'
    );

    return (
        <div className="action-detail-container">
            <button
                className="back-btn"
                onClick={() => navigate('/forecast/actions')}
            >
                ← Back to Actions
            </button>

            <div className="detail-header">
                <div className="header-top">
                    <h1 className="detail-title">{action.title}</h1>
                    <button
                        className="save-btn"
                        onClick={() =>
                            window.sessionStorage.setItem(
                                `${STORAGE_KEY}:${action.id}`,
                                JSON.stringify(action)
                            )
                        }
                    >
                        Save
                    </button>
                </div>

                <div className="badge-row">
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
                    <span className="agency-badge">Score {action.score}</span>
                </div>
            </div>

            <div className="content-sections">
                <div className="detail-section">
                    <h2>Overview & Trigger</h2>
                    <div className="section-content">
                        <div className="content-section">
                            <h3 className="section-label">Description</h3>
                            <p className="section-text">{action.summary}</p>
                        </div>
                        <div className="content-section">
                            <h3 className="section-label">
                                Why This Was Recommended
                            </h3>
                            <p className="section-text">{action.rationale}</p>
                        </div>
                    </div>
                </div>

                <div className="detail-section">
                    <h2>Effectiveness Analysis</h2>
                    <div className="section-content">
                        <div className="content-section">
                            <h3 className="section-label">Projected Impact</h3>
                            <p className="section-text">
                                Ranked #{action.rank} for {regionName} with a
                                score of {action.score}. Severity signal:{' '}
                                {action.trace.severity ?? 'N/A'}.
                            </p>
                        </div>
                        <div className="content-section">
                            <h3 className="section-label">Generated Context</h3>
                            <p className="section-text">
                                Scenario: {scenarioLabel}. Generated at:{' '}
                                {generatedAt}.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="detail-section">
                    <h2>Implementation Steps</h2>
                    <div className="section-content">
                        <div className="content-section">
                            <h3 className="section-label">Suggested Actions</h3>
                            <ul className="procedures-list">
                                {action.actions.map((step) => (
                                    <li key={step}>{step}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="content-section">
                            <h3 className="section-label">Generation Trace</h3>
                            <ul className="procedures-list">
                                <li>Category: {action.category}</li>
                                <li>
                                    Generator:{' '}
                                    {action.trace.generator_model ??
                                        'rule-based-v1'}
                                </li>
                                <li>
                                    Judge:{' '}
                                    {action.trace.judge_model ?? 'Not used'}
                                </li>
                                <li>
                                    Scenario type:{' '}
                                    {action.trace.scenario_type ??
                                        storedRecommendationState?.scenarioType ??
                                        'Unknown'}
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActionDetail;
