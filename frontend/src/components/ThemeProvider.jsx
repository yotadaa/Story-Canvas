import React, { useEffect } from 'react';
import useStore from '../store/useStore';
import { templates, defaultThemeConfig } from '../utils/themeTemplates';

const applyTheme = (config) => {
    const finalConfig = { ...defaultThemeConfig, ...config };
    const root = document.documentElement;
    const currentTemplate = templates[finalConfig.template] || templates['light'];

    // Apply base template colors
    for (const [key, value] of Object.entries(currentTemplate)) {
        root.style.setProperty(key, value);
    }

    // Apply custom overrides if they exist in config
    if (finalConfig.accent_color) root.style.setProperty('--accent-color', finalConfig.accent_color);
    if (finalConfig.bg_gradient_start) root.style.setProperty('--bg-color-1', finalConfig.bg_gradient_start);
    if (finalConfig.bg_gradient_end) root.style.setProperty('--bg-color-2', finalConfig.bg_gradient_end);
    if (finalConfig.bg_base_color) {
        root.style.setProperty('--bg-base-color', finalConfig.bg_base_color);
    } else if (finalConfig.bg_gradient_start) {
        root.style.setProperty('--bg-base-color', finalConfig.bg_gradient_start);
    }
    if (finalConfig.text_primary) root.style.setProperty('--text-primary', finalConfig.text_primary);
    if (finalConfig.text_secondary) root.style.setProperty('--text-secondary', finalConfig.text_secondary);

    // Helper function for glassmorphism
    const hexToRgba = (hex, opacity) => {
        if (!hex || !hex.startsWith('#') || hex.length !== 7) return hex;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    };

    const processBgColor = (customColor, defaultVarKey, opacity) => {
        let finalBg = customColor || currentTemplate[defaultVarKey];
        if (finalConfig.glassmorphism !== false) {
            if (finalBg.startsWith('#') && finalBg.length === 7) {
                finalBg = hexToRgba(finalBg, opacity);
            }
        } else {
            if (finalBg.startsWith('rgba')) {
                finalBg = finalConfig.template === 'dark' ? '#1f2937' : '#ffffff';
            }
        }
        return finalBg;
    };

    const finalCardBg = processBgColor(finalConfig.card_color, '--card-bg-color', finalConfig.card_opacity);
    const finalSidebarBg = processBgColor(finalConfig.sidebar_color, '--sidebar-bg-color', finalConfig.sidebar_opacity);

    root.style.setProperty('--card-bg-color', finalCardBg);
    root.style.setProperty('--sidebar-bg-color', finalSidebarBg);

    const isGlass = finalConfig.glassmorphism !== false;
    root.style.setProperty('--glass-blur', isGlass ? `${finalConfig.blur_amount !== undefined ? finalConfig.blur_amount : 10}px` : '0px');

    const isDarkBg = (() => {
        const hex = finalConfig.bg_gradient_start || currentTemplate['--bg-color-1'];
        if (!hex || !hex.startsWith('#') || hex.length !== 7) return false;
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        return luminance < 0.5;
    })();

    const borderAlpha = Number(finalConfig.border_alpha ?? defaultThemeConfig.border_alpha);
    const clampedBorderAlpha = Number.isFinite(borderAlpha)
        ? Math.min(Math.max(borderAlpha, 0.03), 0.5)
        : defaultThemeConfig.border_alpha;
    const strongBorderAlpha = Math.min(clampedBorderAlpha + 0.08, 0.6);
    const [borderR, borderG, borderB] = isDarkBg ? [148, 163, 184] : [15, 23, 42];

    root.style.setProperty('--surface-border', `rgba(${borderR}, ${borderG}, ${borderB}, ${clampedBorderAlpha})`);
    root.style.setProperty('--surface-border-strong', `rgba(${borderR}, ${borderG}, ${borderB}, ${strongBorderAlpha})`);
    root.style.setProperty('--surface-input', isDarkBg ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.9)');
    root.style.setProperty('--surface-elevated', isDarkBg ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.8)');

    root.style.setProperty('--grid-enabled', finalConfig.grid_enabled ? '1' : '0');
    root.style.setProperty('--grid-opacity', `${finalConfig.grid_opacity}`);
    root.style.setProperty('--grid-size', `${finalConfig.grid_size}px`);
    root.style.setProperty('--grid-color', finalConfig.grid_color || '#cbd5e1');
    root.style.setProperty('--panel-radius', `${finalConfig.panel_radius}px`);
    root.style.setProperty('--node-radius', `${finalConfig.node_radius}px`);
    root.style.setProperty('--border-alpha', `${finalConfig.border_alpha}`);
    root.style.setProperty('--shadow-strength', `${finalConfig.shadow_strength}`);

    const accentColors = Array.isArray(finalConfig.bg_accent_colors)
        ? finalConfig.bg_accent_colors.filter(Boolean)
        : (finalConfig.bg_accent_colors ? [finalConfig.bg_accent_colors] : []);
    const fallbackAccent = finalConfig.accent_color || currentTemplate['--accent-color'] || '#2563eb';
    const safeAccentColors = accentColors.length ? accentColors : [fallbackAccent];
    const accentCount = Math.max(0, Math.min(3, Number(finalConfig.bg_accent_count ?? safeAccentColors.length)));
    const accentOpacity = Number(finalConfig.bg_accent_opacity ?? defaultThemeConfig.bg_accent_opacity);
    const accentBlur = Number(finalConfig.bg_accent_blur ?? defaultThemeConfig.bg_accent_blur);

    const accentSlots = [0, 1, 2].map((idx) => {
        if (idx >= accentCount) return 'rgba(0, 0, 0, 0)';
        return safeAccentColors[idx % safeAccentColors.length] || fallbackAccent;
    });

    root.style.setProperty('--bg-accent-1', accentSlots[0]);
    root.style.setProperty('--bg-accent-2', accentSlots[1]);
    root.style.setProperty('--bg-accent-3', accentSlots[2]);
    const safeAccentOpacity = Number.isFinite(accentOpacity)
        ? Math.min(Math.max(accentOpacity, 0), 0.6)
        : defaultThemeConfig.bg_accent_opacity;
    const safeAccentBlur = Number.isFinite(accentBlur)
        ? Math.min(Math.max(accentBlur, 0), 240)
        : defaultThemeConfig.bg_accent_blur;
    root.style.setProperty('--bg-accent-opacity', `${safeAccentOpacity}`);
    root.style.setProperty('--bg-accent-blur', `${safeAccentBlur}px`);
};

const ThemeProvider = ({ children }) => {
    const { project, userProfile, previewThemeConfig } = useStore();

    useEffect(() => {
        const themeConfig = previewThemeConfig || userProfile?.theme_config || project?.theme_config;
        applyTheme(themeConfig);
    }, [previewThemeConfig, project?.theme_config, userProfile?.theme_config]);

    return <>{children}</>;
};

export default ThemeProvider;
