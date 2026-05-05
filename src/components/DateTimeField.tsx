import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import {
    useMemo,
    useState,
    type ChangeEvent,
    type InputHTMLAttributes,
} from 'react';
import styles from './DateTimeField.module.css';

dayjs.extend(customParseFormat);

type DateTimeFieldType = 'date' | 'time' | 'datetime-local';

interface DateTimeFieldProps extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange'
> {
    type: DateTimeFieldType;
    value?: string;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    invalid?: boolean;
    min?: string;
    max?: string;
}

const DATE_VALUE_FORMAT = 'YYYY-MM-DD';
const TIME_VALUE_FORMAT = 'HH:mm';
const DATE_TIME_VALUE_FORMAT = 'YYYY-MM-DDTHH:mm';

const getValueFormat = (type: DateTimeFieldType): string => {
    if (type === 'datetime-local') return DATE_TIME_VALUE_FORMAT;
    if (type === 'time') return TIME_VALUE_FORMAT;
    return DATE_VALUE_FORMAT;
};

const getDisplayFormat = (type: DateTimeFieldType): string => {
    if (type === 'datetime-local') return 'DD/MM/YYYY HH:mm';
    if (type === 'time') return 'HH:mm';
    return 'DD/MM/YYYY';
};

const getPlaceholder = (type: DateTimeFieldType): string => {
    if (type === 'datetime-local') return 'DD/MM/YYYY HH:mm';
    if (type === 'time') return 'HH:mm';
    return 'DD/MM/YYYY';
};

const parseValue = (value: string | undefined, type: DateTimeFieldType) => {
    if (!value) return null;

    const parsed = dayjs(value, getValueFormat(type), true);
    if (parsed.isValid()) return parsed;

    const fallback = dayjs(value);
    return fallback.isValid() ? fallback : null;
};

const createChangeEvent = (
    name: string | undefined,
    value: string
): ChangeEvent<HTMLInputElement> =>
    ({
        target: { name: name ?? '', value },
        currentTarget: { name: name ?? '', value },
    }) as ChangeEvent<HTMLInputElement>;

const DateTimeField = ({
    type,
    className,
    invalid = false,
    disabled,
    value,
    onChange,
    name,
    id,
    placeholder,
    required,
    min,
    max,
    autoFocus,
    title,
    ...inputProps
}: DateTimeFieldProps) => {
    const [open, setOpen] = useState(false);
    const pickerValue = useMemo(() => parseValue(value, type), [type, value]);
    const minValue = useMemo(() => parseValue(min, type), [min, type]);
    const maxValue = useMemo(() => parseValue(max, type), [max, type]);

    const fieldClassName = `${styles.dateTimeField} ${className ?? ''}`.trim();
    const ariaLabel = inputProps['aria-label'];

    const handleChange = (nextValue: Dayjs | null) => {
        const nextString = nextValue?.isValid()
            ? nextValue.format(getValueFormat(type))
            : '';
        onChange?.(createChangeEvent(name, nextString));
    };

    const handleOpen = () => {
        if (!disabled) setOpen(true);
    };

    const textFieldSlotProps = {
        id,
        name,
        required,
        disabled,
        autoFocus,
        title,
        error: invalid,
        fullWidth: true,
        placeholder: placeholder ?? getPlaceholder(type),
        className: fieldClassName,
        onClick: handleOpen,
        inputProps: {
            'aria-label': ariaLabel,
            'aria-invalid': invalid || undefined,
        },
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            {type === 'datetime-local' ? (
                <DateTimePicker
                    value={pickerValue}
                    onChange={handleChange}
                    open={open}
                    onOpen={handleOpen}
                    onClose={() => setOpen(false)}
                    format={getDisplayFormat(type)}
                    ampm={false}
                    minDateTime={minValue ?? undefined}
                    maxDateTime={maxValue ?? undefined}
                    slotProps={{
                        textField: textFieldSlotProps,
                        popper: { className: styles.dateTimePickerPopper },
                        desktopPaper: {
                            className: styles.dateTimePickerPaper,
                        },
                        mobilePaper: {
                            className: styles.dateTimePickerPaper,
                        },
                        openPickerButton: {
                            'aria-label': ariaLabel ?? 'Choose date and time',
                        },
                    }}
                />
            ) : type === 'time' ? (
                <TimePicker
                    value={pickerValue}
                    onChange={handleChange}
                    open={open}
                    onOpen={handleOpen}
                    onClose={() => setOpen(false)}
                    format={getDisplayFormat(type)}
                    ampm={false}
                    minTime={minValue ?? undefined}
                    maxTime={maxValue ?? undefined}
                    slotProps={{
                        textField: textFieldSlotProps,
                        popper: { className: styles.dateTimePickerPopper },
                        desktopPaper: {
                            className: styles.dateTimePickerPaper,
                        },
                        mobilePaper: {
                            className: styles.dateTimePickerPaper,
                        },
                        openPickerButton: {
                            'aria-label': ariaLabel ?? 'Choose time',
                        },
                    }}
                />
            ) : (
                <DatePicker
                    value={pickerValue}
                    onChange={handleChange}
                    open={open}
                    onOpen={handleOpen}
                    onClose={() => setOpen(false)}
                    format={getDisplayFormat(type)}
                    minDate={minValue ?? undefined}
                    maxDate={maxValue ?? undefined}
                    slotProps={{
                        textField: textFieldSlotProps,
                        popper: { className: styles.dateTimePickerPopper },
                        desktopPaper: {
                            className: styles.dateTimePickerPaper,
                        },
                        mobilePaper: {
                            className: styles.dateTimePickerPaper,
                        },
                        openPickerButton: {
                            'aria-label': ariaLabel ?? 'Choose date',
                        },
                    }}
                />
            )}
        </LocalizationProvider>
    );
};

export default DateTimeField;
