import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useUser } from '../../../context/UserContext';
import {
    previewAgencyReport,
    submitAgencyReport,
} from '../../../services/agenciesService';
import type {
    AgencyReportCreatePayload,
    AgencyReportFormat,
    AgencyReportPreviewDocumentBlock,
    AgencyReportPreviewResponse,
    AgencyReportPreviewWorkbookSheet,
} from '../../../types/agency';
import styles from './ReportingPage.module.css';

interface Province {
    code: number;
    name: string;
}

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

interface Scenario {
    id: string;
    name: string;
}

interface ActionPlan {
    id: string;
    name: string;
}

const mockScenarios: Scenario[] = [
    { id: 'none', name: 'None' },
    { id: 's1', name: 'Scenario A: High Traffic' },
    { id: 's2', name: 'Scenario B: Industrial Leak' },
    { id: 's3', name: 'Scenario C: Natural Disaster' },
];

const mockActionPlans: ActionPlan[] = [
    { id: 'none', name: 'None' },
    { id: 'a1', name: 'Plan A: Emission Control' },
    { id: 'a2', name: 'Plan B: Public Awareness' },
    { id: 'a3', name: 'Plan C: Infrastructure Upgrade' },
];

const PREVIEW_DEBOUNCE_MS = 650;

const getProvinceName = (provinceCode: string): string => {
    return (
        VIETNAM_PROVINCES.find(
            (province) => String(province.code) === provinceCode
        )?.name ?? provinceCode
    );
};

const getOptionLabel = <T extends { id: string; name: string }>(
    options: T[],
    value: string
): string => {
    return options.find((option) => option.id === value)?.name ?? '';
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

        if (typeof responseData === 'object' && responseData !== null) {
            const responseEntries = Object.values(responseData);
            const firstEntry = responseEntries[0];

            if (
                typeof firstEntry === 'string' &&
                firstEntry.trim().length > 0
            ) {
                return firstEntry;
            }

            if (
                Array.isArray(firstEntry) &&
                typeof firstEntry[0] === 'string' &&
                firstEntry[0].trim().length > 0
            ) {
                return firstEntry[0];
            }
        }
    }

    return fallbackMessage;
};

