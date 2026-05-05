import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import styles from './CustomSelect.module.css';

export interface CustomSelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

interface CustomSelectProps {
    options: CustomSelectOption[];
    value: string | number;
    onChange: (value: string) => void;
    placeholder?: string;
    name?: string;
    disabled?: boolean;
    icon?: ReactNode;
    className?: string;
    ariaLabel?: string;
    invalid?: boolean;
    onBlur?: () => void;
}

const CustomSelect = ({
    options,
    value,
    onChange,
    placeholder = 'Select an option',
    name,
    disabled = false,
    icon,
    className,
    ariaLabel,
    invalid = false,
    onBlur,
}: CustomSelectProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const normalizedValue = String(value ?? '');

    const selectedOption = useMemo(
        () => options.find((option) => option.value === normalizedValue),
        [options, normalizedValue]
    );

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (
                rootRef.current &&
                !rootRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const handleSelect = (option: CustomSelectOption) => {
        if (option.disabled) return;

        onChange(option.value);
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    return (
        <div
            ref={rootRef}
            className={`${styles.customSelect} ${className ?? ''}`.trim()}
            data-invalid={invalid || undefined}
            data-disabled={disabled || undefined}
        >
            <input type="hidden" name={name} value={normalizedValue} />
            <button
                ref={triggerRef}
                type="button"
                className={`${styles.trigger} ${selectedOption ? styles.hasValue : ''}`}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={ariaLabel}
                disabled={disabled}
                onBlur={onBlur}
                onClick={() => setIsOpen((currentValue) => !currentValue)}
            >
                {icon ? <span className={styles.icon}>{icon}</span> : null}
                <span className={styles.triggerText}>
                    {selectedOption?.label || placeholder}
                </span>
                <span className={styles.chevron} aria-hidden="true" />
            </button>

            {isOpen ? (
                <div
                    className={styles.menu}
                    role="listbox"
                    aria-label={ariaLabel || placeholder}
                >
                    {options.map((option) => {
                        const isSelected = option.value === normalizedValue;

                        return (
                            <button
                                key={`${option.value}-${option.label}`}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                disabled={option.disabled}
                                className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
                                onClick={() => handleSelect(option)}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
};

export default CustomSelect;
