import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import full_logo from '../../../assets/full_logo.png';
import { VIETNAM_PROVINCES } from '../../../config/vietnam-province';
import { listAgencies } from '../../../services/agenciesService';
import apiClient from '../../../services/apiClient';
import { getAgencyPhoneValue, type Agency } from '../../../types/agency';
import {
    getFirstFieldError,
    parseBackendValidation,
    validateEmail,
    validateName,
    validatePassword,
    validatePhone,
    validateRegionId,
    validateUsername,
    type FieldErrors,
} from '../../../utils/authValidation';
import './Register.css';

type RegisterFormState = {
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    confirmPassword: string;
    agency: string;
    phone: string;
    region_id: string;
};

const INITIAL_FORM_DATA: RegisterFormState = {
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    agency: '',
    phone: '',
    region_id: '',
};

const PASSWORD_REQUIREMENTS = [
    {
        label: '8-128 characters',
        isMet: (value: string) => value.length >= 8 && value.length <= 128,
    },
    {
        label: 'At least one uppercase letter',
        isMet: (value: string) => /[A-Z]/.test(value),
    },
    {
        label: 'At least one number',
        isMet: (value: string) => /\d/.test(value),
    },
    {
        label: 'At least one special character',
        isMet: (value: string) => /[^A-Za-z0-9\s]/.test(value),
    },
];

