import React, { useMemo } from 'react';
import useStore from '../../store/useStore';
import { defaultThemeConfig } from '../../utils/themeTemplates';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const normalizeAccentColors = (value, fallback) => {
    if (Array.isArray(value)) {
        const cleaned = value.filter((color) => typeof color === 'string' && color.trim().length > 0);
        return cleaned.length ? cleaned : [fallback];
    }
    if (typeof value === 'string' && value.trim().length > 0) return [value];
    return [fallback];
};

const BackgroundAccents = ({ className = '' }) => {
    const { project, userProfile, previewThemeConfig } = useStore();

    const config = previewThemeConfig || userProfile?.theme_config || project?.theme_config || {};
    const finalConfig = useMemo(() => ({ ...defaultThemeConfig, ...config }), [config]);

    const rawCount = Number(finalConfig.bg_accent_count ?? 0);
    const rawOpacity = Number(finalConfig.bg_accent_opacity ?? defaultThemeConfig.bg_accent_opacity);
    const rawBlur = Number(finalConfig.bg_accent_blur ?? defaultThemeConfig.bg_accent_blur);
    const accentCount = clamp(Number.isFinite(rawCount) ? rawCount : 0, 0, 3);
    const accentOpacity = clamp(Number.isFinite(rawOpacity) ? rawOpacity : defaultThemeConfig.bg_accent_opacity, 0, 0.6);
    const accentBlur = clamp(Number.isFinite(rawBlur) ? rawBlur : defaultThemeConfig.bg_accent_blur, 0, 240);
    const accentColors = normalizeAccentColors(finalConfig.bg_accent_colors, finalConfig.accent_color || defaultThemeConfig.accent_color);

    const accentNodes = [
        { className: 'top-[-18%] left-[-12%] w-[45%] h-[45%]' },
        { className: 'bottom-[-20%] right-[-14%] w-[42%] h-[42%]' },
        { className: 'top-[22%] right-[-12%] w-[32%] h-[32%]' },
    ];

    if (accentCount === 0) {
        return null;
    }

    return (
        <div className={`theme-atmosphere ${className}`}>
            {accentNodes.slice(0, accentCount).map((item, index) => (
                <div
                    key={item.className}
                    className={`theme-accent ${item.className}`}
                    style={{
                        backgroundColor: accentColors[index % accentColors.length],
                        opacity: accentOpacity,
                        filter: `blur(${accentBlur}px)`
                    }}
                />
            ))}
        </div>
    );
};

export default BackgroundAccents;
