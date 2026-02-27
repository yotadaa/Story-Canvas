import React, { useState } from 'react';
import { ReactFlowProvider } from 'reactflow';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Canvas from '../components/Canvas';
import Sidebar from '../components/Sidebar';
import CharactersPanel from '../components/panels/CharactersPanel';
import LocationsPanel from '../components/panels/LocationsPanel';
import ChaptersPanel from '../components/panels/ChaptersPanel';
import AISuggestionModal from '../components/modals/AISuggestionModal';
import BubbleSettingsModal from '../components/modals/BubbleSettingsModal';
import SettingsPanel from '../components/panels/SettingsPanel';
import WritingPanel from '../components/panels/WritingPanel';
import CharacterChronicles from '../components/panels/CharacterChronicles';
import ReferenceManager from '../components/panels/ReferenceManager';
import useStore from '../store/useStore';
import { PROJECT_TAB_IDS } from '../utils/projectTabs';
import { ChevronLeft, Download, Share2, UserIcon, LogOut, Sliders, Sparkles } from 'lucide-react';
import BackgroundAccents from '../components/ui/BackgroundAccents';

const ProjectWorkspace = () => {
    const { projectId, tab } = useParams();
    const navigate = useNavigate();
    const { fetchProjectData, activeTab, setActiveTab, logout, project, showSuggestionsPane, setShowSuggestionsPane } = useStore();
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [isHeaderHidden, setIsHeaderHidden] = useState(false);
    const initialIsMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;
    const [isMobile, setIsMobile] = useState(initialIsMobile);
    const [showSidebar, setShowSidebar] = useState(!initialIsMobile);

    React.useEffect(() => {
        if (projectId) {
            fetchProjectData(projectId);
        }
    }, [projectId, fetchProjectData]);

    React.useEffect(() => {
        if (!projectId) return;

        const nextTab = tab || 'canvas';
        if (!PROJECT_TAB_IDS.includes(nextTab)) {
            navigate(`/project/${projectId}/canvas`, { replace: true });
            return;
        }

        if (activeTab !== nextTab) {
            setActiveTab(nextTab);
        }
    }, [activeTab, navigate, projectId, setActiveTab, tab]);

    React.useEffect(() => {
        if (typeof window === 'undefined') return;
        const mql = window.matchMedia('(max-width: 768px)');
        const handleChange = (event) => setIsMobile(event.matches);
        handleChange(mql);
        if (mql.addEventListener) {
            mql.addEventListener('change', handleChange);
        } else {
            mql.addListener(handleChange);
        }
        return () => {
            if (mql.removeEventListener) {
                mql.removeEventListener('change', handleChange);
            } else {
                mql.removeListener(handleChange);
            }
        };
    }, []);

    React.useEffect(() => {
        if (!isMobile && !showSidebar) {
            setShowSidebar(true);
        }
    }, [isMobile, showSidebar]);

    const projectTitle = project?.title?.trim() || (projectId ? `Project #${projectId}` : 'Project');
    const projectSubtitle = project?.description || 'Auto-saved just now';

    const pageTransition = {
        initial: { opacity: 0, scale: 0.98 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 1.02 },
        transition: { duration: 0.3, ease: 'easeOut' }
    };

    return (
        <motion.div
            className="h-screen w-screen flex flex-col overflow-hidden bg-transparent relative"
            {...pageTransition}
        >
            <BackgroundAccents />
            <AnimatePresence>
                {!isHeaderHidden ? (
                    <motion.header
                        initial={{ y: -100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -100, opacity: 0 }}
                        className="bg-theme-sidebar backdrop-blur-xl px-4 sm:px-6 py-3 shadow-[0_4px_30px_rgba(0,0,0,0.05)] z-50 flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/20 relative shrink-0 gap-3"
                    >
                        <div className="flex items-center gap-4 flex-1 overflow-hidden max-w-xl w-full">
                            <Link to="/" className="text-gray-400 hover:text-blue-600 transition-colors flex items-center justify-center p-1.5 rounded-full hover:bg-blue-50 shrink-0">
                                <ChevronLeft size={20} />
                            </Link>
                            <div className="flex-1 min-w-0 pr-4">
                                <h1 className="text-lg font-bold text-theme-text tracking-tight leading-none truncate">
                                    {projectTitle}
                                </h1>
                                <span className="text-[10px] text-theme-text-muted font-medium tracking-wide truncate block">
                                    {projectSubtitle}
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:gap-3 items-center w-full sm:w-auto justify-start sm:justify-end">
                            <button
                                onClick={() => setShowSidebar(!showSidebar)}
                                className="text-theme-text-muted hover:text-theme-accent bg-white/10 hover:bg-white/20 px-2 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold transition-colors flex items-center gap-2"
                                title="Toggle Menu"
                            >
                                <span className="grid grid-cols-2 gap-0.5">
                                    <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                    <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                    <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                </span>
                                Menu
                            </button>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="text-theme-text-muted hover:text-theme-text bg-white/10 hover:bg-white/20 px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold transition-colors flex items-center gap-2"
                            >
                                <Share2 size={14} />
                                <span className="hidden sm:inline">Share</span>
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="bg-theme-accent text-white px-3 sm:px-4 py-1.5 rounded-lg shadow-sm text-[10px] sm:text-xs font-semibold transition-colors flex items-center gap-2 hover:brightness-110"
                            >
                                <Download size={14} />
                                <span className="hidden sm:inline">Export</span>
                            </motion.button>

                            {activeTab === 'writing' && (
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setShowSuggestionsPane(!showSuggestionsPane)}
                                    className={`px-3 sm:px-4 py-1.5 rounded-lg shadow-sm text-[10px] sm:text-xs font-semibold transition-all flex items-center gap-2 border ${showSuggestionsPane
                                        ? 'bg-theme-accent text-white border-theme-accent shadow-[0_0_15px_rgba(var(--color-theme-accent-rgb),0.3)]'
                                        : 'bg-white/10 text-theme-text-muted border-white/10 hover:bg-white/20'
                                        }`}
                                    title={showSuggestionsPane ? "Close Suggestions" : "Open Suggestions"}
                                >
                                    <Sparkles size={14} className={showSuggestionsPane ? 'text-white' : 'text-theme-accent'} />
                                    Suggestions
                                </motion.button>
                            )}

                            <div className="relative">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                                    className="w-8 h-8 bg-gray-50 hover:bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 hover:text-gray-800 transition-colors border border-gray-100"
                                >
                                    <UserIcon size={16} />
                                </motion.button>

                                <AnimatePresence>
                                    {showProfileMenu && (
                                        <>
                                            <div
                                                className="fixed inset-0 z-10"
                                                onClick={() => setShowProfileMenu(false)}
                                            />
                                            <motion.div
                                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                className="absolute right-0 mt-2 w-48 bg-theme-node rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/20 py-2 z-20 overflow-hidden theme-panel"
                                            >
                                                <div className="px-4 py-2 border-b border-white/10 mb-1">
                                                    <p className="text-xs font-black text-theme-text-muted uppercase tracking-widest">Account</p>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        setActiveTab('global_settings');
                                                        navigate(`/project/${projectId}/global_settings`);
                                                        setShowProfileMenu(false);
                                                    }}
                                                    className="w-full text-left px-4 py-2.5 text-sm font-semibold text-theme-text-muted hover:text-theme-text hover:bg-white/10 flex items-center gap-3 transition-colors"
                                                >
                                                    <Sliders size={16} />
                                                    General Settings
                                                </button>
                                                <button
                                                    onClick={logout}
                                                    className="w-full text-left px-4 py-2.5 text-sm font-semibold text-rose-400 hover:bg-white/10 flex items-center gap-3 transition-colors"
                                                >
                                                    <LogOut size={16} />
                                                    Logout
                                                </button>
                                            </motion.div>
                                        </>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="h-6 w-px bg-gray-200 mx-1" />


                            <button
                                onClick={() => setIsHeaderHidden(true)}
                                className="text-theme-text-muted hover:text-theme-text p-1.5 hover:bg-white/10 rounded-lg transition-all"
                                title="Hide Header"
                            >
                                <motion.div animate={{ rotate: 180 }}>
                                    <ChevronLeft size={18} className="rotate-90" />
                                </motion.div>
                            </button>
                        </div>
                    </motion.header>
                ) : (
                    <div className={`fixed top-4 left-4 sm:left-6 z-60 flex justify-between items-start pointer-events-none transition-all duration-300 ${activeTab === 'writing' ? 'right-6' : 'right-6'}`}>
                        <div className="flex items-center gap-3 pointer-events-auto">
                            <motion.div
                                initial={{ x: -100, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                            >
                                <Link
                                    to="/"
                                    className="w-10 h-10 bg-theme-node backdrop-blur-md rounded-xl shadow-lg border border-white/20 flex items-center justify-center text-theme-text-muted hover:text-theme-accent transition-all hover:scale-105 theme-panel"
                                    title="Back to Projects"
                                >
                                    <ChevronLeft size={20} />
                                </Link>
                            </motion.div>
                        </div>

                        <div className="flex flex-col items-end gap-3 pointer-events-auto">
                            <motion.div
                                initial={{ y: -20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                className="flex items-center gap-3"
                            >
                                {/* Grouped Suggestion Button when Header is Hidden */}
                                {activeTab === 'writing' && (
                                    <button
                                        onClick={() => setShowSuggestionsPane(!showSuggestionsPane)}
                                        className={`h-10 px-4 backdrop-blur-md rounded-xl shadow-lg border text-[10px] font-bold transition-all hover:scale-105 flex items-center gap-2 theme-panel ${showSuggestionsPane
                                            ? 'bg-theme-accent text-white border-theme-accent shadow-lg'
                                            : 'bg-theme-node border-white/20 text-theme-text-muted hover:text-theme-accent'
                                            }`}
                                        title={showSuggestionsPane ? "Close Suggestions" : "Open Suggestions"}
                                    >
                                        <Sparkles size={14} className={showSuggestionsPane ? 'text-white' : 'text-theme-accent'} />
                                        SUGGESTIONS
                                    </button>
                                )}
                                <button
                                    onClick={() => setIsHeaderHidden(false)}
                                    className="h-10 px-4 bg-theme-node backdrop-blur-md rounded-xl shadow-lg border border-white/20 text-[10px] font-bold text-theme-text-muted hover:text-theme-accent transition-all hover:scale-105 flex items-center gap-2 theme-panel"
                                >
                                    <div className="w-1.5 h-1.5 bg-theme-accent rounded-full animate-pulse" />
                                    SHOW HEADER
                                </button>
                            </motion.div>

                            <motion.div
                                initial={{ y: -20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                            >
                                <button
                                    onClick={() => setShowSidebar(!showSidebar)}
                                    className="h-10 px-4 bg-theme-node backdrop-blur-md rounded-xl shadow-lg border border-white/20 text-[10px] font-bold text-theme-text-muted hover:text-theme-accent transition-all hover:scale-105 flex items-center gap-2 theme-panel"
                                >
                                    <span className="grid grid-cols-2 gap-0.5">
                                        <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                        <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                        <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                    </span>
                                    MENU
                                </button>
                            </motion.div>

                            <motion.div
                                initial={{ x: 100, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                className="flex flex-col items-end gap-2"
                            >
                                <button
                                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                                    className="w-10 h-10 bg-theme-node backdrop-blur-md rounded-xl shadow-lg border border-white/20 flex items-center justify-center text-theme-text-muted hover:text-theme-text transition-all hover:scale-105 relative theme-panel"
                                >
                                    <UserIcon size={20} />
                                </button>

                                <AnimatePresence>
                                    {showProfileMenu && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="mt-2 w-48 bg-theme-node rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/20 py-2 overflow-hidden theme-panel"
                                        >
                                            <div className="px-4 py-2 border-b border-white/10 mb-1">
                                                <p className="text-xs font-black text-theme-text-muted uppercase tracking-widest">Account</p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    setActiveTab('global_settings');
                                                    navigate(`/project/${projectId}/global_settings`);
                                                    setShowProfileMenu(false);
                                                }}
                                                className="w-full text-left px-4 py-2.5 text-sm font-semibold text-theme-text-muted hover:text-theme-text hover:bg-white/10 flex items-center gap-3 transition-colors"
                                            >
                                                <Sliders size={16} />
                                                General Settings
                                            </button>
                                            <button
                                                onClick={logout}
                                                className="w-full text-left px-4 py-2.5 text-sm font-semibold text-rose-400 hover:bg-white/10 flex items-center gap-3 transition-colors"
                                            >
                                                <LogOut size={16} />
                                                Logout
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        </div>
                    </div>
                )}
            </AnimatePresence>

            <div className="flex-1 w-full relative flex h-full overflow-hidden">
                <AnimatePresence>
                    {showSidebar && (
                        <>
                            {isMobile && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40"
                                    onClick={() => setShowSidebar(false)}
                                />
                            )}
                            <motion.div
                                initial={{ x: -24, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -24, opacity: 0 }}
                                transition={{ duration: 0.25, ease: 'easeOut' }}
                                className={isMobile ? 'fixed inset-y-0 left-0 z-50' : 'shrink-0'}
                            >
                                <Sidebar isMobile={isMobile} onClose={() => setShowSidebar(false)} />
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

                <main className={`flex-1 w-full relative h-[calc(100vh-${isHeaderHidden ? '0' : '53'}px)] transition-all duration-300`}>
                    {activeTab === 'canvas' && (
                        <ReactFlowProvider>
                            <Canvas />
                        </ReactFlowProvider>
                    )}

                    {activeTab === 'writing' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <WritingPanel />
                        </div>
                    )}

                    {activeTab === 'chronicles' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <CharacterChronicles />
                        </div>
                    )}

                    {activeTab === 'chapters' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <ChaptersPanel />
                        </div>
                    )}

                    {activeTab === 'characters' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <CharactersPanel />
                        </div>
                    )}

                    {activeTab === 'locations' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <LocationsPanel />
                        </div>
                    )}

                    {activeTab === 'references' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <ReferenceManager />
                        </div>
                    )}

                    {activeTab === 'global_settings' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <SettingsPanel mode="global" />
                        </div>
                    )}

                    {activeTab === 'project_settings' && (
                        <div className="h-full overflow-hidden bg-white/40">
                            <SettingsPanel mode="project" />
                        </div>
                    )}
                </main>
            </div>

            <AISuggestionModal /> {/* Added AISuggestionModal */}
            <BubbleSettingsModal />

            {!showSidebar && (
                <button
                    onClick={() => setShowSidebar(true)}
                    className="fixed left-4 bottom-6 z-50 bg-theme-node/80 backdrop-blur border border-white/20 shadow-lg rounded-full px-3 py-2 text-xs font-semibold text-theme-text-muted hover:text-theme-accent transition-colors flex items-center gap-2"
                    title="Open Menu"
                >
                    <span className="grid grid-cols-2 gap-0.5">
                        <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                        <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                        <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                    </span>
                    Menu
                </button>
            )}
        </motion.div>
    );
};

export default ProjectWorkspace;
