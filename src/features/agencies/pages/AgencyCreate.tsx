import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    createAgency,
    uploadAgencyLogo,
} from '../../../services/agenciesService';
import {
    getFirstFieldError,
    parseBackendValidation,
    type FieldErrors,
} from '../../../utils/authValidation';
import styles from './AgencyCreate.module.css';

interface AgencyFormData {
    name: string;
    type: string;
    description: string;
    phone: string;
    email: string;
    domain: string;
    location: string;
    logo: File | null;
}

const DOMAIN_PATTERN = /^(?!-)(?:[a-zA-Z0-9-]{1,63}\.)+[a-zA-Z]{2,63}$/;
const LOGO_MAX_SIZE_BYTES = 2 * 1024 * 1024;

const countryCodes = [
    { code: '+84', label: 'VN', flag: '🇻🇳' },
    { code: '+1', label: 'US', flag: '🇺🇸' },
    { code: '+44', label: 'UK', flag: '🇬🇧' },
    { code: '+81', label: 'JP', flag: '🇯🇵' },
] as const;

const deriveDomainFromEmail = (email: string): string => {
    return email.trim().toLowerCase().split('@')[1]?.trim() ?? '';
};

const setSingleFieldError = (
    nextErrors: FieldErrors,
    fieldName: string,
    message: string
): void => {
    nextErrors[fieldName] = [message];
};

const validateLogoFile = (file: File | null): string | null => {
    if (!file) {
        return null;
    }

    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const allowedExtensions = new Set([
        'svg',
        'png',
        'jpg',
        'jpeg',
        'gif',
        'webp',
        'bmp',
        'tiff',
    ]);

    if (!allowedExtensions.has(extension)) {
        return 'Logo must be SVG, PNG, JPG, JPEG, GIF, WEBP, BMP, or TIFF.';
    }

    if (file.size > LOGO_MAX_SIZE_BYTES) {
        return 'Logo must be 2 MB or smaller.';
    }

    if (file.type && !file.type.startsWith('image/')) {
        return 'Logo must be an image file.';
    }

    return null;
};

