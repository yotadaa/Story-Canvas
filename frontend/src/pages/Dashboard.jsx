import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Clock, FolderOpen, Trash2, Edit2, AlertCircle, LayoutGrid, List, UserIcon, LogOut, Sliders, Sparkles } from 'lucide-react';
import api from '../api/axiosConfig';
import useStore from '../store/useStore';
import SettingsPanel from '../components/panels/SettingsPanel';
import ProjectOnboardingModal from '../components/modals/ProjectOnboardingModal';
import BackgroundAccents from '../components/ui/BackgroundAccents';

const Dashboard = () => {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState(() => localStorage.getItem('projectListView') || 'grid');
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showGeneralSettings, setShowGeneralSettings] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [onboardingProjectId, setOnboardingProjectId] = useState(null);
    const { showConfirm, showPrompt, fetchUserProfile } = useStore();

    useEffect(() => {
        fetchProjects();
        fetchUserProfile();
    }, []);

    useEffect(() => {
        localStorage.setItem('projectListView', viewMode);
    }, [viewMode]);

    const fetchProjects = async () => {
        try {
            const response = await api.get('/projects/');
            setProjects(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            console.error('Failed to fetch projects:', error);
            setProjects([]);
        } finally {
            setLoading(false);
        }
    };

    const handleNewProject = async () => {
        try {
            const newProjectTitle = `Untitled Project ${projects.length + 1}`;
            const response = await api.post('/projects/', {
                title: newProjectTitle,
                description: 'A new writing project.'
            });
            const currentList = Array.isArray(projects) ? projects : [];
            setProjects([...currentList, response.data]);
            navigate(`/project/${response.data.id}/writing`);
        } catch (error) {
            console.error('Failed to create project:', error);
        }
    };

    const handleGenerateStarter = async () => {
        try {
            const newProjectTitle = `AI Project ${projects.length + 1}`;
            const response = await api.post('/projects/', {
                title: newProjectTitle,
                description: 'A new AI-assisted story project.'
            });
            const currentList = Array.isArray(projects) ? projects : [];
            setProjects([...currentList, response.data]);
            setOnboardingProjectId(response.data.id);
            setShowOnboarding(true);
        } catch (error) {
            console.error('Failed to create project for starter generator:', error);
        }
    };

    const handleDeleteProject = async (id, e) => {
        e.preventDefault();
        e.stopPropagation();
        showConfirm({
            title: 'Delete Project',
            message: 'Are you sure you want to delete this project? This action cannot be undone.',
            isDestructive: true,
            onConfirm: async () => {
                try {
                    await api.delete(`/projects/${id}`);
                    setProjects(prev => prev.filter(p => p.id !== id));
                } catch (error) {
                    console.error('Failed to delete project:', error);
                }
            }
        });
    };

    const handleEditProject = async (id, currentTitle, e) => {
        e.preventDefault();
        e.stopPropagation();
        showPrompt({
            title: 'Edit Project Title',
            message: 'Enter new project title:',
            defaultValue: currentTitle,
            onConfirm: async (newTitle) => {
                if (newTitle && newTitle !== currentTitle) {
                    try {
                        const response = await api.put(`/projects/${id}`, { title: newTitle });
                        setProjects(prev => prev.map(p => p.id === id ? { ...p, title: response.data.title } : p));
                    } catch (error) {
                        console.error('Failed to update project:', error);
                    }
                }
            }
        });
    };

    // Calm Motion Design
    const pageTransition = {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -10 },
        transition: { duration: 0.3, ease: 'easeOut' }
    };

    const cardHover = {
        rest: { scale: 1, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)' },
        hover: { scale: 1.02, translateY: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)' }
    };

    return (
        <motion.div
            className="min-h-screen flex flex-col relative overflow-hidden"
            {...pageTransition}
        >
            <BackgroundAccents />
            {/* React Flow dotted background pattern applied with CSS */}
            <div className="absolute inset-0 pointer-events-none mix-blend-multiply theme-grid-layer" />

            <header className="bg-theme-sidebar backdrop-blur-xl px-4 sm:px-6 py-3 shadow-[0_4px_30px_rgba(0,0,0,0.05)] sticky top-0 z-50 border-b border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="bg-theme-accent/90 p-1.5 rounded-lg text-white shadow-sm border border-white/20 backdrop-blur-sm">
                        <FolderOpen size={20} />
                    </div>
                    <h1 className="text-xl font-bold text-theme-text tracking-tight drop-shadow-sm">Story Canvas</h1>
                </div>
                <div className="relative">
                    <button
                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                        className="w-8 h-8 rounded-full bg-theme-accent shadow-md border-2 border-white/60 cursor-pointer hover:scale-105 transition-transform flex items-center justify-center text-white"
                        title="Profile"
                    >
                        <UserIcon size={16} />
                    </button>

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
                                            setShowProfileMenu(false);
                                            setShowGeneralSettings(true);
                                        }}
                                        className="w-full text-left px-4 py-2.5 text-sm font-semibold text-theme-text-muted hover:text-theme-text hover:bg-white/10 flex items-center gap-3 transition-colors"
                                    >
                                        <Sliders size={16} />
                                        General Settings
                                    </button>
                                    <button
                                        onClick={() => {
                                            localStorage.removeItem('token');
                                            window.location.href = '/login';
                                        }}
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
            </header>

            <main className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-12 relative z-10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
                    <h2 className="text-2xl font-semibold text-theme-text tracking-tight">Your Projects</h2>
                    <div className="flex flex-wrap items-center gap-3 justify-start sm:justify-end">
                        <div className="flex items-center bg-white/70 border border-white/60 rounded-xl p-1 shadow-sm">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-theme-accent text-white' : 'text-theme-text-muted hover:text-theme-text'}`}
                                title="Grid view"
                            >
                                <LayoutGrid size={16} />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-theme-accent text-white' : 'text-theme-text-muted hover:text-theme-text'}`}
                                title="List view"
                            >
                                <List size={16} />
                            </button>
                        </div>
                        <motion.button
                            onClick={handleGenerateStarter}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-5 py-2.5 rounded-xl shadow-md shadow-indigo-500/20 transition-all text-sm font-medium flex items-center gap-2 group"
                        >
                            <Sparkles size={16} className="text-indigo-200 group-hover:text-white transition-colors" />
                            Generate Starter
                        </motion.button>
                        <motion.button
                            onClick={handleNewProject}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="bg-theme-accent hover:brightness-110 text-white px-4 sm:px-5 py-2.5 rounded-xl shadow-sm transition-colors text-sm font-medium flex items-center gap-2 group"
                        >
                            <Plus size={18} className="transition-transform group-hover:rotate-90" />
                            New Project
                        </motion.button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center p-20 text-gray-400">Loading projects...</div>
                ) : projects.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-8 md:p-16 text-center max-w-3xl mx-auto">
                        <div className="bg-white/60 backdrop-blur-xl border border-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-[2.5rem] p-8 md:p-12 w-full theme-panel">
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, ease: "easeOut" }}
                            >
                                <div className="w-20 h-20 bg-theme-accent/10 rounded-[1.25rem] border border-theme-accent/20 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                    <FolderOpen size={36} className="text-theme-accent" />
                                </div>
                                <h3 className="text-3xl font-bold text-theme-text tracking-tight mb-4">Welcome to your Workspace</h3>
                                <p className="text-theme-text-muted mb-10 leading-relaxed max-w-lg mx-auto">
                                    It looks like you don't have any projects yet. Start your writing journey by creating a fresh canvas, or explore the sandbox to get familiar with the tools.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <button
                                        onClick={handleNewProject}
                                        className="group p-6 bg-white/50 border border-white/80 hover:border-theme-accent/50 rounded-3xl transition-all text-left flex flex-col justify-between h-40 hover:shadow-xl hover:shadow-theme-accent/5 hover:-translate-y-1"
                                    >
                                        <div className="flex justify-between items-start w-full">
                                            <div className="p-3 bg-gray-100/80 border border-gray-200/60 rounded-xl text-gray-500 group-hover:bg-theme-accent/10 group-hover:text-theme-accent group-hover:border-theme-accent/20 transition-all duration-300 group-hover:scale-110">
                                                <Plus size={22} />
                                            </div>
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-bold text-theme-text mb-1 tracking-tight">Create Project</h4>
                                            <p className="text-sm text-theme-text-muted font-medium">Start fresh with a blank canvas</p>
                                        </div>
                                    </button>

                                    <button
                                        onClick={async () => {
                                            try {
                                                const response = await api.post('/projects/', {
                                                    title: 'Sandbox: Writing Assistant',
                                                    description: 'A sandbox project to experiment with features.'
                                                });
                                                setProjects(Array.isArray(projects) ? [...projects, response.data] : [response.data]);
                                                navigate(`/project/${response.data.id}/writing`);
                                            } catch (err) {
                                                console.error(err);
                                            }
                                        }}
                                        className="group p-6 bg-gradient-to-br from-theme-accent/10 to-transparent border border-theme-accent/20 hover:border-theme-accent/50 rounded-3xl transition-all text-left flex flex-col justify-between h-40 hover:shadow-xl hover:shadow-theme-accent/10 hover:-translate-y-1 relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-theme-accent/5 rounded-full blur-2xl transform translate-x-10 -translate-y-10 group-hover:scale-150 transition-transform duration-700"></div>
                                        <div className="flex justify-between items-start w-full relative z-10">
                                            <div className="p-3 bg-theme-accent border border-theme-accent/20 shadow-md shadow-theme-accent/20 rounded-xl text-white transition-transform duration-300 group-hover:scale-110">
                                                <LayoutGrid size={22} />
                                            </div>
                                        </div>
                                        <div className="relative z-10">
                                            <h4 className="text-lg font-bold text-theme-text mb-1 tracking-tight">Explore Sandbox</h4>
                                            <p className="text-sm text-theme-text-muted font-medium">Experiment with a safe workspace</p>
                                        </div>
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                ) : (
                    <>
                        {viewMode === 'grid' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {(Array.isArray(projects) ? projects : []).map((project) => (
                                    <Link key={project.id} to={`/project/${project.id}/writing`} className="block">
                                        <motion.div
                                            className="bg-white/55 backdrop-blur-2xl rounded-2xl border border-white/70 shadow-[0_12px_40px_rgb(15,23,42,0.08)] cursor-pointer h-full flex flex-col justify-between group relative theme-panel overflow-hidden"
                                            initial="rest"
                                            whileHover="hover"
                                            animate="rest"
                                            variants={cardHover}
                                            transition={{ duration: 0.2, ease: 'easeOut' }}
                                        >
                                            <div className="h-36 w-full bg-white/40 border-b border-white/60 overflow-hidden">
                                                {project.cover_image ? (
                                                    <img src={project.cover_image} alt={project.title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center text-gray-400 text-xs font-semibold uppercase tracking-widest">
                                                        No Cover
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex flex-col h-full p-6">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h3 className="text-lg font-semibold text-theme-text line-clamp-1">{project.title}</h3>
                                                    <div className="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={(e) => handleEditProject(project.id, project.title, e)}
                                                            className="p-1.5 text-theme-text-muted hover:text-theme-accent hover:bg-white/10 rounded-lg transition-all"
                                                            title="Edit Title"
                                                        >
                                                            <Edit2 size={14} />
                                                        </button>
                                                        <button
                                                            onClick={(e) => handleDeleteProject(project.id, e)}
                                                            className="p-1.5 text-theme-text-muted hover:text-rose-400 hover:bg-white/10 rounded-lg transition-all"
                                                            title="Delete Project"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                                <p className="text-sm text-theme-text-muted line-clamp-3 leading-relaxed flex-1">
                                                    {project.description || "No description provided."}
                                                </p>
                                            </div>
                                        </motion.div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {(Array.isArray(projects) ? projects : []).map((project) => (
                                    <Link key={project.id} to={`/project/${project.id}/writing`} className="block">
                                        <motion.div
                                            className="bg-white/55 backdrop-blur-2xl rounded-2xl border border-white/70 shadow-[0_12px_40px_rgb(15,23,42,0.08)] cursor-pointer group relative theme-panel overflow-hidden flex flex-col md:flex-row"
                                            initial="rest"
                                            whileHover="hover"
                                            animate="rest"
                                            variants={cardHover}
                                            transition={{ duration: 0.2, ease: 'easeOut' }}
                                        >
                                            <div className="w-full md:w-48 h-32 md:h-auto bg-white/40 border-b md:border-b-0 md:border-r border-white/60 overflow-hidden">
                                                {project.cover_image ? (
                                                    <img src={project.cover_image} alt={project.title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center text-gray-400 text-xs font-semibold uppercase tracking-widest">
                                                        No Cover
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div className="min-w-0">
                                                    <h3 className="text-lg font-semibold text-theme-text line-clamp-1">{project.title}</h3>
                                                    <p className="text-sm text-theme-text-muted line-clamp-2 leading-relaxed mt-2">
                                                        {project.description || "No description provided."}
                                                    </p>
                                                </div>
                                                <div className="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={(e) => handleEditProject(project.id, project.title, e)}
                                                        className="p-2 text-theme-text-muted hover:text-theme-accent hover:bg-white/10 rounded-lg transition-all"
                                                        title="Edit Title"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleDeleteProject(project.id, e)}
                                                        className="p-2 text-theme-text-muted hover:text-rose-400 hover:bg-white/10 rounded-lg transition-all"
                                                        title="Delete Project"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>

            <AnimatePresence>
                {showGeneralSettings && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-gray-900/20 backdrop-blur-sm"
                            onClick={() => setShowGeneralSettings(false)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 20 }}
                            className="relative z-10 w-full max-w-3xl h-[85vh] bg-white/100 backdrop-blur-[36px] rounded-[2rem] shadow-[0_24px_60px_rgba(0,0,0,0.18)] border border-transparent overflow-hidden theme-panel"
                        >
                            <button
                                onClick={() => setShowGeneralSettings(false)}
                                className="absolute top-4 right-4 z-20 h-9 w-9 rounded-xl bg-white/80 border border-white/60 text-gray-500 hover:text-gray-800 shadow-sm hover:bg-white transition-colors"
                                title="Close"
                            >
                                ×
                            </button>
                            <SettingsPanel mode="global" hideBorder />
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <ProjectOnboardingModal
                isOpen={showOnboarding}
                onClose={() => {
                    setShowOnboarding(false);
                    if (onboardingProjectId) {
                        navigate(`/project/${onboardingProjectId}/writing`);
                    }
                }}
                projectId={onboardingProjectId}
            />
        </motion.div>
    );
};

export default Dashboard;
