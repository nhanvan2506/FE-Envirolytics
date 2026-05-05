import { useCallback, useMemo, useState } from 'react';
import CustomSelect from '../../../components/CustomSelect';
import DateTimeField from '../../../components/DateTimeField';
import styles from './ReportingPage.module.css';

interface SelectedAgency {
    id: string;
    name: string;
}

interface Province {
    code: number;
    name: string;
}

interface WhatIfData {
    id: string;
    name: string;
    scenario: {
        category: string;
        description: string;
    };
    results: {
        pm25: number;
        pm10: number;
        temperature: number;
        humidity: number;
    };
}

interface RecommendedAction {
    id: string;
    name: string;
    priority: 'high' | 'medium' | 'low';
    description: string;
}

// Mock Vietnam Provinces
const VIETNAM_PROVINCES: Province[] = [
    { code: 1, name: 'Hà Nội' },
    { code: 2, name: 'Hồ Chí Minh City' },
    { code: 3, name: 'Hải Phòng' },
    { code: 4, name: 'Đà Nẵng' },
    { code: 5, name: 'Cần Thơ' },
    { code: 6, name: 'Hà Giang' },
    { code: 7, name: 'Cao Bằng' },
    { code: 8, name: 'Bạc Liêu' },
    { code: 79, name: 'Ho Chi Minh City' },
];

// Mock Air Quality Data
const mockAirQualityData = {
    pm25: [45, 52, 48, 61, 55, 58, 50, 49, 53, 51, 54, 52],
    pm10: [78, 85, 82, 95, 88, 92, 85, 83, 87, 85, 89, 86],
    avgPm25: 52,
    avgPm10: 87,
    daysExceeded: 18,
    recommendation:
        'Air quality has shown moderate variation throughout the period. PM2.5 levels exceeded WHO guidelines for 18 days. Implementation of stricter traffic regulations during peak hours and industrial emission controls are recommended.',
};

// Mock Hazard Alerts Data
const mockHazardData = [
    {
        date: '2024-03-15',
        type: 'High Pollution',
        severity: 'High',
        description: 'PM2.5 exceeded 150 µg/m³',
    },
    {
        date: '2024-03-10',
        type: 'Ozone Alert',
        severity: 'Medium',
        description: 'O₃ levels elevated to 120 ppb',
    },
    {
        date: '2024-02-28',
        type: 'Dust Storm',
        severity: 'High',
        description: 'Dust storm event detected',
    },
];

// Mock Recommendations
const mockRecommendations = [
    'Increase public transportation availability during high pollution days',
    'Implement temporary traffic restrictions in industrial areas',
    'Activate air filtration systems in public buildings',
    'Issue health advisories for vulnerable populations',
    'Monitor factory emissions more frequently',
];

