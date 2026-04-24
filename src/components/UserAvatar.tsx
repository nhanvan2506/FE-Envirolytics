import { useState, type CSSProperties } from 'react';
import {
    DEFAULT_AVATAR_GRADIENT,
    getUserAvatarInitial,
    normalizeAvatarSource,
} from '../utils/userAvatar';

interface UserAvatarProps {
    name: string;
    src?: string | null;
    alt?: string;
    size: number;
    className?: string;
    style?: CSSProperties;
    initial?: string;
}

const UserAvatar = ({
    name,
    src,
    alt,
    size,
    className,
    style,
    initial,
}: UserAvatarProps) => {
    const resolvedSource = normalizeAvatarSource(src);
    const [failedSource, setFailedSource] = useState<string | null>(null);
    const shouldShowImage =
        resolvedSource !== null && resolvedSource !== failedSource;
    const resolvedInitial =
        typeof initial === 'string' && initial.trim().length > 0
            ? getUserAvatarInitial('', initial)
            : getUserAvatarInitial(name);

    const baseStyle: CSSProperties = {
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
    };

    if (shouldShowImage) {
        return (
            <img
                src={resolvedSource}
                alt={alt ?? name}
                className={className}
                onError={() => setFailedSource(resolvedSource)}
                style={{
                    ...baseStyle,
                    objectFit: 'cover',
                    backgroundColor: '#ffffff',
                    ...style,
                }}
                loading="lazy"
            />
        );
    }

    return (
        <div
            className={className}
            aria-label={alt ?? name}
            title={name}
            style={{
                ...baseStyle,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: DEFAULT_AVATAR_GRADIENT,
                color: '#ffffff',
                fontWeight: 700,
                fontSize: Math.max(12, Math.round(size * 0.4)),
                ...style,
            }}
        >
            <span>{resolvedInitial}</span>
        </div>
    );
};

export default UserAvatar;