const formatPreviewTimestamp = (value: string): string => {
    if (!value) {
        return '';
    }

    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) {
        return value;
    }

    return parsedDate.toLocaleString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const formatCellValue = (value: unknown): string => {
    if (value === null || value === undefined || value === '') {
        return '—';
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return String(value);
};

interface PreviewTableRow {
    label: string;
    value: string;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const formatPreviewLabel = (value: string): string => {
    const normalizedValue = value.replace(/[_.]+/g, ' ').trim();
    if (!normalizedValue) {
        return 'Value';
    }

    return normalizedValue.replace(/\b\w/g, (character) => {
        return character.toUpperCase();
    });
};

const buildPreviewRows = (
    value: unknown,
    keyPrefix = ''
): PreviewTableRow[] => {
    if (isPlainObject(value)) {
        const entries = Object.entries(value);
        if (entries.length === 0) {
            return [
                { label: formatPreviewLabel(keyPrefix || 'Field'), value: '—' },
            ];
        }

        return entries.flatMap(([key, nestedValue]) => {
            const nextPrefix = keyPrefix ? `${keyPrefix}.${key}` : key;
            return buildPreviewRows(nestedValue, nextPrefix);
        });
    }

    if (Array.isArray(value)) {
        if (value.length === 0) {
            return [
                { label: formatPreviewLabel(keyPrefix || 'Items'), value: '—' },
            ];
        }

        return value.flatMap((entryValue, entryIndex) => {
            const nextPrefix = keyPrefix
                ? `${keyPrefix}.${entryIndex + 1}`
                : `item_${entryIndex + 1}`;
            return buildPreviewRows(entryValue, nextPrefix);
        });
    }

    return [
        {
            label: formatPreviewLabel(keyPrefix || 'Value'),
            value: formatCellValue(value),
        },
    ];
};

const getPdfBlockRows = (
    block: AgencyReportPreviewDocumentBlock
): PreviewTableRow[] => {
    if (block.type === 'list') {
        const items = block.items ?? [];
        if (items.length === 0) {
            return [{ label: 'Item', value: '—' }];
        }

        return items.map((item, itemIndex) => ({
            label: `Item ${itemIndex + 1}`,
            value: item,
        }));
    }

    if (block.type === 'json') {
        const jsonText = block.text?.trim() ?? '';
        if (!jsonText) {
            return [{ label: 'Data', value: '—' }];
        }

        try {
            return buildPreviewRows(JSON.parse(jsonText));
        } catch {
            return [{ label: 'Data', value: jsonText }];
        }
    }

    const normalizedText = block.text?.trim() ?? '';
    const textLines = normalizedText
        .split(/\n+/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

    const detailRows = textLines
        .map((line): PreviewTableRow | null => {
            const separatorIndex = line.indexOf(':');
            if (separatorIndex <= 0) {
                return null;
            }

            const label = line.slice(0, separatorIndex).trim();
            const value = line.slice(separatorIndex + 1).trim();
            if (!label || !value) {
                return null;
            }

            return {
                label: formatPreviewLabel(label),
                value,
            };
        })
        .filter((row): row is PreviewTableRow => row !== null);

    if (detailRows.length > 0) {
        return detailRows;
    }

    return [
        {
            label: formatPreviewLabel(block.label ?? 'Details'),
            value: normalizedText || '—',
        },
    ];
};

const renderPdfBlock = (
    block: AgencyReportPreviewDocumentBlock,
    index: number
): ReactElement | null => {
    if (block.type === 'heading') {
        return (
            <div
                key={`heading-${index}`}
                className={styles.previewSectionHeading}
            >
                {block.label ?? block.text ?? 'Section'}
            </div>
        );
    }

    const rows = getPdfBlockRows(block);

    return (
        <div key={`pdf-block-${index}`} className={styles.previewSection}>
            <h3 className={styles.previewSectionTitle}>
                {block.label ?? 'Section'}
            </h3>
            <div className={styles.tableWrapper}>
                <table className={styles.previewTable}>
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, rowIndex) => (
                            <tr key={`pdf-row-${index}-${rowIndex}`}>
                                <td>{row.label}</td>
                                <td>{row.value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const renderWorkbookSheet = (
    sheet: AgencyReportPreviewWorkbookSheet,
    index: number
): ReactElement => {
    return (
        <div key={`${sheet.name}-${index}`} className={styles.sheetSection}>
            <h3 className={styles.sheetTitle}>{sheet.name}</h3>
            <div className={styles.tableWrapper}>
                <table className={styles.previewTable}>
                    <thead>
                        <tr>
                            {sheet.columns.map((column) => (
                                <th key={`${sheet.name}-${column.key}`}>
                                    {column.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {sheet.rows.length > 0 ? (
                            sheet.rows.map((row, rowIndex) => (
                                <tr key={`${sheet.name}-row-${rowIndex}`}>
                                    {sheet.columns.map((column) => (
                                        <td
                                            key={`${sheet.name}-${rowIndex}-${column.key}`}
                                        >
                                            {formatCellValue(row[column.key])}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td
                                    colSpan={Math.max(sheet.columns.length, 1)}
                                    className={styles.emptyTableCell}
                                >
                                    No preview data available.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const ReportingPage = () => {
    const { user, loading: userLoading } = useUser();
    const currentUserName =
        [user?.first_name, user?.last_name]
            .map((value) => value?.trim() ?? '')
            .filter((value) => value.length > 0)
            .join(' ') ||
        user?.username?.trim() ||
        'Unknown User';
    const currentUserEmail = user?.email?.trim() ?? '';

    const [selectedRegion, setSelectedRegion] = useState('79');
    const [dateFrom, setDateFrom] = useState('2024-01-01');
    const [dateTo, setDateTo] = useState('2024-12-31');
    const [reportFormat, setReportFormat] =
        useState<AgencyReportFormat>('excel');

    const [includeForecastData, setIncludeForecastData] = useState(true);
    const [includeAirQuality, setIncludeAirQuality] = useState(true);
    const [includeTemperature, setIncludeTemperature] = useState(false);
    const [includeRainfall, setIncludeRainfall] = useState(true);
    const [includeHazardAlerts, setIncludeHazardAlerts] = useState(true);
    const [selectedScenario, setSelectedScenario] = useState('none');
    const [selectedActionPlan, setSelectedActionPlan] = useState('none');

    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [previewResponse, setPreviewResponse] =
        useState<AgencyReportPreviewResponse | null>(null);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

    const selectedRegionName = useMemo(() => {
        return getProvinceName(selectedRegion);
    }, [selectedRegion]);

    const selectedScenarioName = useMemo(() => {
        return selectedScenario === 'none'
            ? ''
            : getOptionLabel(mockScenarios, selectedScenario);
    }, [selectedScenario]);

    const selectedActionPlanName = useMemo(() => {
        return selectedActionPlan === 'none'
            ? ''
            : getOptionLabel(mockActionPlans, selectedActionPlan);
    }, [selectedActionPlan]);

    const reportPayload = useMemo<AgencyReportCreatePayload>(() => {
        const includedSections: string[] = [];

        if (includeForecastData) {
            if (includeAirQuality) {
                includedSections.push('air quality');
            }
            if (includeTemperature) {
                includedSections.push('temperature');
            }
            if (includeRainfall) {
                includedSections.push('rainfall');
            }
        }

        if (includeHazardAlerts) {
            includedSections.push('hazard alerts');
        }

        const summaryParts = [
            `Raw environmental data report for ${selectedRegionName} from ${dateFrom} to ${dateTo}.`,
            includedSections.length > 0
                ? `Included sections: ${includedSections.join(', ')}.`
                : 'No sections were selected.',
            selectedScenarioName ? `Scenario: ${selectedScenarioName}.` : '',
            selectedActionPlanName
                ? `Action plan: ${selectedActionPlanName}.`
                : '',
        ].filter(Boolean);

        return {
            title: `Environmental Raw Data Report - ${selectedRegionName}`,
            summary: summaryParts.join(' '),
            location: selectedRegionName,
            author: {
                name: currentUserName,
                email: currentUserEmail,
            },
            contactInformation: {
                region_code: selectedRegion,
                region_name: selectedRegionName,
                date_from: dateFrom,
                date_to: dateTo,
                report_format: reportFormat,
                prepared_by: currentUserName,
                author_email: currentUserEmail || 'Not available',
            },
            format: reportFormat,
            scenario: selectedScenarioName,
            actionPlan: selectedActionPlanName,
            forecastData: {
                region: {
                    code: selectedRegion,
                    name: selectedRegionName,
                },
                date_range: {
                    from: dateFrom,
                    to: dateTo,
                },
                sections: {
                    forecast_data: includeForecastData,
                    air_quality: includeForecastData && includeAirQuality,
                    temperature: includeForecastData && includeTemperature,
                    rainfall: includeForecastData && includeRainfall,
                    hazard_alerts: includeHazardAlerts,
                },
                selected_scenario: selectedScenarioName,
                selected_action_plan: selectedActionPlanName,
            },
        };
    }, [
        currentUserEmail,
        currentUserName,
        dateFrom,
        dateTo,
        includeAirQuality,
        includeForecastData,
        includeHazardAlerts,
        includeRainfall,
        includeTemperature,
        reportFormat,
        selectedActionPlanName,
        selectedRegion,
        selectedRegionName,
        selectedScenarioName,
    ]);

    useEffect(() => {
        setSubmitSuccess(null);
    }, [reportPayload]);

    useEffect(() => {
        if (userLoading) {
            return;
        }

        if (!user) {
            setPreviewResponse(null);
            setPreviewError(null);
            setPreviewLoading(false);
            return;
        }

        let isCancelled = false;
        const previewTimeout = window.setTimeout(async () => {
            setPreviewLoading(true);
            setPreviewError(null);

            try {
                const preview = await previewAgencyReport(reportPayload);
                if (isCancelled) {
                    return;
                }

                setPreviewResponse(preview);
            } catch (error) {
                if (isCancelled) {
                    return;
                }

                console.error('Failed to load report preview:', error);
                setPreviewResponse(null);
                setPreviewError(
                    getErrorMessage(error, 'Unable to load the report preview.')
                );
            } finally {
                if (!isCancelled) {
                    setPreviewLoading(false);
                }
            }
        }, PREVIEW_DEBOUNCE_MS);

        return () => {
            isCancelled = true;
            window.clearTimeout(previewTimeout);
        };
    }, [reportPayload, user, userLoading]);

    const handleGenerateReport = async () => {
        if (submitLoading || userLoading) {
            return;
        }

        if (!user) {
            setSubmitSuccess(null);
            setSubmitError(
                'Unable to determine the current author. Please sign in again.'
            );
            return;
        }

        setSubmitLoading(true);
        setSubmitError(null);
        setSubmitSuccess(null);

        try {
            await submitAgencyReport(reportPayload);
            setSubmitSuccess(
                `Raw data report generated successfully in ${reportFormat.toUpperCase()} format.`
            );
        } catch (error) {
            console.error('Failed to submit report:', error);
            setSubmitError(
                getErrorMessage(error, 'Failed to submit the report.')
            );
        } finally {
            setSubmitLoading(false);
        }
    };

    const previewContent = () => {
        if (userLoading) {
            return (
                <div className={styles.previewPlaceholder}>
                    <h3 className={styles.previewStatusTitle}>
                        Loading author profile...
                    </h3>
                    <p className={styles.previewStatusText}>
                        Preparing the current user identity for report
                        authorship.
                    </p>
                </div>
            );
        }

        if (!user) {
            return (
                <div className={styles.previewPlaceholder}>
                    <h3 className={styles.previewStatusTitle}>
                        Author information unavailable
                    </h3>
                    <p className={styles.previewStatusText}>
                        Sign in again to generate a report with the correct
                        author.
                    </p>
                </div>
            );
        }

        if (previewLoading) {
            return (
                <div className={styles.previewPlaceholder}>
                    <h3 className={styles.previewStatusTitle}>
                        Refreshing preview...
                    </h3>
                    <p className={styles.previewStatusText}>
                        Applying the latest raw data settings.
                    </p>
                </div>
            );
        }

        if (previewError) {
            return (
                <div className={styles.previewPlaceholder}>
                    <h3 className={styles.previewStatusTitle}>
                        Preview unavailable
                    </h3>
                    <p className={styles.errorMessage}>{previewError}</p>
                </div>
            );
        }

        if (!previewResponse) {
            return (
                <div className={styles.previewPlaceholder}>
                    <h3 className={styles.previewStatusTitle}>
                        Preparing preview...
                    </h3>
                    <p className={styles.previewStatusText}>
                        The server is generating your latest raw data preview.
                    </p>
                </div>
            );
        }

        const preview = previewResponse.preview;
        const isWorkbookPreview = preview.kind === 'workbook';

        return (
            <div
                className={`${styles.previewPaper} ${
                    isWorkbookPreview ? styles.previewWorkbook : ''
                }`}
            >
                <div className={styles.reportHeader}>
                    <h2 className={styles.reportTitle}>
                        {previewResponse.report.title}
                    </h2>
                    <p className={styles.reportMeta}>
                        {dateFrom} to {dateTo}
                    </p>
                    <p className={styles.reportMeta}>
                        Generated at{' '}
                        {formatPreviewTimestamp(
                            previewResponse.report.generatedAt
                        )}
                    </p>
                    <div className={styles.reportMetaGrid}>
                        <div className={styles.reportMetaCard}>
                            <span className={styles.reportMetaLabel}>
                                Prepared by
                            </span>
                            <strong className={styles.reportMetaValue}>
                                {currentUserName}
                            </strong>
                            <span className={styles.reportMetaSubtext}>
                                {currentUserEmail || 'Email unavailable'}
                            </span>
                        </div>
                        <div className={styles.reportMetaCard}>
                            <span className={styles.reportMetaLabel}>
                                Report scope
                            </span>
                            <strong className={styles.reportMetaValue}>
                                {selectedRegionName}
                            </strong>
                            <span className={styles.reportMetaSubtext}>
                                {reportFormat.toUpperCase()} raw data export
                            </span>
                        </div>
                    </div>
                </div>

                {isWorkbookPreview
                    ? preview.sheets.map((sheet, index) =>
                          renderWorkbookSheet(sheet, index)
                      )
                    : preview.blocks.map((block, index) =>
                          renderPdfBlock(block, index)
                      )}

                <div className={styles.reportFooter}>
                    <p className={styles.footerText}>
                        Prepared by {currentUserName}
                    </p>
                    <p className={styles.footerText}>
                        Generated by Envirolytics
                    </p>
                </div>
            </div>
        );
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Report Generation</h1>
            </div>

            <div className={styles.mainGrid}>
                <div className={styles.leftColumn}>
                    <div className={styles.card}>
                        <h2 className={styles.sectionTitle}>Report Basics</h2>

                        <div className={styles.regionGroup}>
                            <label className={styles.label}>Region/City</label>
                            <select
                                value={selectedRegion}
                                onChange={(event) =>
                                    setSelectedRegion(event.target.value)
                                }
                                className={styles.input}
                            >
                                {VIETNAM_PROVINCES.map((province) => (
                                    <option
                                        key={province.code}
                                        value={province.code}
                                    >
                                        {province.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.dateRangeGroup}>
                            <div className={styles.dateInput}>
                                <label className={styles.label}>From</label>
                                <input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(event) =>
                                        setDateFrom(event.target.value)
                                    }
                                    className={styles.input}
                                />
                            </div>
                            <div className={styles.dateInput}>
                                <label className={styles.label}>To</label>
                                <input
                                    type="date"
                                    value={dateTo}
                                    onChange={(event) =>
                                        setDateTo(event.target.value)
                                    }
                                    className={styles.input}
                                />
                            </div>
                        </div>

                        <div className={styles.formatGroup}>
                            <label className={styles.label}>
                                Report Format
                            </label>
                            <div className={styles.formatButtons}>
                                <button
                                    type="button"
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
                                    type="button"
                                    className={`${styles.formatButton} ${
                                        reportFormat === 'excel'
                                            ? styles.active
                                            : ''
                                    }`}
                                    onClick={() => setReportFormat('excel')}
                                >
                                    <span className={styles.formatIcon}>
                                        📊
                                    </span>
                                    <span>Excel Spreadsheet</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className={styles.card}>
                        <h2 className={styles.sectionTitle}>
                            Content Inclusion
                        </h2>

                        <div className={styles.checkboxGroup}>
                            <label className={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={includeForecastData}
                                    onChange={(event) =>
                                        setIncludeForecastData(
                                            event.target.checked
                                        )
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
                                            onChange={(event) =>
                                                setIncludeAirQuality(
                                                    event.target.checked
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
                                            onChange={(event) =>
                                                setIncludeTemperature(
                                                    event.target.checked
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
                                            onChange={(event) =>
                                                setIncludeRainfall(
                                                    event.target.checked
                                                )
                                            }
                                            className={styles.checkbox}
                                        />
                                        <span>Rainfall</span>
                                    </label>
                                </div>
                            </div>
                        )}

                        <div className={styles.checkboxGroup}>
                            <label className={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={includeHazardAlerts}
                                    onChange={(event) =>
                                        setIncludeHazardAlerts(
                                            event.target.checked
                                        )
                                    }
                                    className={styles.checkbox}
                                />
                                <span>Hazard Alerts</span>
                            </label>
                        </div>

                        <div className={styles.dropdownGroup}>
                            <label className={styles.label}>
                                Include What-If Scenario
                            </label>
                            <select
                                value={selectedScenario}
                                onChange={(event) =>
                                    setSelectedScenario(event.target.value)
                                }
                                className={styles.input}
                            >
                                {mockScenarios.map((scenario) => (
                                    <option
                                        key={scenario.id}
                                        value={scenario.id}
                                    >
                                        {scenario.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.dropdownGroup}>
                            <label className={styles.label}>
                                Include Action Plan
                            </label>
                            <select
                                value={selectedActionPlan}
                                onChange={(event) =>
                                    setSelectedActionPlan(event.target.value)
                                }
                                className={styles.input}
                            >
                                {mockActionPlans.map((plan) => (
                                    <option key={plan.id} value={plan.id}>
                                        {plan.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {submitError && (
                        <div className={styles.errorMessage}>{submitError}</div>
                    )}
                    {submitSuccess && (
                        <div className={styles.successMessage}>
                            {submitSuccess}
                        </div>
                    )}

                    <button
                        type="button"
                        className={styles.generateButton}
                        onClick={handleGenerateReport}
                        disabled={submitLoading || userLoading}
                    >
                        {submitLoading
                            ? 'Generating Report...'
                            : 'Generate Raw Data Report'}
                    </button>
                </div>

                <div className={styles.rightColumn}>
                    <div className={styles.previewContainer}>
                        {previewContent()}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportingPage;