const ReportingPage = () => {
    const [reportName, setReportName] = useState('Environmental Impact Report');
    const [selectedRegion, setSelectedRegion] = useState('79');
    const [dateFrom, setDateFrom] = useState('2024-01-01');
    const [dateTo, setDateTo] = useState('2024-12-31');
    const [reportFormat, setReportFormat] = useState<'pdf' | 'word'>('pdf');
    const [agencyInput, setAgencyInput] = useState('');
    const [selectedAgencies, setSelectedAgencies] = useState<SelectedAgency[]>(
        []
    );

    // Forecast Data (Nested)
    const [includeForecastData, setIncludeForecastData] = useState(true);
    const [includeAirQuality, setIncludeAirQuality] = useState(true);
    const [includeTemperature, setIncludeTemperature] = useState(false);
    const [includeRainfall, setIncludeRainfall] = useState(true);

    // Hazard Alerts
    const [includeHazardAlerts, setIncludeHazardAlerts] = useState(true);

    // What-If Simulation & Recommended Actions
    const [selectedScenario, setSelectedScenario] = useState<WhatIfData | null>(
        null
    );
    const [selectedActionPlan, setSelectedActionPlan] =
        useState<RecommendedAction | null>(null);

    // Modal states
    const [showScenarioModal, setShowScenarioModal] = useState(false);
    const [showActionModal, setShowActionModal] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);

    // Load scenarios from localStorage
    const savedScenarios = useMemo(() => {
        try {
            const saved = localStorage.getItem('whatIfSimulations');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    }, []);

    // Load recommended actions from localStorage
    const savedActions = useMemo(() => {
        try {
            const saved = localStorage.getItem('recommendedActions');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    }, []);

    // Calculate total pages (A4 pages - each page fits ~3-4 sections)
    const calculateTotalPages = useCallback(() => {
        let pages = 1; // Cover page
        if (includeAirQuality) pages += 1;
        if (includeHazardAlerts) pages += 1;
        if (selectedScenario) pages += 1;
        if (selectedActionPlan) pages += 1;
        pages += 1; // Recommendations always included
        return pages;
    }, [
        includeAirQuality,
        includeHazardAlerts,
        selectedScenario,
        selectedActionPlan,
    ]);

    const totalPages = useMemo(
        () => calculateTotalPages(),
        [calculateTotalPages]
    );

    const handleNextPage = useCallback(() => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    }, [currentPage, totalPages]);

    const handlePrevPage = useCallback(() => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    }, [currentPage]);

    // Mock agencies list
    const availableAgencies = [
        { id: '1', name: 'Health Department' },
        { id: '2', name: 'Traffic Police' },
        { id: '3', name: 'Environmental Agency' },
        { id: '4', name: 'Public Works' },
        { id: '5', name: 'Urban Development' },
    ];

    const handleAddAgency = (agency: SelectedAgency) => {
        if (!selectedAgencies.find((a) => a.id === agency.id)) {
            setSelectedAgencies([...selectedAgencies, agency]);
            setAgencyInput('');
        }
    };

    const handleSelectAllAgencies = () => {
        const allAgencies = availableAgencies.filter(
            (agency) => !selectedAgencies.find((a) => a.id === agency.id)
        );
        setSelectedAgencies([...selectedAgencies, ...allAgencies]);
    };

    const handleRemoveAgency = (agencyId: string) => {
        setSelectedAgencies(selectedAgencies.filter((a) => a.id !== agencyId));
    };

    const handleSelectScenario = (scenario: WhatIfData) => {
        setSelectedScenario(scenario);
        setShowScenarioModal(false);
    };

    const handleSelectAction = (action: RecommendedAction) => {
        setSelectedActionPlan(action);
        setShowActionModal(false);
    };

    const handleGenerateReport = async () => {
        const agencyNames = selectedAgencies.map((a) => a.name).join(', ');
        const message =
            selectedAgencies.length > 0
                ? `Report sent to: ${agencyNames} (Format: ${reportFormat.toUpperCase()})`
                : `Report generated successfully! (Format: ${reportFormat.toUpperCase()})`;
        alert(message);

        // TODO: Implement actual export functionality
        if (reportFormat === 'pdf') {
            // Use html2pdf library
            console.log('Generating PDF...');
        } else if (reportFormat === 'word') {
            // Use docx library
            console.log('Generating DOCX...');
        } else if (reportFormat === 'excel') {
            // Use xlsx library
            console.log('Generating Excel...');
        }
    };

    const filteredAgencies = availableAgencies.filter(
        (agency) =>
            agency.name.toLowerCase().includes(agencyInput.toLowerCase()) &&
            !selectedAgencies.find((a) => a.id === agency.id)
    );

    return (
        <div className={styles.container}>
            {/* Page Header */}
            <div className={styles.header}>
                <h1 className={styles.title}>Report Generation</h1>
            </div>

            <div className={styles.mainGrid}>
                {/* Left Column - Configuration Panel */}
                <div className={styles.leftColumn}>
                    {/* Report Basics */}
                    <div className={styles.card}>
                        <h2 className={styles.sectionTitle}>Report Basics</h2>

                        {/* Report Name */}
                        <div className={styles.regionGroup}>
                            <label className={styles.label}>Report Name</label>
                            <input
                                type="text"
                                value={reportName}
                                onChange={(e) => setReportName(e.target.value)}
                                placeholder="Enter report name..."
                                className={styles.input}
                            />
                        </div>

                        {/* Region/City Selection */}
                        <div className={styles.regionGroup}>
                            <label className={styles.label}>Region/City</label>
                            <CustomSelect
                                value={selectedRegion}
                                onChange={setSelectedRegion}
                                options={VIETNAM_PROVINCES.map((province) => ({
                                    value: String(province.code),
                                    label: province.name,
                                }))}
                                ariaLabel="Report region"
                            />
                        </div>

                        <div className={styles.dateRangeGroup}>
                            <div className={styles.dateInput}>
                                <label className={styles.label}>From</label>
                                <DateTimeField
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) =>
                                        setDateFrom(e.target.value)
                                    }
                                />
                            </div>
                            <div className={styles.dateInput}>
                                <label className={styles.label}>To</label>
                                <DateTimeField
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Format Selection */}
                        <div className={styles.formatGroup}>
                            <label className={styles.label}>
                                Report Format
                            </label>
                            <div className={styles.formatButtons}>
                                <button
                                    className={`${styles.formatButton} ${
                                        reportFormat === 'pdf'
                                            ? styles.active
                                            : ''
                                    }`}
                                    onClick={() => setReportFormat('pdf')}
                                >
                                    <span className={styles.formatIcon}>
                                        📄
                                    </span>
                                    <span>PDF Document</span>
                                </button>
                                <button
                                    className={`${styles.formatButton} ${
                                        reportFormat === 'word'
                                            ? styles.active
                                            : ''
                                    }`}
                                    onClick={() => setReportFormat('word')}
                                >
                                    <span className={styles.formatIcon}>
                                        📝
                                    </span>
                                    <span>Word Document</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Content Inclusion */}
                    <div className={styles.card}>
                        <h2 className={styles.sectionTitle}>
                            Content Inclusion
                        </h2>

                        {/* Forecast Data (Grouped & Nested) */}
                        <div className={styles.checkboxGroup}>
                            <label className={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={includeForecastData}
                                    onChange={(e) =>
                                        setIncludeForecastData(e.target.checked)
                                    }
                                    className={styles.checkbox}
                                />
                                <span>Include Forecast Data</span>
                            </label>
                        </div>

                        {includeForecastData && (
                            <div className={styles.nestedCheckboxGroup}>
                                <div className={styles.checkboxGroup}>
                                    <label className={styles.checkboxLabel}>
                                        <input
                                            type="checkbox"
                                            checked={includeAirQuality}
                                            onChange={(e) =>
                                                setIncludeAirQuality(
                                                    e.target.checked
                                                )
                                            }
                                            className={styles.checkbox}
                                        />
                                        <span>Air Quality</span>
                                    </label>
                                </div>

                                <div className={styles.checkboxGroup}>
                                    <label className={styles.checkboxLabel}>
                                        <input
                                            type="checkbox"
                                            checked={includeTemperature}
                                            onChange={(e) =>
                                                setIncludeTemperature(
                                                    e.target.checked
                                                )
                                            }
                                            className={styles.checkbox}
                                        />
                                        <span>Temperature</span>
                                    </label>
                                </div>

                                <div className={styles.checkboxGroup}>
                                    <label className={styles.checkboxLabel}>
                                        <input
                                            type="checkbox"
                                            checked={includeRainfall}
                                            onChange={(e) =>
                                                setIncludeRainfall(
                                                    e.target.checked
                                                )
                                            }
                                            className={styles.checkbox}
                                        />
                                        <span>Rainfall</span>
                                    </label>
                                </div>
                            </div>
                        )}

                        {/* Hazard Alerts */}
                        <div className={styles.checkboxGroup}>
                            <label className={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={includeHazardAlerts}
                                    onChange={(e) =>
                                        setIncludeHazardAlerts(e.target.checked)
                                    }
                                    className={styles.checkbox}
                                />
                                <span>Hazard Alerts</span>
                            </label>
                        </div>

                        {/* What-If Simulation (Modal Button) */}
                        <div className={styles.dropdownGroup}>
                            <label className={styles.label}>
                                Include What-If Scenario
                            </label>
                            <button
                                className={styles.modalButton}
                                onClick={() => setShowScenarioModal(true)}
                            >
                                {selectedScenario
                                    ? selectedScenario.name
                                    : 'Select Scenario...'}
                            </button>
                            {selectedScenario && (
                                <button
                                    className={styles.clearButton}
                                    onClick={() => setSelectedScenario(null)}
                                >
                                    Clear Selection
                                </button>
                            )}
                        </div>

                        {/* Recommended Actions (Modal Button) */}
                        <div className={styles.dropdownGroup}>
                            <label className={styles.label}>
                                Include Action Plan
                            </label>
                            <button
                                className={styles.modalButton}
                                onClick={() => setShowActionModal(true)}
                            >
                                {selectedActionPlan
                                    ? selectedActionPlan.name
                                    : 'Select Action...'}
                            </button>
                            {selectedActionPlan && (
                                <button
                                    className={styles.clearButton}
                                    onClick={() => setSelectedActionPlan(null)}
                                >
                                    Clear Selection
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Collaboration */}
                    <div className={styles.card}>
                        <h2 className={styles.sectionTitle}>Collaboration</h2>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '12px',
                            }}
                        >
                            <label className={styles.label}>
                                Share Report via Email
                            </label>
                            <button
                                className={styles.selectAllButton}
                                onClick={handleSelectAllAgencies}
                            >
                                Select All
                            </button>
                        </div>

                        <div className={styles.tagInputContainer}>
                            <div className={styles.selectedTags}>
                                {selectedAgencies.map((agency) => (
                                    <div key={agency.id} className={styles.tag}>
                                        <span>{agency.name}</span>
                                        <button
                                            className={styles.tagRemove}
                                            onClick={() =>
                                                handleRemoveAgency(agency.id)
                                            }
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <input
                                type="text"
                                value={agencyInput}
                                onChange={(e) => setAgencyInput(e.target.value)}
                                placeholder="Search and select agencies..."
                                className={styles.tagInput}
                            />

                            {agencyInput && filteredAgencies.length > 0 && (
                                <div className={styles.dropdown}>
                                    {filteredAgencies.map((agency) => (
                                        <button
                                            key={agency.id}
                                            className={styles.dropdownItem}
                                            onClick={() =>
                                                handleAddAgency(agency)
                                            }
                                        >
                                            {agency.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action Button */}
                    <button
                        className={styles.generateButton}
                        onClick={handleGenerateReport}
                    >
                        Generate & Send Report
                    </button>
                </div>

                {/* Right Column - Live Preview */}
                <div className={styles.rightColumn}>
                    <div className={styles.previewContainer}>
                        <div className={styles.previewPaper}>
                            {/* PAGE 1: Cover Page */}
                            {currentPage === 1 && (
                                <>
                                    <div className={styles.reportHeader}>
                                        <h2 className={styles.reportTitle}>
                                            {reportName}
                                        </h2>
                                        <p className={styles.reportMeta}>
                                            {dateFrom} to {dateTo}
                                        </p>
                                        <div className={styles.reportCover}>
                                            <div className={styles.coverDetail}>
                                                <span
                                                    className={
                                                        styles.coverLabel
                                                    }
                                                >
                                                    Province
                                                </span>
                                                <span
                                                    className={
                                                        styles.coverValue
                                                    }
                                                >
                                                    {VIETNAM_PROVINCES.find(
                                                        (p) =>
                                                            p.code.toString() ===
                                                            selectedRegion
                                                    )?.name ||
                                                        'Selected Province'}
                                                </span>
                                            </div>
                                            <div className={styles.coverDetail}>
                                                <span
                                                    className={
                                                        styles.coverLabel
                                                    }
                                                >
                                                    Generated
                                                </span>
                                                <span
                                                    className={
                                                        styles.coverValue
                                                    }
                                                >
                                                    {new Date().toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className={styles.coverDetail}>
                                                <span
                                                    className={
                                                        styles.coverLabel
                                                    }
                                                >
                                                    Report Format
                                                </span>
                                                <span
                                                    className={
                                                        styles.coverValue
                                                    }
                                                >
                                                    {reportFormat.toUpperCase()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className={styles.reportFooter}>
                                        <p className={styles.footerText}>
                                            Generated by Envirolytics
                                        </p>
                                    </div>
                                </>
                            )}

                            {/* PAGE 2: Air Quality Analysis */}
                            {currentPage === 2 && includeAirQuality && (
                                <>
                                    <div className={styles.previewSection}>
                                        <h3
                                            className={
                                                styles.previewSectionTitle
                                            }
                                        >
                                            Air Quality Analysis
                                        </h3>
                                        <div className={styles.dataGrid}>
                                            <div className={styles.dataCard}>
                                                <span
                                                    className={styles.dataLabel}
                                                >
                                                    Avg PM2.5
                                                </span>
                                                <span
                                                    className={styles.dataValue}
                                                >
                                                    {mockAirQualityData.avgPm25}{' '}
                                                    µg/m³
                                                </span>
                                            </div>
                                            <div className={styles.dataCard}>
                                                <span
                                                    className={styles.dataLabel}
                                                >
                                                    Avg PM10
                                                </span>
                                                <span
                                                    className={styles.dataValue}
                                                >
                                                    {mockAirQualityData.avgPm10}{' '}
                                                    µg/m³
                                                </span>
                                            </div>
                                            <div className={styles.dataCard}>
                                                <span
                                                    className={styles.dataLabel}
                                                >
                                                    Days Exceeded
                                                </span>
                                                <span
                                                    className={styles.dataValue}
                                                >
                                                    {
                                                        mockAirQualityData.daysExceeded
                                                    }
                                                </span>
                                            </div>
                                        </div>
                                        <p className={styles.previewText}>
                                            <strong>Analysis:</strong>{' '}
                                            {mockAirQualityData.recommendation}
                                        </p>
                                    </div>
                                    <div className={styles.reportFooter}>
                                        <p className={styles.footerText}>
                                            Generated by Envirolytics
                                        </p>
                                    </div>
                                </>
                            )}

                            {/* PAGE 2 or 3: Hazard Alerts & Events */}
                            {currentPage === (includeAirQuality ? 3 : 2) &&
                                includeHazardAlerts && (
                                    <>
                                        <div className={styles.previewSection}>
                                            <h3
                                                className={
                                                    styles.previewSectionTitle
                                                }
                                            >
                                                Hazard Alerts & Events
                                            </h3>
                                            <div className={styles.hazardList}>
                                                {mockHazardData.map(
                                                    (hazard, idx) => (
                                                        <div
                                                            key={idx}
                                                            className={
                                                                styles.hazardItem
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    styles.hazardDate
                                                                }
                                                            >
                                                                {hazard.date}
                                                            </div>
                                                            <div
                                                                className={
                                                                    styles.hazardContent
                                                                }
                                                            >
                                                                <div
                                                                    className={
                                                                        styles.hazardType
                                                                    }
                                                                >
                                                                    {
                                                                        hazard.type
                                                                    }
                                                                </div>
                                                                <div
                                                                    className={`${styles.hazardSeverity} ${styles[`severity-${hazard.severity.toLowerCase()}`]}`}
                                                                >
                                                                    {
                                                                        hazard.severity
                                                                    }
                                                                </div>
                                                                <p
                                                                    className={
                                                                        styles.hazardDescription
                                                                    }
                                                                >
                                                                    {
                                                                        hazard.description
                                                                    }
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                        <div className={styles.reportFooter}>
                                            <p className={styles.footerText}>
                                                Generated by Envirolytics
                                            </p>
                                        </div>
                                    </>
                                )}

                            {/* PAGE 4 or 3+: Scenario Analysis */}
                            {selectedScenario &&
                                currentPage ===
                                    (includeAirQuality && includeHazardAlerts
                                        ? 4
                                        : includeAirQuality ||
                                            includeHazardAlerts
                                          ? 3
                                          : 2) && (
                                    <>
                                        <div className={styles.previewSection}>
                                            <h3
                                                className={
                                                    styles.previewSectionTitle
                                                }
                                            >
                                                Scenario Analysis:{' '}
                                                {selectedScenario.name}
                                            </h3>
                                            <p className={styles.previewText}>
                                                <strong>Description:</strong>{' '}
                                                {
                                                    selectedScenario.scenario
                                                        .description
                                                }
                                            </p>
                                            <div className={styles.resultsGrid}>
                                                <div
                                                    className={
                                                        styles.resultItem
                                                    }
                                                >
                                                    <span>PM2.5:</span>{' '}
                                                    {
                                                        selectedScenario.results
                                                            .pm25
                                                    }{' '}
                                                    µg/m³
                                                </div>
                                                <div
                                                    className={
                                                        styles.resultItem
                                                    }
                                                >
                                                    <span>PM10:</span>{' '}
                                                    {
                                                        selectedScenario.results
                                                            .pm10
                                                    }{' '}
                                                    µg/m³
                                                </div>
                                                <div
                                                    className={
                                                        styles.resultItem
                                                    }
                                                >
                                                    <span>Temperature:</span>{' '}
                                                    {
                                                        selectedScenario.results
                                                            .temperature
                                                    }
                                                    °C
                                                </div>
                                                <div
                                                    className={
                                                        styles.resultItem
                                                    }
                                                >
                                                    <span>Humidity:</span>{' '}
                                                    {
                                                        selectedScenario.results
                                                            .humidity
                                                    }
                                                    %
                                                </div>
                                            </div>
                                        </div>
                                        <div className={styles.reportFooter}>
                                            <p className={styles.footerText}>
                                                Generated by Envirolytics
                                            </p>
                                        </div>
                                    </>
                                )}

                            {/* PAGE 5 or Last: Action Plan */}
                            {selectedActionPlan &&
                                currentPage === totalPages - 1 && (
                                    <>
                                        <div className={styles.previewSection}>
                                            <h3
                                                className={
                                                    styles.previewSectionTitle
                                                }
                                            >
                                                Action Plan:{' '}
                                                {selectedActionPlan.name}
                                            </h3>
                                            <div
                                                className={styles.priorityBadge}
                                                data-priority={
                                                    selectedActionPlan.priority
                                                }
                                            >
                                                Priority:{' '}
                                                {selectedActionPlan.priority.toUpperCase()}
                                            </div>
                                            <p className={styles.previewText}>
                                                {selectedActionPlan.description}
                                            </p>
                                        </div>
                                        <div className={styles.reportFooter}>
                                            <p className={styles.footerText}>
                                                Generated by Envirolytics
                                            </p>
                                        </div>
                                    </>
                                )}

                            {/* LAST PAGE: Recommendations */}
                            {currentPage === totalPages && (
                                <>
                                    <div className={styles.previewSection}>
                                        <h3
                                            className={
                                                styles.previewSectionTitle
                                            }
                                        >
                                            Recommended Actions
                                        </h3>
                                        <ul
                                            className={
                                                styles.recommendationsList
                                            }
                                        >
                                            {mockRecommendations.map(
                                                (rec, idx) => (
                                                    <li
                                                        key={idx}
                                                        className={
                                                            styles.recommendationItem
                                                        }
                                                    >
                                                        {rec}
                                                    </li>
                                                )
                                            )}
                                        </ul>
                                    </div>
                                    <div className={styles.reportFooter}>
                                        <p className={styles.footerText}>
                                            Generated by Envirolytics
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Pagination Controls */}
                        <div className={styles.paginationControls}>
                            <button
                                className={styles.paginationButton}
                                onClick={handlePrevPage}
                                disabled={currentPage === 1}
                            >
                                ← Previous
                            </button>
                            <span className={styles.pageIndicator}>
                                Page {currentPage} / {totalPages}
                            </span>
                            <button
                                className={styles.paginationButton}
                                onClick={handleNextPage}
                                disabled={currentPage === totalPages}
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Scenario Modal */}
            {showScenarioModal && (
                <div
                    className={styles.modalOverlay}
                    onClick={() => setShowScenarioModal(false)}
                >
                    <div
                        className={styles.modal}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={styles.modalHeader}>
                            <h2 className={styles.modalTitle}>
                                Select What-If Scenario
                            </h2>
                            <button
                                className={styles.closeButton}
                                onClick={() => setShowScenarioModal(false)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className={styles.modalContent}>
                            {savedScenarios.length > 0 ? (
                                <div className={styles.scenarioList}>
                                    {savedScenarios.map(
                                        (scenario: WhatIfData) => (
                                            <button
                                                key={scenario.id}
                                                className={styles.scenarioItem}
                                                onClick={() =>
                                                    handleSelectScenario(
                                                        scenario
                                                    )
                                                }
                                            >
                                                <div
                                                    className={
                                                        styles.scenarioName
                                                    }
                                                >
                                                    {scenario.name}
                                                </div>
                                                <div
                                                    className={
                                                        styles.scenarioMeta
                                                    }
                                                >
                                                    {scenario.scenario.category}
                                                </div>
                                            </button>
                                        )
                                    )}
                                </div>
                            ) : (
                                <p className={styles.emptyMessage}>
                                    No saved scenarios found. Create one in
                                    What-If Simulation.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Action Modal */}
            {showActionModal && (
                <div
                    className={styles.modalOverlay}
                    onClick={() => setShowActionModal(false)}
                >
                    <div
                        className={styles.modal}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={styles.modalHeader}>
                            <h2 className={styles.modalTitle}>
                                Select Recommended Action
                            </h2>
                            <button
                                className={styles.closeButton}
                                onClick={() => setShowActionModal(false)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className={styles.modalContent}>
                            {savedActions.length > 0 ? (
                                <div className={styles.actionList}>
                                    {savedActions.map(
                                        (action: RecommendedAction) => (
                                            <button
                                                key={action.id}
                                                className={styles.actionItem}
                                                onClick={() =>
                                                    handleSelectAction(action)
                                                }
                                            >
                                                <div
                                                    className={
                                                        styles.actionHeader
                                                    }
                                                >
                                                    <div
                                                        className={
                                                            styles.actionName
                                                        }
                                                    >
                                                        {action.name}
                                                    </div>
                                                    <div
                                                        className={`${styles.priorityBadge} ${styles[`priority-${action.priority}`]}`}
                                                    >
                                                        {action.priority}
                                                    </div>
                                                </div>
                                                <div
                                                    className={
                                                        styles.actionDescription
                                                    }
                                                >
                                                    {action.description}
                                                </div>
                                            </button>
                                        )
                                    )}
                                </div>
                            ) : (
                                <p className={styles.emptyMessage}>
                                    No saved actions found. Create one in
                                    WhatIfDetail.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportingPage;
