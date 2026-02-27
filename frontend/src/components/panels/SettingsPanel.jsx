import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Save, Type, ArrowLeft, Palette, Sliders, Droplet, RotateCcw } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomSelect from '../ui/CustomSelect';
import CustomInput from '../ui/CustomInput';
import CustomTextArea from '../ui/CustomTextArea';
import CustomRange from '../ui/CustomRange';
import CustomColorInput from '../ui/CustomColorInput';
import CustomFileInput from '../ui/CustomFileInput';
import { defaultThemeConfig, templateConfigs } from '../../utils/themeTemplates';

const normalizeAccentColors = (value, fallback) => {
    if (Array.isArray(value)) {
        const cleaned = value.filter((color) => typeof color === 'string' && color.trim().length > 0);
        return cleaned.length ? cleaned : [fallback];
    }
    if (typeof value === 'string' && value.trim().length > 0) return [value];
    return [fallback];
};

const SettingsPanel = ({ mode = 'project', hideBorder = false }) => {
    const {
        project,
        userProfile,
        updateProjectSettings,
        updateUserSettings,
        currentProjectId,
        setPreviewThemeConfig,
        clearPreviewThemeConfig
    } = useStore();

    // Project Settings
    const [title, setTitle] = useState(project?.title || '');
    const [description, setDescription] = useState(project?.description || '');
    const [fontSize, setFontSize] = useState(project?.default_font_size || 14);
    const [fontFamily, setFontFamily] = useState(project?.default_font_family || 'Inter');
    const [coverImage, setCoverImage] = useState(project?.cover_image || '');

    // Global Settings
    const [template, setTemplate] = useState(userProfile?.theme_config?.template || defaultThemeConfig.template);
    const [accentColor, setAccentColor] = useState(userProfile?.theme_config?.accent_color || defaultThemeConfig.accent_color);
    const [cardColor, setCardColor] = useState(userProfile?.theme_config?.card_color || defaultThemeConfig.card_color);
    const [sidebarColor, setSidebarColor] = useState(userProfile?.theme_config?.sidebar_color || defaultThemeConfig.sidebar_color);
    const [bgGradientStart, setBgGradientStart] = useState(userProfile?.theme_config?.bg_gradient_start || defaultThemeConfig.bg_gradient_start);
    const [bgGradientEnd, setBgGradientEnd] = useState(userProfile?.theme_config?.bg_gradient_end || defaultThemeConfig.bg_gradient_end);
    const [bgBaseColor, setBgBaseColor] = useState(userProfile?.theme_config?.bg_base_color || defaultThemeConfig.bg_base_color);
    const [bgAccentColors, setBgAccentColors] = useState(
        normalizeAccentColors(
            userProfile?.theme_config?.bg_accent_colors ?? defaultThemeConfig.bg_accent_colors,
            defaultThemeConfig.accent_color
        )
    );
    const [bgAccentCount, setBgAccentCount] = useState(userProfile?.theme_config?.bg_accent_count ?? defaultThemeConfig.bg_accent_count);
    const [bgAccentOpacity, setBgAccentOpacity] = useState(userProfile?.theme_config?.bg_accent_opacity ?? defaultThemeConfig.bg_accent_opacity);
    const [bgAccentBlur, setBgAccentBlur] = useState(userProfile?.theme_config?.bg_accent_blur ?? defaultThemeConfig.bg_accent_blur);
    const [textPrimary, setTextPrimary] = useState(userProfile?.theme_config?.text_primary || defaultThemeConfig.text_primary);
    const [textSecondary, setTextSecondary] = useState(userProfile?.theme_config?.text_secondary || defaultThemeConfig.text_secondary);
    const [glassmorphism, setGlassmorphism] = useState(userProfile?.theme_config?.glassmorphism !== false);
    const [blurAmount, setBlurAmount] = useState(userProfile?.theme_config?.blur_amount !== undefined ? userProfile?.theme_config?.blur_amount : defaultThemeConfig.blur_amount);
    const [cardOpacity, setCardOpacity] = useState(userProfile?.theme_config?.card_opacity ?? defaultThemeConfig.card_opacity);
    const [sidebarOpacity, setSidebarOpacity] = useState(userProfile?.theme_config?.sidebar_opacity ?? defaultThemeConfig.sidebar_opacity);
    const [gridEnabled, setGridEnabled] = useState(userProfile?.theme_config?.grid_enabled ?? defaultThemeConfig.grid_enabled);
    const [gridOpacity, setGridOpacity] = useState(userProfile?.theme_config?.grid_opacity ?? defaultThemeConfig.grid_opacity);
    const [gridSize, setGridSize] = useState(userProfile?.theme_config?.grid_size ?? defaultThemeConfig.grid_size);
    const [gridColor, setGridColor] = useState(userProfile?.theme_config?.grid_color ?? defaultThemeConfig.grid_color);
    const [panelRadius, setPanelRadius] = useState(userProfile?.theme_config?.panel_radius ?? defaultThemeConfig.panel_radius);
    const [nodeRadius, setNodeRadius] = useState(userProfile?.theme_config?.node_radius ?? defaultThemeConfig.node_radius);
    const [borderAlpha, setBorderAlpha] = useState(userProfile?.theme_config?.border_alpha ?? defaultThemeConfig.border_alpha);
    const [shadowStrength, setShadowStrength] = useState(userProfile?.theme_config?.shadow_strength ?? defaultThemeConfig.shadow_strength);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (project && mode === 'project') {
            setTitle(project.title || '');
            setDescription(project.description || '');
            setFontSize(project.default_font_size || 14);
            setFontFamily(project.default_font_family || 'Inter');
            setCoverImage(project.cover_image || '');
        }
    }, [project, mode]);

    useEffect(() => {
        if (userProfile && mode === 'global') {
            if (userProfile.theme_config) {
                setTemplate(userProfile.theme_config.template || defaultThemeConfig.template);
                setAccentColor(userProfile.theme_config.accent_color || defaultThemeConfig.accent_color);
                setCardColor(userProfile.theme_config.card_color || defaultThemeConfig.card_color);
                setSidebarColor(userProfile.theme_config.sidebar_color || defaultThemeConfig.sidebar_color);
                setBgGradientStart(userProfile.theme_config.bg_gradient_start || defaultThemeConfig.bg_gradient_start);
                setBgGradientEnd(userProfile.theme_config.bg_gradient_end || defaultThemeConfig.bg_gradient_end);
                setBgBaseColor(userProfile.theme_config.bg_base_color || defaultThemeConfig.bg_base_color);
                setBgAccentColors(
                    normalizeAccentColors(
                        userProfile.theme_config.bg_accent_colors ?? defaultThemeConfig.bg_accent_colors,
                        defaultThemeConfig.accent_color
                    )
                );
                setBgAccentCount(userProfile.theme_config.bg_accent_count ?? defaultThemeConfig.bg_accent_count);
                setBgAccentOpacity(userProfile.theme_config.bg_accent_opacity ?? defaultThemeConfig.bg_accent_opacity);
                setBgAccentBlur(userProfile.theme_config.bg_accent_blur ?? defaultThemeConfig.bg_accent_blur);
                setTextPrimary(userProfile.theme_config.text_primary || defaultThemeConfig.text_primary);
                setTextSecondary(userProfile.theme_config.text_secondary || defaultThemeConfig.text_secondary);
                setGlassmorphism(userProfile.theme_config.glassmorphism !== false);
                setBlurAmount(userProfile.theme_config.blur_amount !== undefined ? userProfile.theme_config.blur_amount : defaultThemeConfig.blur_amount);
                setCardOpacity(userProfile.theme_config.card_opacity ?? defaultThemeConfig.card_opacity);
                setSidebarOpacity(userProfile.theme_config.sidebar_opacity ?? defaultThemeConfig.sidebar_opacity);
                setGridEnabled(userProfile.theme_config.grid_enabled ?? defaultThemeConfig.grid_enabled);
                setGridOpacity(userProfile.theme_config.grid_opacity ?? defaultThemeConfig.grid_opacity);
                setGridSize(userProfile.theme_config.grid_size ?? defaultThemeConfig.grid_size);
                setGridColor(userProfile.theme_config.grid_color ?? defaultThemeConfig.grid_color);
                setPanelRadius(userProfile.theme_config.panel_radius ?? defaultThemeConfig.panel_radius);
                setNodeRadius(userProfile.theme_config.node_radius ?? defaultThemeConfig.node_radius);
                setBorderAlpha(userProfile.theme_config.border_alpha ?? defaultThemeConfig.border_alpha);
                setShadowStrength(userProfile.theme_config.shadow_strength ?? defaultThemeConfig.shadow_strength);
            }
        }
    }, [userProfile, mode]);

    useEffect(() => {
        if (mode !== 'global') return;

        setPreviewThemeConfig({
            template,
            accent_color: accentColor,
            card_color: cardColor,
            sidebar_color: sidebarColor,
            bg_gradient_start: bgGradientStart,
            bg_gradient_end: bgGradientEnd,
            bg_base_color: bgBaseColor,
            bg_accent_colors: bgAccentColors,
            bg_accent_count: bgAccentCount,
            bg_accent_opacity: bgAccentOpacity,
            bg_accent_blur: bgAccentBlur,
            text_primary: textPrimary,
            text_secondary: textSecondary,
            glassmorphism,
            blur_amount: blurAmount,
            card_opacity: cardOpacity,
            sidebar_opacity: sidebarOpacity,
            grid_enabled: gridEnabled,
            grid_opacity: gridOpacity,
            grid_size: gridSize,
            grid_color: gridColor,
            panel_radius: panelRadius,
            node_radius: nodeRadius,
            border_alpha: borderAlpha,
            shadow_strength: shadowStrength
        });
    }, [
        mode,
        template,
        accentColor,
        cardColor,
        sidebarColor,
        bgGradientStart,
        bgGradientEnd,
        bgBaseColor,
        bgAccentColors,
        bgAccentCount,
        bgAccentOpacity,
        bgAccentBlur,
        textPrimary,
        textSecondary,
        glassmorphism,
        blurAmount,
        cardOpacity,
        sidebarOpacity,
        gridEnabled,
        gridOpacity,
        gridSize,
        gridColor,
        panelRadius,
        nodeRadius,
        borderAlpha,
        shadowStrength,
        setPreviewThemeConfig
    ]);

    useEffect(() => () => {
        clearPreviewThemeConfig();
    }, [clearPreviewThemeConfig]);

    const fontOptions = [
        { value: 'Inter', label: 'Inter' },
        { value: 'Roboto', label: 'Roboto' },
        { value: 'Merriweather', label: 'Merriweather' },
        { value: 'Playfair Display', label: 'Playfair' },
        { value: 'Fira Code', label: 'Fira Code' },
        { value: 'Georgia', label: 'Georgia' },
        { value: 'Verdana', label: 'Verdana' },
    ];

    const sizeOptions = [10, 12, 14, 16, 18, 20, 24, 28, 32].map(s => ({ value: s, label: `${s}px` }));

    const applyTemplateDefaults = (templateKey) => {
        const preset = templateConfigs[templateKey];
        if (!preset) return;
        setAccentColor(preset.accent_color);
        setBgGradientStart(preset.bg_gradient_start);
        setBgGradientEnd(preset.bg_gradient_end);
        setBgBaseColor(preset.bg_base_color || preset.bg_gradient_start || defaultThemeConfig.bg_base_color);
        setBgAccentColors(
            normalizeAccentColors(
                preset.bg_accent_colors ?? defaultThemeConfig.bg_accent_colors,
                preset.accent_color
            )
        );
        if (preset.bg_accent_count !== undefined) setBgAccentCount(preset.bg_accent_count);
        if (preset.bg_accent_opacity !== undefined) setBgAccentOpacity(preset.bg_accent_opacity);
        if (preset.bg_accent_blur !== undefined) setBgAccentBlur(preset.bg_accent_blur);
        setCardColor(preset.card_color);
        setSidebarColor(preset.sidebar_color);
        setTextPrimary(preset.text_primary);
        setTextSecondary(preset.text_secondary);
        if (preset.card_opacity !== undefined) setCardOpacity(preset.card_opacity);
        if (preset.sidebar_opacity !== undefined) setSidebarOpacity(preset.sidebar_opacity);
        if (preset.glassmorphism !== undefined) setGlassmorphism(preset.glassmorphism);
    };

    const updateAccentColor = (index, value) => {
        setBgAccentColors((prev) => {
            const next = Array.isArray(prev) ? [...prev] : [];
            while (next.length < 3) next.push(defaultThemeConfig.accent_color);
            next[index] = value;
            return next;
        });
    };

    const handleSave = async () => {
        setIsSaving(true);
        if (mode === 'global') {
            await updateUserSettings({
                template,
                accent_color: accentColor,
                card_color: cardColor,
                sidebar_color: sidebarColor,
                bg_gradient_start: bgGradientStart,
                bg_gradient_end: bgGradientEnd,
                bg_base_color: bgBaseColor,
                bg_accent_colors: bgAccentColors,
                bg_accent_count: bgAccentCount,
                bg_accent_opacity: bgAccentOpacity,
                bg_accent_blur: bgAccentBlur,
                text_primary: textPrimary,
                text_secondary: textSecondary,
                glassmorphism,
                blur_amount: blurAmount,
                card_opacity: cardOpacity,
                sidebar_opacity: sidebarOpacity,
                grid_enabled: gridEnabled,
                grid_opacity: gridOpacity,
                grid_size: gridSize,
                grid_color: gridColor,
                panel_radius: panelRadius,
                node_radius: nodeRadius,
                border_alpha: borderAlpha,
                shadow_strength: shadowStrength
            });
            clearPreviewThemeConfig();
        } else {
            await updateProjectSettings(currentProjectId, {
                title,
                description,
                default_font_size: fontSize,
                default_font_family: fontFamily,
                cover_image: coverImage || null
            });
        }
        setIsSaving(false);
    };

    const handleResetTheme = async () => {
        setTemplate(defaultThemeConfig.template);
        setAccentColor(defaultThemeConfig.accent_color);
        setCardColor(defaultThemeConfig.card_color);
        setSidebarColor(defaultThemeConfig.sidebar_color);
        setBgGradientStart(defaultThemeConfig.bg_gradient_start);
        setBgGradientEnd(defaultThemeConfig.bg_gradient_end);
        setBgBaseColor(defaultThemeConfig.bg_base_color);
        setBgAccentColors(defaultThemeConfig.bg_accent_colors);
        setBgAccentCount(defaultThemeConfig.bg_accent_count);
        setBgAccentOpacity(defaultThemeConfig.bg_accent_opacity);
        setBgAccentBlur(defaultThemeConfig.bg_accent_blur);
        setTextPrimary(defaultThemeConfig.text_primary);
        setTextSecondary(defaultThemeConfig.text_secondary);
        setGlassmorphism(defaultThemeConfig.glassmorphism);
        setBlurAmount(defaultThemeConfig.blur_amount);
        setCardOpacity(defaultThemeConfig.card_opacity);
        setSidebarOpacity(defaultThemeConfig.sidebar_opacity);
        setGridEnabled(defaultThemeConfig.grid_enabled);
        setGridOpacity(defaultThemeConfig.grid_opacity);
        setGridSize(defaultThemeConfig.grid_size);
        setGridColor(defaultThemeConfig.grid_color);
        setPanelRadius(defaultThemeConfig.panel_radius);
        setNodeRadius(defaultThemeConfig.node_radius);
        setBorderAlpha(defaultThemeConfig.border_alpha);
        setShadowStrength(defaultThemeConfig.shadow_strength);

        setIsSaving(true);
        await updateUserSettings({ ...defaultThemeConfig });
        setIsSaving(false);
    };

    return (
        <div className="h-full flex flex-col p-4 sm:p-6 lg:p-8 overflow-hidden max-w-2xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-50 rounded-2xl text-blue-600 shadow-sm">
                        <Settings size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-800 tracking-tight">{mode === 'global' ? 'Global Settings' : 'Project Settings'}</h2>
                        <p className="text-sm text-gray-400 font-medium">{mode === 'global' ? 'Configure global defaults for all projects' : 'Configure current project details'}</p>
                    </div>
                </div>
                {mode === 'global' && (
                    <button
                        onClick={handleResetTheme}
                        className="text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-gray-600 px-3 py-2 rounded-xl border border-gray-200 bg-white/60"
                    >
                        <span className="inline-flex items-center gap-2">
                            <RotateCcw size={14} />
                            Reset Theme
                        </span>
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                {mode === 'global' ? (
                    <>
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 mb-2">
                                <Palette size={18} className="text-purple-500" />
                                <h3 className="text-lg font-bold text-gray-700">Theme Configuration</h3>
                            </div>

                            <div className="rounded-2xl border border-white/50 bg-white/55 p-4 shadow-sm">
                                <div className="flex items-center justify-between mb-3">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Live Preview</p>
                                    <span className="text-[10px] text-gray-400">Perubahan langsung diterapkan ke UI.</span>
                                </div>
                                <div
                                    className="rounded-2xl p-4 border border-white/60"
                                    style={{
                                        backgroundColor: bgBaseColor,
                                        backgroundImage: `linear-gradient(135deg, ${bgGradientStart} 0%, ${bgGradientEnd} 100%)`
                                    }}
                                >
                                    <div className="rounded-xl px-3 py-2 border border-white/40 mb-3" style={{ backgroundColor: sidebarColor }}>
                                        <p className="text-xs font-semibold" style={{ color: textSecondary }}>Sidebar / Toolbar</p>
                                    </div>
                                    <div
                                        className="rounded-xl p-3 border"
                                        style={{
                                            backgroundColor: cardColor,
                                            borderColor: `rgba(15, 23, 42, ${borderAlpha})`
                                        }}
                                    >
                                        <p className="text-sm font-semibold mb-1" style={{ color: textPrimary }}>Sample Bubble</p>
                                        <p className="text-xs leading-relaxed" style={{ color: textSecondary }}>
                                            Accent dipakai untuk state aktif, outline, dan tombol utama.
                                        </p>
                                        <div className="mt-3 inline-flex items-center px-3 py-1.5 rounded-lg text-white text-xs font-semibold" style={{ backgroundColor: accentColor }}>
                                            Accent Action
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Base Template</label>
                                    <CustomSelect
                                        value={template}
                                        onChange={(e) => {
                                            const nextTemplate = e.target.value;
                                            setTemplate(nextTemplate);
                                            applyTemplateDefaults(nextTemplate);
                                        }}
                                        options={[
                                            { value: 'light', label: 'Light Theme' },
                                            { value: 'calm_writer', label: 'Calm Writer' },
                                            { value: 'soft_glass', label: 'Soft Glass' },
                                            { value: 'minimal_clean', label: 'Minimal Clean' },
                                            { value: 'warm_paper', label: 'Warm Paper' },
                                            { value: 'dreamy_pastel', label: 'Dreamy Pastel' },
                                            { value: 'ocean_calm', label: 'Ocean Calm' },
                                            { value: 'focus_blue', label: 'Focus Blue' },
                                            { value: 'soft_mono', label: 'Soft Mono' },
                                            { value: 'creative_flow', label: 'Creative Flow' },
                                            { value: 'ultra_light_air', label: 'Ultra Light Air' },
                                            { value: 'dark', label: 'Dark Theme' },
                                            { value: 'aquatic', label: 'Aquatic Theme' }
                                        ]}
                                        className="w-full bg-white border border-gray-100 rounded-xl"
                                        labelStyle={{ fontSize: '14px', fontWeight: 'semibold' }}
                                    />
                                </div>

                                <div className="flex flex-col justify-center space-y-2">
                                    <div className="flex items-center justify-between px-1">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                            <Droplet size={14} className="text-blue-400" />
                                            Glassmorphism
                                        </label>
                                        <button
                                            onClick={() => setGlassmorphism(!glassmorphism)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${glassmorphism ? 'bg-blue-600' : 'bg-gray-200'
                                                }`}
                                        >
                                            <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${glassmorphism ? 'translate-x-6' : 'translate-x-1'
                                                    }`}
                                            />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Accent Color</label>
                                    <div className="flex gap-2">
                                        <CustomColorInput
                                            value={accentColor}
                                            onChange={(e) => setAccentColor(e.target.value)}
                                            className="w-16 shadow-sm"
                                        />
                                        <CustomInput
                                            value={accentColor}
                                            onChange={(e) => setAccentColor(e.target.value)}
                                            className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
                                        />
                                    </div>
                                </div>

                                {glassmorphism && (
                                    <div className="space-y-3 md:col-span-2 pt-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                                            <Sliders size={14} /> Blur Amount ({blurAmount}px)
                                        </label>
                                        <CustomRange
                                            min="0"
                                            max="30"
                                            value={blurAmount}
                                            onChange={(e) => setBlurAmount(parseInt(e.target.value))}
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="pt-6 border-t border-gray-100/50">
                                <h4 className="text-sm font-bold text-gray-600 mb-4">Detailed Colors (Optional Overrides)</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Base Background</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={bgBaseColor} onChange={(e) => setBgBaseColor(e.target.value)} />
                                            <CustomInput value={bgBaseColor} onChange={(e) => setBgBaseColor(e.target.value)} placeholder="#FAFAFA" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Background Start</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={bgGradientStart} onChange={(e) => setBgGradientStart(e.target.value)} />
                                            <CustomInput value={bgGradientStart} onChange={(e) => setBgGradientStart(e.target.value)} placeholder="#FAFAFA" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Background End</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={bgGradientEnd} onChange={(e) => setBgGradientEnd(e.target.value)} />
                                            <CustomInput value={bgGradientEnd} onChange={(e) => setBgGradientEnd(e.target.value)} placeholder="#F4F6F8" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Sidebar Background</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={sidebarColor} onChange={(e) => setSidebarColor(e.target.value)} />
                                            <CustomInput value={sidebarColor} onChange={(e) => setSidebarColor(e.target.value)} placeholder="RGBA/Hex" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Node Background</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={cardColor} onChange={(e) => setCardColor(e.target.value)} />
                                            <CustomInput value={cardColor} onChange={(e) => setCardColor(e.target.value)} placeholder="RGBA/Hex" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Text Primary</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={textPrimary} onChange={(e) => setTextPrimary(e.target.value)} />
                                            <CustomInput value={textPrimary} onChange={(e) => setTextPrimary(e.target.value)} placeholder="#1f2937" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Text Muted</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={textSecondary} onChange={(e) => setTextSecondary(e.target.value)} />
                                            <CustomInput value={textSecondary} onChange={(e) => setTextSecondary(e.target.value)} placeholder="#6b7280" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-gray-100/50">
                                <h4 className="text-sm font-bold text-gray-600 mb-4">Background Accents</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Accent Count ({bgAccentCount})</label>
                                        <CustomRange
                                            min="0"
                                            max="3"
                                            step="1"
                                            value={bgAccentCount}
                                            onChange={(e) => setBgAccentCount(parseInt(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Accent Opacity ({bgAccentOpacity})</label>
                                        <CustomRange
                                            min="0"
                                            max="0.4"
                                            step="0.02"
                                            value={bgAccentOpacity}
                                            onChange={(e) => setBgAccentOpacity(parseFloat(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2 md:col-span-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Accent Blur ({bgAccentBlur}px)</label>
                                        <CustomRange
                                            min="40"
                                            max="220"
                                            step="10"
                                            value={bgAccentBlur}
                                            onChange={(e) => setBgAccentBlur(parseInt(e.target.value))}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                    {[0, 1, 2].map((index) => (
                                        <div key={index} className="space-y-2">
                                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">
                                                Accent Color {index + 1}
                                            </label>
                                            <div className="flex gap-2">
                                                <CustomColorInput
                                                    value={bgAccentColors[index] || defaultThemeConfig.accent_color}
                                                    onChange={(e) => updateAccentColor(index, e.target.value)}
                                                />
                                                <CustomInput
                                                    value={bgAccentColors[index] || defaultThemeConfig.accent_color}
                                                    onChange={(e) => updateAccentColor(index, e.target.value)}
                                                    placeholder="#2563eb"
                                                    className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[11px] text-gray-400 mt-3">Only the first {bgAccentCount} colors are used for the background glow.</p>
                            </div>

                            <div className="pt-6 border-t border-gray-100/50">
                                <h4 className="text-sm font-bold text-gray-600 mb-4">Surface & Depth</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Card Opacity ({cardOpacity})</label>
                                        <CustomRange
                                            min="0.2"
                                            max="1"
                                            step="0.05"
                                            value={cardOpacity}
                                            onChange={(e) => setCardOpacity(parseFloat(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Sidebar Opacity ({sidebarOpacity})</label>
                                        <CustomRange
                                            min="0.2"
                                            max="1"
                                            step="0.05"
                                            value={sidebarOpacity}
                                            onChange={(e) => setSidebarOpacity(parseFloat(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Panel Radius ({panelRadius}px)</label>
                                        <CustomRange
                                            min="8"
                                            max="32"
                                            value={panelRadius}
                                            onChange={(e) => setPanelRadius(parseInt(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Node Radius ({nodeRadius}px)</label>
                                        <CustomRange
                                            min="8"
                                            max="32"
                                            value={nodeRadius}
                                            onChange={(e) => setNodeRadius(parseInt(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Border Alpha ({borderAlpha})</label>
                                        <CustomRange
                                            min="0.05"
                                            max="0.4"
                                            step="0.01"
                                            value={borderAlpha}
                                            onChange={(e) => setBorderAlpha(parseFloat(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Shadow Strength ({shadowStrength})</label>
                                        <CustomRange
                                            min="0.02"
                                            max="0.2"
                                            step="0.01"
                                            value={shadowStrength}
                                            onChange={(e) => setShadowStrength(parseFloat(e.target.value))}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-gray-100/50">
                                <h4 className="text-sm font-bold text-gray-600 mb-4">Canvas Grid</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex items-center justify-between px-1">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Grid Enabled</label>
                                        <button
                                            onClick={() => setGridEnabled(!gridEnabled)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${gridEnabled ? 'bg-blue-600' : 'bg-gray-200'}`}
                                        >
                                            <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${gridEnabled ? 'translate-x-6' : 'translate-x-1'}`}
                                            />
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Grid Opacity ({gridOpacity})</label>
                                        <CustomRange
                                            min="0"
                                            max="1"
                                            step="0.05"
                                            value={gridOpacity}
                                            onChange={(e) => setGridOpacity(parseFloat(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Grid Size ({gridSize}px)</label>
                                        <CustomRange
                                            min="12"
                                            max="48"
                                            value={gridSize}
                                            onChange={(e) => setGridSize(parseInt(e.target.value))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Grid Color</label>
                                        <div className="flex gap-2">
                                            <CustomColorInput value={gridColor} onChange={(e) => setGridColor(e.target.value)} />
                                            <CustomInput value={gridColor} onChange={(e) => setGridColor(e.target.value)} placeholder="#cbd5e1" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 mb-2">
                                <Settings size={18} className="text-blue-500" />
                                <h3 className="text-lg font-bold text-gray-700">Project Details</h3>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Project Name</label>
                                    <CustomInput
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="w-full px-4 py-3 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 font-medium"
                                        placeholder="Enter project name..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Project Description</label>
                                    <CustomTextArea
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="w-full px-4 py-3 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 min-h-[100px] resize-none"
                                        placeholder="What is this project about?"
                                        rows={4}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 pt-8 border-t border-gray-100">
                            <div className="flex items-center gap-3 mb-2">
                                <Type size={18} className="text-blue-500" />
                                <h3 className="text-lg font-bold text-gray-700">Global Typography</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Default Font Family</label>
                                    <CustomSelect
                                        value={fontFamily}
                                        onChange={(e) => setFontFamily(e.target.value)}
                                        options={fontOptions}
                                        className="w-full bg-white border border-gray-100 rounded-xl"
                                        labelStyle={{ fontSize: '14px', fontWeight: 'semibold' }}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Default Font Size</label>
                                    <CustomSelect
                                        value={fontSize}
                                        onChange={(e) => setFontSize(parseInt(e.target.value))}
                                        options={sizeOptions}
                                        className="w-full bg-white border border-gray-100 rounded-xl"
                                        labelStyle={{ fontSize: '14px', fontWeight: 'semibold' }}
                                    />
                                </div>
                            </div>

                            <div className="p-6 bg-gray-50/50 rounded-2xl border border-gray-100 mt-4">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Typography Preview</p>
                                <p style={{ fontFamily, fontSize: `${fontSize}px` }} className="text-gray-800 leading-relaxed">
                                    The quick brown fox jumps over the lazy dog. This is how your story content will look by default.
                                    Individual bubbles can still have their own custom font settings to override this.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-6 pt-8 border-t border-gray-100">
                            <div className="flex items-center gap-3 mb-2">
                                <Palette size={18} className="text-emerald-500" />
                                <h3 className="text-lg font-bold text-gray-700">Project Cover</h3>
                            </div>

                            <div className="flex flex-col md:flex-row gap-6 items-start">
                                <div className="w-full md:w-64 aspect-[16/9] rounded-2xl border border-white/60 bg-white/40 overflow-hidden flex items-center justify-center relative">
                                    {coverImage ? (
                                        <img src={coverImage} alt="Project cover" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="text-center text-gray-400">
                                            <Palette size={22} className="mx-auto mb-2" />
                                            <p className="text-xs font-medium">No cover image</p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 space-y-3">
                                    <div>
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Upload Cover</label>
                                        <CustomFileInput
                                            accept="image/*"
                                            className="mt-2 w-full text-sm"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (!file) return;
                                                const reader = new FileReader();
                                                reader.onload = () => {
                                                    if (typeof reader.result === 'string') {
                                                        setCoverImage(reader.result);
                                                    }
                                                };
                                                reader.readAsDataURL(file);
                                            }}
                                        />
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setCoverImage('')}
                                            className="px-4 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs font-semibold uppercase tracking-widest hover:bg-gray-50 disabled:opacity-50"
                                            disabled={!coverImage}
                                        >
                                            Remove Cover
                                        </button>
                                    </div>
                                    <p className="text-xs text-gray-400">Cover disimpan bersama project dan tampil di dashboard.</p>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                <div className="pt-8 mt-8 border-t border-gray-100 flex justify-end pb-8">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSave}
                        disabled={isSaving}
                        className={`flex items-center gap-2 px-8 py-3 rounded-2xl font-bold text-sm transition-all shadow-lg
                            ${isSaving ? 'bg-gray-400 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200'}
                        `}
                    >
                        {isSaving ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Save size={18} />
                        )}
                        Save Changes
                    </motion.button>
                </div>
            </div>
        </div>
    );
};

export default SettingsPanel;