const readLogoPreview = (
    file: File,
    onLoaded: (value: string) => void
): void => {
    const reader = new FileReader();
    reader.onload = () => {
        onLoaded(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
};

const mapBackendErrorsToForm = (fieldErrors: FieldErrors): FieldErrors => {
    const mappedErrors: FieldErrors = { ...fieldErrors };
    const contactInformationErrors = fieldErrors.contact_information ?? [];

    if (contactInformationErrors.length > 0) {
        const phoneErrors = contactInformationErrors.filter((message) =>
            /phone/i.test(message)
        );
        const descriptionErrors = contactInformationErrors.filter((message) =>
            /description|type/i.test(message)
        );

        if (phoneErrors.length > 0) {
            mappedErrors.phone = phoneErrors;
        }

        if (descriptionErrors.length > 0) {
            mappedErrors.description = descriptionErrors;
        }

        delete mappedErrors.contact_information;
    }

    if ((fieldErrors.report_recipient_email ?? []).length > 0) {
        mappedErrors.email = [
            ...(mappedErrors.email ?? []),
            ...fieldErrors.report_recipient_email!,
        ];
        delete mappedErrors.report_recipient_email;
    }

    return mappedErrors;
};

const AgencyCreate: React.FC = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [form, setForm] = useState<AgencyFormData>({
        name: '',
        type: 'Emergency Agency',
        description: '',
        phone: '',
        email: '',
        domain: '',
        location: 'Ho Chi Minh City',
        logo: null,
    });
    const [phoneCode, setPhoneCode] = useState<string>('+84');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [domainManuallyEdited, setDomainManuallyEdited] = useState(false);

    const clearFieldError = (fieldName: string) => {
        setFieldErrors((previousErrors) => {
            if (!previousErrors[fieldName]) {
                return previousErrors;
            }

            const nextErrors = { ...previousErrors };
            delete nextErrors[fieldName];
            return nextErrors;
        });
    };

    const handleChange = (
        field: keyof AgencyFormData,
        value: string | File | null
    ) => {
        setForm((previousForm) => ({ ...previousForm, [field]: value }));
        clearFieldError(field);
        setSubmitError(null);
    };

    const handleEmailChange = (value: string) => {
        setForm((previousForm) => ({
            ...previousForm,
            email: value,
            domain: domainManuallyEdited
                ? previousForm.domain
                : deriveDomainFromEmail(value),
        }));
        clearFieldError('email');
        if (!domainManuallyEdited) {
            clearFieldError('domain');
        }
        setSubmitError(null);
    };

    const handleDomainChange = (value: string) => {
        setDomainManuallyEdited(true);
        handleChange('domain', value);
    };

    const resetDomainFromEmail = () => {
        setDomainManuallyEdited(false);
        setForm((previousForm) => ({
            ...previousForm,
            domain: deriveDomainFromEmail(previousForm.email),
        }));
        clearFieldError('domain');
        setSubmitError(null);
    };

    const applyLogoFile = (file: File | null) => {
        const logoError = validateLogoFile(file);
        if (logoError) {
            setFieldErrors((previousErrors) => ({
                ...previousErrors,
                logo: [logoError],
            }));
            setSubmitError(null);
            return;
        }

        handleChange('logo', file);
        clearFieldError('logo');

        if (file) {
            readLogoPreview(file, setLogoPreview);
            return;
        }

        setLogoPreview(null);
    };

    const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] || null;
        applyLogoFile(file);
    };

    const openFileDialog = () => {
        fileInputRef.current?.click();
    };

    const handleRemoveLogo = () => {
        applyLogoFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0] || null;
        applyLogoFile(file);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
    };

    const validate = (): boolean => {
        const nextErrors: FieldErrors = {};
        const normalizedEmail = form.email.trim().toLowerCase();
        const normalizedDomain = form.domain.trim().toLowerCase();
        const phoneDigits = form.phone.replace(/\D/g, '');
        const fullPhone = `${phoneCode}${phoneDigits}`;
        const validators: Record<string, { regex: RegExp; message: string }> = {
            '+84': {
                regex: /^\+84\d{8,10}$/,
                message: 'VN phone should be 8-10 digits after country code.',
            },
            '+1': {
                regex: /^\+1\d{10}$/,
                message: 'US phone should be 10 digits after country code.',
            },
            '+44': {
                regex: /^\+44\d{10,11}$/,
                message: 'UK phone should be 10-11 digits after country code.',
            },
            '+81': {
                regex: /^\+81\d{10,11}$/,
                message: 'JP phone should be 10-11 digits after country code.',
            },
        };

        if (!form.name.trim()) {
            setSingleFieldError(nextErrors, 'name', 'Agency name is required.');
        }

        if (!form.description.trim()) {
            setSingleFieldError(
                nextErrors,
                'description',
                'Description is required.'
            );
        }

        if (!phoneDigits) {
            setSingleFieldError(nextErrors, 'phone', 'Phone is required.');
        } else if (!validators[phoneCode]?.regex.test(fullPhone)) {
            setSingleFieldError(
                nextErrors,
                'phone',
                validators[phoneCode].message
            );
        }

        if (!normalizedEmail) {
            setSingleFieldError(nextErrors, 'email', 'Email is required.');
        } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail)) {
            setSingleFieldError(
                nextErrors,
                'email',
                'Enter a valid email address.'
            );
        }

        if (!normalizedDomain) {
            setSingleFieldError(nextErrors, 'domain', 'Domain is required.');
        } else if (!DOMAIN_PATTERN.test(normalizedDomain)) {
            setSingleFieldError(
                nextErrors,
                'domain',
                'Domain must be a valid hostname, such as agency.gov.vn.'
            );
        }

        if (!form.location.trim()) {
            setSingleFieldError(
                nextErrors,
                'location',
                'Location is required.'
            );
        }

        const logoError = validateLogoFile(form.logo);
        if (logoError) {
            setSingleFieldError(nextErrors, 'logo', logoError);
        }

        setFieldErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const onSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!validate()) {
            return;
        }

        setSubmitting(true);
        setSubmitError(null);

        try {
            const normalizedEmail = form.email.trim().toLowerCase();
            const normalizedDomain = form.domain.trim().toLowerCase();
            const phoneDigits = form.phone.replace(/\D/g, '');
            const fullPhone = `${phoneCode} ${phoneDigits}`.trim();

            const createdAgency = await createAgency({
                name: form.name.trim(),
                email: normalizedEmail,
                domain: normalizedDomain,
                location: form.location.trim(),
                contactInformation: {
                    type: form.type.trim(),
                    description: form.description.trim(),
                    phone: fullPhone,
                },
                reportRecipientEmail: normalizedEmail,
                acceptsSituationalReports: true,
            });

            if (form.logo) {
                try {
                    await uploadAgencyLogo(createdAgency.id, form.logo);
                } catch (logoUploadError) {
                    const parsedLogoError = parseBackendValidation(
                        logoUploadError,
                        'Agency created, but logo upload failed.'
                    );
                    const logoReason =
                        parsedLogoError.generalErrors[0] ??
                        getFirstFieldError(
                            parsedLogoError.fieldErrors,
                            'logo'
                        ) ??
                        parsedLogoError.message;

                    navigate('/agencies', {
                        state: {
                            notice: {
                                type: 'warning',
                                message: `Agency "${createdAgency.name}" was created, but logo upload failed. ${logoReason}`,
                            },
                        },
                    });
                    return;
                }
            }

            navigate('/agencies', {
                state: {
                    notice: {
                        type: 'success',
                        message: `Agency "${createdAgency.name}" created successfully.`,
                    },
                },
            });
        } catch (submissionError) {
            const parsedError = parseBackendValidation(
                submissionError,
                'Failed to create agency.'
            );
            const mappedErrors = mapBackendErrorsToForm(
                parsedError.fieldErrors
            );

            setFieldErrors(mappedErrors);
            setSubmitError(
                parsedError.generalErrors.length > 0
                    ? parsedError.generalErrors.join('\n')
                    : Object.keys(mappedErrors).length > 0
                      ? 'Please review highlighted fields.'
                      : parsedError.message
            );
        } finally {
            setSubmitting(false);
        }
    };

    const nameError = getFirstFieldError(fieldErrors, 'name');
    const descriptionError = getFirstFieldError(fieldErrors, 'description');
    const phoneError = getFirstFieldError(fieldErrors, 'phone');
    const emailError = getFirstFieldError(fieldErrors, 'email');
    const domainError = getFirstFieldError(fieldErrors, 'domain');
    const locationError = getFirstFieldError(fieldErrors, 'location');
    const logoError = getFirstFieldError(fieldErrors, 'logo');

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <button
                    className={styles.backBtn}
                    onClick={() => navigate('/agencies')}
                    type="button"
                >
                    <ArrowBackIcon sx={{ fontSize: 20 }} />
                    <span>Back</span>
                </button>
                <h1>Create New Agency</h1>
            </div>

            <div className={styles.card}>
                <form onSubmit={onSubmit} className={styles.form} noValidate>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>
                            Agency Name{' '}
                            <span className={styles.required}>*</span>
                        </label>
                        <input
                            className={`${styles.textInput} ${nameError ? styles.inputError : ''}`}
                            value={form.name}
                            onChange={(event) =>
                                handleChange('name', event.target.value)
                            }
                        />
                        {nameError && (
                            <div className={styles.error}>{nameError}</div>
                        )}
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>Type</label>
                        <select
                            className={styles.selectInput}
                            value={form.type}
                            onChange={(event) =>
                                handleChange('type', event.target.value)
                            }
                        >
                            <option>Emergency Agency</option>
                            <option>Monitoring Agency</option>
                            <option>Support Agency</option>
                        </select>
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>
                            Description{' '}
                            <span className={styles.required}>*</span>
                        </label>
                        <textarea
                            className={`${styles.textArea} ${descriptionError ? styles.inputError : ''}`}
                            rows={4}
                            value={form.description}
                            onChange={(event) =>
                                handleChange('description', event.target.value)
                            }
                        />
                        {descriptionError && (
                            <div className={styles.error}>
                                {descriptionError}
                            </div>
                        )}
                    </div>

                    <div className={styles.row}>
                        <div className={styles.formGroupSmall}>
                            <label className={styles.label}>
                                Phone <span className={styles.required}>*</span>
                            </label>

                            <div
                                className={`${styles.phoneInputGroup} ${phoneError ? styles.inputError : ''}`}
                            >
                                <select
                                    className={styles.phoneCodeSelect}
                                    value={phoneCode}
                                    onChange={(event) => {
                                        setPhoneCode(event.target.value);
                                        clearFieldError('phone');
                                        setSubmitError(null);
                                    }}
                                >
                                    {countryCodes.map((country) => (
                                        <option
                                            key={country.code}
                                            value={country.code}
                                        >
                                            {`${country.flag} ${country.code} ${country.label}`}
                                        </option>
                                    ))}
                                </select>

                                <div className={styles.phoneDivider} />

                                <input
                                    className={styles.phoneNumberInput}
                                    value={form.phone}
                                    onChange={(event) =>
                                        handleChange(
                                            'phone',
                                            event.target.value
                                        )
                                    }
                                    placeholder="901234567"
                                />
                            </div>

                            {phoneError && (
                                <div className={styles.error}>{phoneError}</div>
                            )}
                        </div>

                        <div className={styles.formGroupSmall}>
                            <label className={styles.label}>
                                Email <span className={styles.required}>*</span>
                            </label>
                            <input
                                className={`${styles.textInput} ${emailError ? styles.inputError : ''}`}
                                value={form.email}
                                onChange={(event) =>
                                    handleEmailChange(event.target.value)
                                }
                                type="email"
                            />
                            {emailError && (
                                <div className={styles.error}>{emailError}</div>
                            )}
                        </div>
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>
                            Domain <span className={styles.required}>*</span>
                        </label>
                        <input
                            className={`${styles.textInput} ${domainError ? styles.inputError : ''}`}
                            value={form.domain}
                            onChange={(event) =>
                                handleDomainChange(event.target.value)
                            }
                            placeholder="agency.gov.vn"
                        />
                        <div className={styles.helperRow}>
                            <div className={styles.helperText}>
                                Auto-filled from email. Edit if domain collision
                                or custom hostname needed.
                            </div>
                            <button
                                type="button"
                                className={styles.syncButton}
                                onClick={resetDomainFromEmail}
                            >
                                Reset from email
                            </button>
                        </div>
                        {domainError && (
                            <div className={styles.error}>{domainError}</div>
                        )}
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>
                            Location <span className={styles.required}>*</span>
                        </label>
                        <select
                            className={`${styles.selectInput} ${locationError ? styles.inputError : ''}`}
                            value={form.location}
                            onChange={(event) =>
                                handleChange('location', event.target.value)
                            }
                        >
                            <option>Ho Chi Minh City</option>
                            <option>Hanoi</option>
                            <option>Da Nang</option>
                        </select>
                        {locationError && (
                            <div className={styles.error}>{locationError}</div>
                        )}
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>Logo</label>

                        <div
                            className={`${styles.uploadZone} ${logoError ? styles.inputError : ''}`}
                            onClick={openFileDialog}
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            role="button"
                            tabIndex={0}
                        >
                            {!logoPreview ? (
                                <div className={styles.uploadContent}>
                                    <CloudUploadIcon
                                        className={styles.uploadIcon}
                                    />
                                    <div className={styles.uploadText}>
                                        Click to upload logo
                                    </div>
                                    <div className={styles.uploadHint}>
                                        SVG, PNG, JPG, GIF, WEBP, BMP, TIFF up
                                        to 2 MB
                                    </div>
                                </div>
                            ) : (
                                <div className={styles.previewWrap}>
                                    <img
                                        src={logoPreview}
                                        alt="Logo preview"
                                        className={styles.logoPreview}
                                    />
                                    <div className={styles.previewActions}>
                                        <button
                                            type="button"
                                            className={styles.changeBtn}
                                            onClick={openFileDialog}
                                        >
                                            Change
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.removeBtn}
                                            onClick={handleRemoveLogo}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            )}

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".svg,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff,image/*"
                                onChange={handleFile}
                                className={styles.hiddenFileInput}
                            />
                        </div>
                        {logoError && (
                            <div className={styles.error}>{logoError}</div>
                        )}
                    </div>

                    {submitError && (
                        <div className={styles.submitError}>{submitError}</div>
                    )}

                    <div className={styles.actions}>
                        <button
                            type="button"
                            className={styles.cancelBtn}
                            onClick={() => navigate('/agencies')}
                            disabled={submitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={styles.saveBtn}
                            disabled={submitting}
                        >
                            {submitting ? 'Saving...' : 'Create Agency'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AgencyCreate;
