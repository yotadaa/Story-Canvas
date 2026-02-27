import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard,
    Edit3,
    BookOpen,
    Users,
    MapPin,
    Settings,
    ChevronLeft,
    ChevronRight,
    Palette,
    X,
    Activity,
    Library,
    ChevronDown,
    Sparkles
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useStore from '../store/useStore';

const Sidebar = ({ isMobile = false, onClose }) => {
    const { activeTab, setActiveTab } = useStore();
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoreOpen, setIsLoreOpen] = useState(false);
    const navigate = useNavigate();
    const { projectId } = useParams();
    const resolvedExpanded = isMobile ? true : isExpanded;

    const navItems = [
        { id: 'canvas', label: 'Story Canvas', icon: LayoutDashboard },
        { id: 'writing', label: 'Writing', icon: Edit3 },
        {
            id: 'lore',
            label: 'Lore',
            icon: Sparkles,
            isGroup: true,
            children: [
                { id: 'chronicles', label: 'Chronicles', icon: Activity },
                { id: 'characters', label: 'Characters', icon: Users },
                { id: 'locations', label: 'Locations', icon: MapPin },
            ]
        },
        { id: 'chapters', label: 'Chapters', icon: BookOpen },
        { id: 'references', label: 'References', icon: Library },
        { id: 'global_settings', label: 'Global Settings', icon: Palette },
        { id: 'project_settings', label: 'Project Settings', icon: Settings },
    ];

    return (
        <motion.aside
            initial={{ width: 64 }}
            animate={{ width: resolvedExpanded ? 240 : 64 }}
            className="h-full bg-theme-sidebar backdrop-blur-xl border-r border-white/20 shadow-[4px_0_24px_rgba(0,0,0,0.02)] relative flex flex-col z-40 transition-all duration-300"
            onMouseEnter={() => {
                if (!isMobile) setIsExpanded(true);
            }}
            onMouseLeave={() => {
                if (!isMobile) setIsExpanded(false);
            }}
        >
            <div className="md:hidden flex items-center justify-between px-4 pt-4">
                <div className="text-xs font-semibold text-theme-text-muted uppercase tracking-widest">Menu</div>
                <button
                    onClick={onClose}
                    className="h-8 w-8 rounded-lg bg-white/70 border border-white/60 text-gray-500 hover:text-gray-800 shadow-sm"
                    title="Close Menu"
                >
                    <X size={16} className="mx-auto" />
                </button>
            </div>
            <div className="flex-1 py-6 flex flex-col gap-2 px-3 overflow-y-auto custom-scrollbar">
                {navItems.map((item) => {
                    const isGroup = item.isGroup;
                    const isActive = isGroup
                        ? item.children.some(child => child.id === activeTab)
                        : activeTab === item.id;
                    const Icon = item.icon;

                    if (isGroup) {
                        return (
                            <div key={item.id} className="flex flex-col gap-1">
                                <button
                                    onClick={() => {
                                        if (!resolvedExpanded) {
                                            setIsExpanded(true);
                                            setIsLoreOpen(true);
                                        } else {
                                            setIsLoreOpen(!isLoreOpen);
                                        }
                                    }}
                                    className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all relative group
                                        ${isActive ? 'text-theme-accent' : 'hover:bg-black/5 text-theme-text-muted hover:text-theme-text'}
                                    `}
                                >
                                    <Icon size={20} className={`shrink-0 ${isActive ? 'text-theme-accent' : 'text-theme-text-muted group-hover:text-theme-text'}`} />

                                    <AnimatePresence>
                                        {resolvedExpanded && (
                                            <motion.div
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -10 }}
                                                className="flex-1 flex items-center justify-between"
                                            >
                                                <span className="font-medium text-sm whitespace-nowrap">{item.label}</span>
                                                <ChevronDown
                                                    size={14}
                                                    className={`transition-transform duration-300 ${isLoreOpen ? 'rotate-180' : ''}`}
                                                />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </button>

                                <AnimatePresence>
                                    {resolvedExpanded && isLoreOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="overflow-hidden flex flex-col gap-1 ml-4 border-l border-theme-border/50 pl-2 mt-1"
                                        >
                                            {item.children.map((child) => {
                                                const isChildActive = activeTab === child.id;
                                                const ChildIcon = child.icon;
                                                return (
                                                    <button
                                                        key={child.id}
                                                        onClick={() => {
                                                            setActiveTab(child.id);
                                                            if (projectId) navigate(`/project/${projectId}/${child.id}`);
                                                        }}
                                                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-xs font-medium
                                                            ${isChildActive ? 'bg-theme-accent/10 text-theme-accent' : 'text-theme-text-muted hover:text-theme-text hover:bg-black/5'}
                                                        `}
                                                    >
                                                        <ChildIcon size={14} />
                                                        <span>{child.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    }

                    return (
                        <button
                            key={item.id}
                            onClick={() => {
                                setActiveTab(item.id);
                                if (projectId) {
                                    navigate(`/project/${projectId}/${item.id}`);
                                }
                            }}
                            className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all relative group
                                ${isActive ? 'bg-theme-accent/10 text-theme-accent shadow-sm' : 'hover:bg-black/5 text-theme-text-muted hover:text-theme-text'}
                            `}
                        >
                            <Icon size={20} className={`shrink-0 ${isActive ? 'text-theme-accent' : 'text-theme-text-muted group-hover:text-theme-text'}`} />

                            <AnimatePresence>
                                {resolvedExpanded && (
                                    <motion.span
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        transition={{ duration: 0.2 }}
                                        className="font-medium text-sm whitespace-nowrap"
                                    >
                                        {item.label}
                                    </motion.span>
                                )}
                            </AnimatePresence>

                            {isActive && (
                                <motion.div
                                    layoutId="sidebar-active"
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-theme-accent rounded-r-full"
                                />
                            )}
                        </button>
                    )
                })}
            </div>

            {/* Toggle button for mobile or forcing open state if needed later */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="absolute -right-3 top-6 bg-white border border-gray-200 shadow-sm rounded-full p-1 text-gray-400 hover:text-blue-500 transition-colors hidden md:block"
            >
                {isExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
        </motion.aside>
    );
};

export default Sidebar;
