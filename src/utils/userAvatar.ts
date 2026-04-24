export const DEFAULT_AVATAR_GRADIENT =
    'linear-gradient(135deg, #1b7b4f, #2563eb)';

export const DEFAULT_AVATAR_FALLBACK_INITIAL = 'U';

export const getUserAvatarInitial = (
    name: string,
    fallback: string = DEFAULT_AVATAR_FALLBACK_INITIAL
): string => {
    const normalizedName = name.trim();
    const normalizedFallback = fallback.trim();
    return normalizedName
        ? normalizedName.charAt(0).toUpperCase()
        : normalizedFallback.charAt(0).toUpperCase() ||
              DEFAULT_AVATAR_FALLBACK_INITIAL;
};

export const normalizeAvatarSource = (value?: string | null): string | null => {
    if (typeof value !== 'string') {
        return null;
    }

    const normalizedValue = value.trim();
    return normalizedValue.length > 0 ? normalizedValue : null;
};
