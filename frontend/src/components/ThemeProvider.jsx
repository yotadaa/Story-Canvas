import React, { useEffect } from 'react';
import useStore from '../store/useStore';
import { templates } from '../utils/themeTemplates';

const ThemeProvider = ({ children }) => {
    const { project } = useStore();

    const applyTheme = (config) => {
        const root = document.documentElement;
        const currentTemplate = templates[config.template] || templates['light'];

        // Apply base template colors
        for (const [key, value] of Object.entries(currentTemplate)) {
            root.style.setProperty(key, value);
        }

        // Apply custom overrides if they exist in config
        if (config.accent_color) root.style.setProperty('--accent-color', config.accent_color);
        if (config.bg_gradient_start) root.style.setProperty('--bg-color-1', config.bg_gradient_start);
        if (config.bg_gradient_end) root.style.setProperty('--bg-color-2', config.bg_gradient_end);
        if (config.text_primary) root.style.setProperty('--text-primary', config.text_primary);
        if (config.text_secondary) root.style.setProperty('--text-secondary', config.text_secondary);

        // Helper function for glassmorphism
        const processBgColor = (customColor, defaultVarKey) => {
            let finalBg = customColor || currentTemplate[defaultVarKey];
            if (config.glassmorphism !== false) {
                if (finalBg.startsWith('#') && finalBg.length === 7) {
                    const r = parseInt(finalBg.slice(1, 3), 16);
                    const g = parseInt(finalBg.slice(3, 5), 16);
                    const b = parseInt(finalBg.slice(5, 7), 16);
                    finalBg = `rgba(${r}, ${g}, ${b}, 0.6)`;
                }
            } else {
                if (finalBg.startsWith('rgba')) {
                    finalBg = config.template === 'dark' ? '#1f2937' : '#ffffff';
                }
            }
            return finalBg;
        };

        const finalCardBg = processBgColor(config.card_color, '--card-bg-color');
        const finalSidebarBg = processBgColor(config.sidebar_color, '--sidebar-bg-color');

        root.style.setProperty('--card-bg-color', finalCardBg);
        root.style.setProperty('--sidebar-bg-color', finalSidebarBg);

        const isGlass = config.glassmorphism !== false;
        root.style.setProperty('--glass-blur', isGlass ? `${config.blur_amount !== undefined ? config.blur_amount : 10}px` : '0px');
    };

    useEffect(() => {
        if (!project || !project.theme_config) {
            applyTheme({ template: 'light' });
            return;
        }
        applyTheme(project.theme_config);
    }, [project]);

    return <>{children}</>;
};

export default ThemeProvider;
