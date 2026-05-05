import React, { useEffect, useState } from 'react';
import { ThemeContext, type ThemeType } from './themeContext';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const [theme, setTheme] = useState<ThemeType>(() => {
        // Initialize from localStorage or system preference
        if (typeof window === 'undefined') return 'light';
        const saved = localStorage.getItem('theme') as ThemeType | null;
        if (saved) return saved;
        return window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light';
    });

    // Apply theme to DOM
    useEffect(() => {
        const htmlElement = document.documentElement;

        if (theme === 'dark') {
            htmlElement.setAttribute('data-theme', 'dark');
        } else {
            htmlElement.removeAttribute('data-theme');
        }
    }, [theme]);

    const toggleTheme = () => {
        const newTheme: ThemeType = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};
