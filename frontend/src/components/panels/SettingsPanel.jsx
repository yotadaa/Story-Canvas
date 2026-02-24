import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Save, Type, ArrowLeft, Palette, Sliders, Droplet, RotateCcw } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomSelect from '../ui/CustomSelect';
import { defaultThemeConfig, templateConfigs } from '../../utils/themeTemplates';

const SettingsPanel = ({ mode = 'project' }) => {
    const { project, userProfile, updateProjectSettings, updateUserSettings, currentProjectId } = useStore();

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
        setCardColor(preset.card_color);
        setSidebarColor(preset.sidebar_color);
        setTextPrimary(preset.text_primary);
        setTextSecondary(preset.text_secondary);
        if (preset.card_opacity !== undefined) setCardOpacity(preset.card_opacity);
        if (preset.sidebar_opacity !== undefined) setSidebarOpacity(preset.sidebar_opacity);
        if (preset.glassmorphism !== undefined) setGlassmorphism(preset.glassmorphism);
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
        <div className="h-full flex flex-col p-8 overflow-hidden max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-10">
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

            <div className="space-y-8 bg-white/60 backdrop-blur-xl p-8 rounded-4xl border border-white/50 shadow-sm flex-1 overflow-y-auto custom-scrollbar theme-panel">
                {mode === 'global' ? (
                    <>
                        <div className="space-y-6">
                            <div className="flex items-center gap-3 mb-2">
                                <Palette size={18} className="text-purple-500" />
                                <h3 className="text-lg font-bold text-gray-700">Theme Configuration</h3>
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
                                        <input
                                            type="color"
                                            value={accentColor}
                                            onChange={(e) => setAccentColor(e.target.value)}
                                            className="h-10 w-16 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer shadow-sm"
                                        />
                                        <input
                                            type="text"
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
                                        <input
                                            type="range"
                                            min="0"
                                            max="30"
                                            value={blurAmount}
                                            onChange={(e) => setBlurAmount(parseInt(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="pt-6 border-t border-gray-100/50">
                                <h4 className="text-sm font-bold text-gray-600 mb-4">Detailed Colors (Optional Overrides)</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Background Start</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={bgGradientStart} onChange={(e) => setBgGradientStart(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={bgGradientStart} onChange={(e) => setBgGradientStart(e.target.value)} placeholder="#FAFAFA" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Background End</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={bgGradientEnd} onChange={(e) => setBgGradientEnd(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={bgGradientEnd} onChange={(e) => setBgGradientEnd(e.target.value)} placeholder="#F4F6F8" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Sidebar Background</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={sidebarColor} onChange={(e) => setSidebarColor(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={sidebarColor} onChange={(e) => setSidebarColor(e.target.value)} placeholder="RGBA/Hex" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Node Background</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={cardColor} onChange={(e) => setCardColor(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={cardColor} onChange={(e) => setCardColor(e.target.value)} placeholder="RGBA/Hex" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Text Primary</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={textPrimary} onChange={(e) => setTextPrimary(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={textPrimary} onChange={(e) => setTextPrimary(e.target.value)} placeholder="#1f2937" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Text Muted</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={textSecondary} onChange={(e) => setTextSecondary(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={textSecondary} onChange={(e) => setTextSecondary(e.target.value)} placeholder="#6b7280" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-gray-100/50">
                                <h4 className="text-sm font-bold text-gray-600 mb-4">Surface & Depth</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Card Opacity ({cardOpacity})</label>
                                        <input
                                            type="range"
                                            min="0.2"
                                            max="1"
                                            step="0.05"
                                            value={cardOpacity}
                                            onChange={(e) => setCardOpacity(parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Sidebar Opacity ({sidebarOpacity})</label>
                                        <input
                                            type="range"
                                            min="0.2"
                                            max="1"
                                            step="0.05"
                                            value={sidebarOpacity}
                                            onChange={(e) => setSidebarOpacity(parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Panel Radius ({panelRadius}px)</label>
                                        <input
                                            type="range"
                                            min="8"
                                            max="32"
                                            value={panelRadius}
                                            onChange={(e) => setPanelRadius(parseInt(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Node Radius ({nodeRadius}px)</label>
                                        <input
                                            type="range"
                                            min="8"
                                            max="32"
                                            value={nodeRadius}
                                            onChange={(e) => setNodeRadius(parseInt(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Border Alpha ({borderAlpha})</label>
                                        <input
                                            type="range"
                                            min="0.05"
                                            max="0.4"
                                            step="0.01"
                                            value={borderAlpha}
                                            onChange={(e) => setBorderAlpha(parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Shadow Strength ({shadowStrength})</label>
                                        <input
                                            type="range"
                                            min="0.02"
                                            max="0.2"
                                            step="0.01"
                                            value={shadowStrength}
                                            onChange={(e) => setShadowStrength(parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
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
                                        <input
                                            type="range"
                                            min="0"
                                            max="1"
                                            step="0.05"
                                            value={gridOpacity}
                                            onChange={(e) => setGridOpacity(parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Grid Size ({gridSize}px)</label>
                                        <input
                                            type="range"
                                            min="12"
                                            max="48"
                                            value={gridSize}
                                            onChange={(e) => setGridSize(parseInt(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Grid Color</label>
                                        <div className="flex gap-2">
                                            <input type="color" value={gridColor} onChange={(e) => setGridColor(e.target.value)} className="h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer" />
                                            <input type="text" value={gridColor} onChange={(e) => setGridColor(e.target.value)} placeholder="#cbd5e1" className="flex-1 px-3 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 text-gray-700" />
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
                                    <input
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="w-full px-4 py-3 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 font-medium"
                                        placeholder="Enter project name..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Project Description</label>
                                    <textarea
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="w-full px-4 py-3 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 min-h-[100px] resize-none"
                                        placeholder="What is this project about?"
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
                                        <input
                                            type="file"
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
