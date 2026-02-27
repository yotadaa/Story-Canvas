import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FileText,
    Upload,
    Trash2,
    Search,
    CheckCircle2,
    Clock,
    AlertCircle,
    Loader2,
    ChevronRight,
    Library,
    X
} from 'lucide-react';
import useStore from '../../store/useStore';
import api from '../../api/axiosConfig';

const ReferenceManager = () => {
    const { currentProjectId } = useStore();
    const [files, setFiles] = useState([]);
    const [selectedFileId, setSelectedFileId] = useState(null);
    const [paragraphs, setParagraphs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingParagraphs, setLoadingParagraphs] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const selectedFile = files.find(f => f.id === selectedFileId);

    const fetchFiles = useCallback(async () => {
        if (!currentProjectId) return;
        setLoading(true);
        try {
            const res = await api.get(`/files/project/${currentProjectId}`);
            setFiles(res.data);
        } catch (error) {
            console.error('Error fetching files:', error);
        } finally {
            setLoading(false);
        }
    }, [currentProjectId]);

    const fetchParagraphs = useCallback(async (fileId) => {
        setLoadingParagraphs(true);
        try {
            const res = await api.get(`/files/${fileId}/paragraphs`);
            setParagraphs(res.data);
        } catch (error) {
            console.error('Error fetching paragraphs:', error);
        } finally {
            setLoadingParagraphs(false);
        }
    }, []);

    useEffect(() => {
        fetchFiles();
    }, [fetchFiles]);

    useEffect(() => {
        if (selectedFileId) {
            fetchParagraphs(selectedFileId);
        } else {
            setParagraphs([]);
        }
    }, [selectedFileId, fetchParagraphs]);

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file || !currentProjectId) return;

        const allowedExtensions = ['.txt', '.md', '.markdown'];
        const fileExtension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();

        if (!allowedExtensions.includes(fileExtension)) {
            alert(`Please upload supported files only (${allowedExtensions.join(', ')}).`);
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            await api.post(`/files/upload/${currentProjectId}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            fetchFiles();
        } catch (error) {
            console.error('Upload failed:', error);
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteFile = async (e, fileId) => {
        e.stopPropagation();
        if (!window.confirm('Are you sure you want to delete this reference file?')) return;

        try {
            await api.delete(`/files/${fileId}`);
            setFiles(prev => prev.filter(f => f.id !== fileId));
            if (selectedFileId === fileId) setSelectedFileId(null);
        } catch (error) {
            console.error('Delete failed:', error);
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'done': return <CheckCircle2 className="text-emerald-500" size={14} />;
            case 'processing': return <Loader2 className="text-blue-500 animate-spin" size={14} />;
            case 'pending': return <Clock className="text-amber-500" size={14} />;
            case 'error': return <AlertCircle className="text-rose-500" size={14} />;
            default: return null;
        }
    };

    const filteredFiles = files.filter(f =>
        f.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex h-full bg-theme-bg1/20 overflow-hidden">
            {/* Left Sidebar: File List */}
            <div className="w-80 border-r border-theme-border flex flex-col bg-white/30 backdrop-blur-md">
                <div className="p-6 border-b border-theme-border">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-theme-accent/10 rounded-lg text-theme-accent">
                                <Library size={18} />
                            </div>
                            <h2 className="font-bold text-lg tracking-tight">References</h2>
                        </div>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted" size={14} />
                        <input
                            type="text"
                            placeholder="Search files..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-white/50 border border-theme-border rounded-xl text-xs focus:ring-2 focus:ring-theme-accent/20 outline-none transition-all"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 custom-scrollbar">
                    {loading ? (
                        <div className="flex items-center justify-center p-8 text-theme-text-muted text-xs gap-2">
                            <Loader2 size={14} className="animate-spin" /> Fetching...
                        </div>
                    ) : filteredFiles.length === 0 ? (
                        <div className="text-center p-8 text-theme-text-muted text-xs font-serif italic">
                            No reference files found
                        </div>
                    ) : (
                        filteredFiles.map(file => (
                            <div
                                key={file.id}
                                onClick={() => setSelectedFileId(file.id)}
                                className={`flex items-center gap-3 p-3 rounded-xl transition-all text-left group cursor-pointer
                                    ${selectedFileId === file.id ? 'bg-theme-accent/10 shadow-sm border border-theme-accent/20' : 'hover:bg-white/50 border border-transparent'}
                                `}
                            >
                                <div className={`p-2 rounded-lg ${selectedFileId === file.id ? 'bg-theme-accent text-white' : 'bg-gray-100 text-gray-400 group-hover:bg-white group-hover:text-theme-accent'}`}>
                                    <FileText size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`text-xs font-bold truncate ${selectedFileId === file.id ? 'text-theme-accent' : 'text-theme-text'}`}>
                                        {file.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        {getStatusIcon(file.processed_status)}
                                        <span className="text-[10px] text-theme-text-muted capitalize">
                                            {file.processed_status}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => handleDeleteFile(e, file.id)}
                                    className="p-1.5 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-500 rounded-lg transition-all text-theme-text-muted"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 border-t border-theme-border">
                    <label className="flex items-center justify-center gap-2 w-full py-3 bg-theme-accent text-white rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-theme-accent/90 transition-all shadow-lg shadow-theme-accent/20 cursor-pointer disabled:opacity-50">
                        {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                        {uploading ? 'Uploading...' : 'Upload Reference'}
                        <input type="file" className="hidden" accept=".txt,.md,.markdown" onChange={handleFileUpload} disabled={uploading} />
                    </label>
                    <p className="mt-2 text-[10px] text-center text-theme-text-muted italic">
                        .txt, .md, .markdown files
                    </p>
                </div>
            </div>

            {/* Main Content: Paragraphs View */}
            <div className="flex-1 overflow-hidden flex flex-col">
                <AnimatePresence mode="wait">
                    {selectedFile ? (
                        <motion.div
                            key={selectedFile.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="flex-1 flex flex-col h-full bg-white/10"
                        >
                            <div className="p-6 border-b border-theme-border flex items-center justify-between bg-white/20 backdrop-blur-sm shrink-0">
                                <div>
                                    <h3 className="font-black text-xl tracking-tight">{selectedFile.name}</h3>
                                    <p className="text-xs text-theme-text-muted flex items-center gap-2 mt-1">
                                        <Clock size={12} />
                                        Extracted into {paragraphs.length} nodes (paragraphs)
                                    </p>
                                </div>
                                {selectedFile.processed_status === 'processing' && (
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-bold uppercase tracking-widest">
                                        <Loader2 size={12} className="animate-spin" />
                                        Processing Lore...
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                                {loadingParagraphs ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-4 text-theme-text-muted">
                                        <Loader2 size={32} className="animate-spin text-theme-accent opacity-20" />
                                        <p className="text-sm font-serif italic">Decoding reference fragments...</p>
                                    </div>
                                ) : (
                                    <div className="max-w-3xl mx-auto space-y-6">
                                        {paragraphs.map((p, idx) => (
                                            <motion.div
                                                key={p.id}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: idx * 0.05 }}
                                                className="group relative"
                                            >
                                                <div className="absolute -left-12 top-0 text-[10px] font-black text-theme-text-muted/30 group-hover:text-theme-accent transition-colors py-2 px-1">
                                                    #{idx + 1}
                                                </div>
                                                <div className="p-5 rounded-2xl bg-white/60 border border-theme-border group-hover:border-theme-accent/30 group-hover:shadow-xl group-hover:shadow-theme-accent/5 transition-all shadow-sm">
                                                    <p className="text-sm leading-relaxed text-theme-text font-serif">
                                                        {p.paragraph_text}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-theme-text-muted p-12 text-center h-full">
                            <div className="w-24 h-24 bg-theme-accent/5 rounded-full flex items-center justify-center mb-6">
                                <Library size={48} className="opacity-20" />
                            </div>
                            <h3 className="text-lg font-bold text-theme-text mb-2">Select a reference file</h3>
                            <p className="text-xs max-w-sm leading-relaxed font-serif italic">
                                "Choose a file from the sidebar to view its extracted lore nodes. These will be contextually retrieved by the AI to enrich your storytelling."
                            </p>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default ReferenceManager;
