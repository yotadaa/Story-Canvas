import React, { useState } from 'react';
import { ReactFlowProvider } from 'reactflow';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Share2, Download } from 'lucide-react';
import Canvas from '../components/Canvas';
import Sidebar from '../components/Sidebar';
import CharactersPanel from '../components/panels/CharactersPanel';
import LocationsPanel from '../components/panels/LocationsPanel';

const ProjectWorkspace = () => {
    const { projectId } = useParams();
    const [activeTab, setActiveTab] = useState('canvas');

    const pageTransition = {
        initial: { opacity: 0, scale: 0.98 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 1.02 },
        transition: { duration: 0.3, ease: 'easeOut' }
    };

    return (
        <motion.div
            className="h-screen w-screen flex flex-col overflow-hidden bg-gray-50/30"
            {...pageTransition}
        >
            <header className="bg-white/60 backdrop-blur-xl px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.05)] z-50 flex justify-between items-center border-b border-white/50 relative">
                <div className="flex items-center gap-4">
                    <Link to="/" className="text-gray-400 hover:text-blue-600 transition-colors flex items-center justify-center p-1.5 rounded-full hover:bg-blue-50">
                        <ChevronLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-xl font-bold text-gray-800 tracking-tight leading-none">
                            Project #{projectId}
                        </h1>
                        <span className="text-xs text-gray-400 font-medium tracking-wide">Auto-saved just now</span>
                    </div>
                </div>

                <div className="flex gap-3">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
                    >
                        <Share2 size={16} />
                        Share
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl shadow-sm text-sm font-medium transition-colors flex items-center gap-2"
                    >
                        <Download size={16} />
                        Export
                    </motion.button>
                </div>
            </header>

            <div className="flex-1 w-full relative flex h-full overflow-hidden">
                <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

                <main className="flex-1 w-full relative h-[calc(100vh-73px)]">
                    {activeTab === 'canvas' && (
                        <ReactFlowProvider>
                            <Canvas />
                        </ReactFlowProvider>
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

                    {activeTab === 'settings' && (
                        <div className="p-8 h-full overflow-auto bg-white/40">
                            <h2 className="text-2xl font-bold text-gray-800 mb-6">Project Settings</h2>
                        </div>
                    )}
                </main>
            </div>
        </motion.div>
    );
};

export default ProjectWorkspace;
