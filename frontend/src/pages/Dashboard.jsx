import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Clock, FolderOpen, Trash2, Edit2, AlertCircle } from 'lucide-react';
import api from '../api/axiosConfig';
import useStore from '../store/useStore';

const Dashboard = () => {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const { showConfirm, showPrompt } = useStore();

    useEffect(() => {
        fetchProjects();
    }, []);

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
        } catch (error) {
            console.error('Failed to create project:', error);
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
            {/* React Flow dotted background pattern applied with CSS */}
            <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-multiply"
                style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
            </div>

            <header className="bg-white/60 backdrop-blur-xl px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.05)] sticky top-0 z-50 border-b border-white/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-600/90 p-1.5 rounded-lg text-white shadow-sm border border-blue-500/50 backdrop-blur-sm">
                        <FolderOpen size={20} />
                    </div>
                    <h1 className="text-xl font-bold bg-linear-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent tracking-tight drop-shadow-sm">Writing Assistant</h1>
                </div>
                <div className="w-8 h-8 rounded-full bg-linear-to-tr from-blue-500 to-purple-500 shadow-md border-2 border-white cursor-pointer hover:scale-105 transition-transform"></div>
            </header>

            <main className="flex-1 w-full max-w-5xl mx-auto p-8 lg:p-12 relative z-10">
                <div className="flex justify-between items-center mb-10">
                    <h2 className="text-2xl font-semibold text-gray-800 tracking-tight">Your Projects</h2>
                    <motion.button
                        onClick={handleNewProject}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl shadow-sm transition-colors text-sm font-medium flex items-center gap-2 group"
                    >
                        <Plus size={18} className="transition-transform group-hover:rotate-90" />
                        New Project
                    </motion.button>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center p-20 text-gray-400">Loading projects...</div>
                ) : projects.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 text-gray-500 bg-white/40 backdrop-blur-xl border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-3xl">
                        <FolderOpen size={48} className="mb-4 text-gray-400" />
                        <p className="font-medium">No projects yet. Start your writing journey!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {(Array.isArray(projects) ? projects : []).map((project) => (
                            <Link key={project.id} to={`/project/${project.id}`} className="block">
                                <motion.div
                                    className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.04)] cursor-pointer h-full flex flex-col justify-between group relative"
                                    initial="rest"
                                    whileHover="hover"
                                    animate="rest"
                                    variants={cardHover}
                                    transition={{ duration: 0.2, ease: 'easeOut' }}
                                >
                                    <div className="flex flex-col h-full">
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="text-lg font-semibold text-gray-800 line-clamp-1">{project.title}</h3>
                                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={(e) => handleEditProject(project.id, project.title, e)}
                                                    className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                                                    title="Edit Title"
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    onClick={(e) => handleDeleteProject(project.id, e)}
                                                    className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                    title="Delete Project"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                        <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed flex-1">
                                            {project.description || "No description provided."}
                                        </p>
                                    </div>
                                </motion.div>
                            </Link>
                        ))}
                    </div>
                )}
            </main>
        </motion.div>
    );
};

export default Dashboard;
