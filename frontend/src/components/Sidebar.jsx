import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, MapPin, Settings, ChevronLeft, ChevronRight } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const navItems = [
        { id: 'canvas', label: 'Story Canvas', icon: LayoutDashboard },
        { id: 'characters', label: 'Characters', icon: Users },
        { id: 'locations', label: 'Locations', icon: MapPin },
        { id: 'settings', label: 'Project Settings', icon: Settings },
    ];

    return (
        <motion.aside
            initial={{ width: 64 }}
            animate={{ width: isExpanded ? 240 : 64 }}
            className="h-full bg-white/60 backdrop-blur-xl border-r border-white/50 shadow-[4px_0_24px_rgba(0,0,0,0.02)] relative flex flex-col z-40 transition-all duration-300"
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={() => setIsExpanded(false)}
        >
            <div className="flex-1 py-6 flex flex-col gap-2 px-3 overflow-hidden">
                {navItems.map((item) => {
                    const isActive = activeTab === item.id;
                    const Icon = item.icon;

                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all relative group
                                ${isActive ? 'bg-blue-50 text-blue-600 shadow-sm' : 'hover:bg-gray-50/80 text-gray-600 hover:text-gray-900'}
                            `}
                        >
                            <Icon size={20} className={`shrink-0 ${isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'}`} />

                            <AnimatePresence>
                                {isExpanded && (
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
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-500 rounded-r-full"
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