export default function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] =
        useState<RegisterFormState>(INITIAL_FORM_DATA);
    const [agencies, setAgencies] = useState<Agency[]>([]);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [termsError, setTermsError] = useState('');
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [loading, setLoading] = useState(false);
    const [confirmPasswordTouched, setConfirmPasswordTouched] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadAgencies = async () => {
            try {
                const availableAgencies = await listAgencies();
                if (isMounted) {
                    setAgencies(availableAgencies);
                }
            } catch (loadError) {
                console.error(
                    'Failed to load agencies for registration:',
                    loadError
                );
                if (isMounted) {
                    setAgencies([]);
                }
            }
        };

        void loadAgencies();

        return () => {
            isMounted = false;
        };
    }, []);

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

    const setFieldError = (
        fieldName: keyof RegisterFormState,
        message: string | null
    ) => {
        setFieldErrors((previousErrors) => {
            const nextErrors = { ...previousErrors };

            if (message) {
                nextErrors[fieldName] = [message];
            } else {
                delete nextErrors[fieldName];
            }

            return nextErrors;
        });
    };

    const validateConfirmPassword = (
        password: string,
        confirmPassword: string
    ): string | null => {
        if (!confirmPassword) {
            return 'Please confirm your password.';
        }

        if (password !== confirmPassword) {
            return 'Passwords do not match.';
        }

        return null;
    };

    const validateField = (
        fieldName: keyof RegisterFormState,
        nextFormData: RegisterFormState
    ): string | null => {
        switch (fieldName) {
            case 'username':
                return validateUsername(nextFormData.username);
            case 'first_name':
                return validateName(nextFormData.first_name, 'First name');
            case 'last_name':
                return validateName(nextFormData.last_name, 'Last name');
            case 'email':
                return validateEmail(nextFormData.email);
            case 'password':
                return validatePassword(nextFormData.password);
            case 'confirmPassword':
                return validateConfirmPassword(
                    nextFormData.password,
                    nextFormData.confirmPassword
                );
            case 'phone':
                return validatePhone(nextFormData.phone);
            case 'region_id':
                return validateRegionId(nextFormData.region_id);
            default:
                return null;
        }
    };

    const validateForm = (): boolean => {
        const nextFieldErrors: FieldErrors = {};
        const nextTermsError = termsAccepted
            ? ''
            : 'Please agree to the terms to continue';

        (
            Object.keys(INITIAL_FORM_DATA) as Array<keyof RegisterFormState>
        ).forEach((fieldName) => {
            const fieldError = validateField(fieldName, formData);

            if (fieldError) {
                nextFieldErrors[fieldName] = [fieldError];
            }
        });

        setConfirmPasswordTouched(true);
        setFieldErrors(nextFieldErrors);
        setTermsError(nextTermsError);

        return Object.keys(nextFieldErrors).length === 0 && !nextTermsError;
    };

    const handleBlur = (
        e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name } = e.target;
        const fieldName = name as keyof RegisterFormState;

        if (fieldName === 'confirmPassword') {
            setConfirmPasswordTouched(true);
        }

        setFieldError(fieldName, validateField(fieldName, formData));

        if (fieldName === 'password' && formData.confirmPassword) {
            setFieldError(
                'confirmPassword',
                validateField('confirmPassword', formData)
            );
        }
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value, type } = e.target;

        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setTermsAccepted(checked);
            setTermsError(
                checked ? '' : 'Please agree to the terms to continue'
            );
            setError('');
            return;
        }

        const fieldName = name as keyof RegisterFormState;
        const nextFormData = {
            ...formData,
            [fieldName]: value,
        };

        if (fieldName === 'agency') {
            const selectedAgency = agencies.find(
                (agency) => agency.id === value
            );
            const agencyPhone = getAgencyPhoneValue(selectedAgency);

            if (agencyPhone) {
                nextFormData.phone = agencyPhone;
            }
        }

        setFormData(nextFormData);

        if (fieldErrors[fieldName]) {
            setFieldError(fieldName, validateField(fieldName, nextFormData));
        } else {
            clearFieldError(fieldName);
        }

        if (fieldName === 'confirmPassword' && confirmPasswordTouched) {
            setFieldError(
                'confirmPassword',
                validateField('confirmPassword', nextFormData)
            );
        }

        if (
            fieldName === 'password' &&
            (confirmPasswordTouched ||
                nextFormData.confirmPassword.length > 0 ||
                Boolean(fieldErrors.confirmPassword))
        ) {
            setFieldError(
                'confirmPassword',
                validateField('confirmPassword', nextFormData)
            );
        }

        setError('');
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (loading) {
            return;
        }

        setError('');

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            await apiClient.post('/auth/users/', {
                username: formData.username.trim(),
                email: formData.email.trim(),
                password: formData.password,
                first_name: formData.first_name.trim(),
                last_name: formData.last_name.trim(),
                phone: formData.phone.trim(),
                ...(formData.agency ? { agency: formData.agency } : {}),
                region_id: Number(formData.region_id),
            });

            navigate('/activate-account', {
                replace: true,
                state: {
                    email: formData.email.trim(),
                    message:
                        'Registration successful. Check your email for the activation code.',
                },
            });
        } catch (registrationError) {
            const parsedError = parseBackendValidation(
                registrationError,
                'Registration failed. Please try again.'
            );

            setFieldErrors(parsedError.fieldErrors);
            setError(
                parsedError.generalErrors.length > 0
                    ? parsedError.generalErrors.join('\n')
                    : Object.keys(parsedError.fieldErrors).length === 0
                      ? parsedError.message
                      : ''
            );
            setLoading(false);
            return;
        }

        setLoading(false);
    };

    const usernameError = getFirstFieldError(fieldErrors, 'username');
    const emailError = getFirstFieldError(fieldErrors, 'email');
    const passwordError = getFirstFieldError(fieldErrors, 'password');
    const isChecklistCoveredPasswordError =
        passwordError === 'Password must be 8-128 characters long.' ||
        passwordError ===
            'Password must include at least one uppercase letter.' ||
        passwordError === 'Password must include at least one digit.' ||
        passwordError ===
            'Password must include at least one special character.';
    const displayedPasswordError = isChecklistCoveredPasswordError
        ? null
        : passwordError;
    const confirmPasswordError = getFirstFieldError(
        fieldErrors,
        'confirmPassword'
    );
    const firstNameError = getFirstFieldError(fieldErrors, 'first_name');
    const lastNameError = getFirstFieldError(fieldErrors, 'last_name');
    const phoneError = getFirstFieldError(fieldErrors, 'phone');
    const regionError = getFirstFieldError(fieldErrors, 'region_id');

    const passwordRequirements = PASSWORD_REQUIREMENTS.map((requirement) => ({
        ...requirement,
        isSatisfied: requirement.isMet(formData.password),
    }));
    const isConfirmPasswordMatching =
        formData.confirmPassword.length > 0 &&
        formData.password === formData.confirmPassword;
    const confirmPasswordMismatchError =
        confirmPasswordTouched &&
        formData.confirmPassword.length > 0 &&
        !isConfirmPasswordMatching
            ? 'Passwords do not match.'
            : null;
    const displayedConfirmPasswordError =
        confirmPasswordError ?? confirmPasswordMismatchError;
    const showConfirmPasswordSuccess =
        displayedConfirmPasswordError === null && isConfirmPasswordMatching;

    return (
        <div className="register">
            <div className="register-wrapper">
                <div className="register-header">
                    <div className="register-logo">
                        <Link to="/">
                            <img src={full_logo} alt="Envirolytics Logo" />
                        </Link>
                    </div>
                </div>

                <div className="register-content">
                    <form
                        className="register-form"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div className="register-form-grid">
                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-first-name"
                                >
                                    First Name
                                </label>
                                <input
                                    id="register-first-name"
                                    type="text"
                                    name="first_name"
                                    className="text-field-input"
                                    placeholder="Enter your first name"
                                    value={formData.first_name}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    aria-invalid={Boolean(firstNameError)}
                                    required
                                />
                                {firstNameError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {firstNameError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-last-name"
                                >
                                    Last Name
                                </label>
                                <input
                                    id="register-last-name"
                                    type="text"
                                    name="last_name"
                                    className="text-field-input"
                                    placeholder="Enter your last name"
                                    value={formData.last_name}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    aria-invalid={Boolean(lastNameError)}
                                    required
                                />
                                {lastNameError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {lastNameError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-email"
                                >
                                    Email
                                </label>
                                <input
                                    id="register-email"
                                    type="email"
                                    name="email"
                                    className="text-field-input"
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    aria-invalid={Boolean(emailError)}
                                    required
                                />
                                {emailError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {emailError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-agency"
                                >
                                    Agency
                                </label>
                                <select
                                    id="register-agency"
                                    name="agency"
                                    className="text-field-input"
                                    value={formData.agency}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                >
                                    <option value="">
                                        Select an agency (optional)
                                    </option>
                                    {agencies.map((agency) => (
                                        <option
                                            key={agency.id}
                                            value={agency.id}
                                        >
                                            {agency.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-phone"
                                >
                                    Phone Number
                                </label>
                                <input
                                    id="register-phone"
                                    type="tel"
                                    name="phone"
                                    className="text-field-input"
                                    placeholder="Enter your phone number"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    aria-invalid={Boolean(phoneError)}
                                    required
                                />
                                {phoneError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {phoneError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-username"
                                >
                                    Username
                                </label>
                                <input
                                    id="register-username"
                                    type="text"
                                    name="username"
                                    className="text-field-input"
                                    placeholder="Enter your username"
                                    value={formData.username}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    aria-invalid={Boolean(usernameError)}
                                    required
                                />
                                {usernameError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {usernameError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="text-field">
                                <label
                                    className="register-label"
                                    htmlFor="register-region"
                                >
                                    Location
                                </label>
                                <select
                                    id="register-region"
                                    name="region_id"
                                    className="text-field-input"
                                    value={formData.region_id}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    aria-invalid={Boolean(regionError)}
                                    required
                                >
                                    <option value="">
                                        Select a province/city
                                    </option>
                                    {VIETNAM_PROVINCES.map((province) => (
                                        <option
                                            key={province.code}
                                            value={province.code}
                                        >
                                            {province.name}
                                        </option>
                                    ))}
                                </select>
                                {regionError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {regionError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="password-field register-field--full-width">
                                <label
                                    className="register-label"
                                    htmlFor="register-password"
                                >
                                    Password
                                </label>
                                <div className="password-input-wrapper">
                                    <input
                                        id="register-password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        name="password"
                                        className="password-field-input"
                                        placeholder="Enter your password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        autoComplete="new-password"
                                        aria-invalid={Boolean(passwordError)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle-button"
                                        onClick={() =>
                                            setShowPassword(
                                                (previousValue) =>
                                                    !previousValue
                                            )
                                        }
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                        aria-pressed={showPassword}
                                    >
                                        {showPassword ? (
                                            <EyeOff
                                                className="password-toggle-icon"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Eye
                                                className="password-toggle-icon"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                </div>
                                <div
                                    className="password-checklist"
                                    aria-live="polite"
                                >
                                    {passwordRequirements.map((requirement) => (
                                        <div
                                            key={requirement.label}
                                            className={`password-checklist-item${
                                                requirement.isSatisfied
                                                    ? ' password-checklist-item--met'
                                                    : ''
                                            }`}
                                        >
                                            <span
                                                className="password-checklist-icon"
                                                aria-hidden="true"
                                            >
                                                {requirement.isSatisfied
                                                    ? '✓'
                                                    : '○'}
                                            </span>
                                            <span>{requirement.label}</span>
                                        </div>
                                    ))}
                                </div>
                                {displayedPasswordError && (
                                    <div className="field-meta">
                                        <div className="field-error-text">
                                            {displayedPasswordError}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="confirm-password-field register-field--full-width">
                                <label
                                    className="register-label"
                                    htmlFor="register-confirm-password"
                                >
                                    Confirm Password
                                </label>
                                <div className="password-input-wrapper">
                                    <input
                                        id="register-confirm-password"
                                        type={
                                            showConfirmPassword
                                                ? 'text'
                                                : 'password'
                                        }
                                        name="confirmPassword"
                                        className={`confirm-password-input${
                                            showConfirmPasswordSuccess
                                                ? ' confirm-password-input--success'
                                                : ''
                                        }`}
                                        placeholder="Confirm your password"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        autoComplete="new-password"
                                        aria-invalid={Boolean(
                                            displayedConfirmPasswordError
                                        )}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle-button"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                (previousValue) =>
                                                    !previousValue
                                            )
                                        }
                                        aria-label={
                                            showConfirmPassword
                                                ? 'Hide confirm password'
                                                : 'Show confirm password'
                                        }
                                        aria-pressed={showConfirmPassword}
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff
                                                className="password-toggle-icon"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Eye
                                                className="password-toggle-icon"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                </div>
                                {(displayedConfirmPasswordError ||
                                    showConfirmPasswordSuccess) && (
                                    <div className="field-meta">
                                        {displayedConfirmPasswordError && (
                                            <div className="field-error-text">
                                                {displayedConfirmPasswordError}
                                            </div>
                                        )}
                                        {showConfirmPasswordSuccess && (
                                            <div className="field-success-text">
                                                <span
                                                    className="field-success-icon"
                                                    aria-hidden="true"
                                                >
                                                    ✓
                                                </span>
                                                <span>Passwords match.</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div
                            className={`register-terms-wrapper${
                                termsError
                                    ? ' register-terms-wrapper--error'
                                    : ''
                            }`}
                        >
                            <div className="register-terms-checkbox">
                                <input
                                    type="checkbox"
                                    id="termsCheckbox"
                                    name="termsCheckbox"
                                    checked={termsAccepted}
                                    onChange={handleChange}
                                    className={`terms-checkbox-input${
                                        termsError
                                            ? ' terms-checkbox-input--error'
                                            : ''
                                    }`}
                                    aria-invalid={Boolean(termsError)}
                                    aria-describedby={
                                        termsError
                                            ? 'termsCheckbox-error'
                                            : undefined
                                    }
                                />
                                <label
                                    htmlFor="termsCheckbox"
                                    className="terms-checkbox-label"
                                >
                                    By accepting our terms, you consent to
                                    receiving notifications from us.
                                </label>
                            </div>
                            {termsError && (
                                <div className="field-meta">
                                    <div
                                        id="termsCheckbox-error"
                                        className="field-error-text register-terms-error"
                                    >
                                        {termsError}
                                    </div>
                                </div>
                            )}
                        </div>

                        {error && (
                            <div className="field-meta">
                                <div className="field-error-text">{error}</div>
                            </div>
                        )}

                        <button type="submit" className="btn-primary">
                            {loading ? 'Signing up...' : 'Sign up'}
                        </button>
                    </form>

                    <div className="register-login-link">
                        Already have an account?{' '}
                        <Link to="/login">Sign in</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
