import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Edit2, Check, X, GripVertical, BookOpen, FileText, Import } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useStore from '../../store/useStore';
import CustomInput from '../ui/CustomInput';
import ImportChapterModal from '../modals/ImportChapterModal';

const ChaptersPanel = () => {
    const { chapters, currentProjectId, addChapter, updateChapter, removeChapter, setActiveTab, setCurrentChapterId } = useStore();
    const navigate = useNavigate();
    const { projectId } = useParams();
    const [isAdding, setIsAdding] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [importingChapter, setImportingChapter] = useState(null);

    const handleAdd = async () => {
        if (!newTitle.trim()) return;
        await addChapter(currentProjectId, { title: newTitle, order_index: chapters.length });
        setNewTitle('');
        setIsAdding(false);
    };

    const handleStartEdit = (chapter) => {
        setEditingId(chapter.id);
        setEditTitle(chapter.title);
    };

    const handleSaveEdit = async (id) => {
        if (!editTitle.trim()) return;
        await updateChapter(id, { title: editTitle });
        setEditingId(null);
    };

    return (
        <div className="h-full flex flex-col p-6 overflow-hidden">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
                        <BookOpen size={20} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">Chapters</h2>
                        <p className="text-xs text-gray-400 font-medium">{chapters.length} Chapters total</p>
                    </div>
                </div>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsAdding(true)}
                    className="p-2 bg-blue-600 text-white rounded-xl shadow-sm hover:bg-blue-700 transition-colors"
                >
                    <Plus size={20} />
                </motion.button>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <AnimatePresence mode="popLayout">
                    {isAdding && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl p-4 shadow-sm border border-blue-100 mb-4"
                        >
                            <CustomInput
                                autoFocus
                                placeholder="Chapter title..."
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                                className="mb-4"
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    onClick={() => setIsAdding(false)}
                                    className="px-3 py-1.5 text-xs font-semibold text-gray-500 hover:text-gray-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAdd}
                                    className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold shadow-sm"
                                >
                                    Add Chapter
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {chapters.length === 0 && !isAdding && (
                        <div className="h-40 flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 rounded-3xl">
                            <BookOpen size={32} className="mb-2 opacity-20" />
                            <p className="text-sm">No chapters yet</p>
                        </div>
                    )}

                    {chapters.map((chapter, index) => (
                        <motion.div
                            layout
                            key={chapter.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="group bg-white/60 hover:bg-white rounded-2xl p-4 border border-white transition-all shadow-sm hover:shadow-md mb-3 flex items-center justify-between"
                        >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <GripVertical size={16} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />

                                {editingId === chapter.id ? (
                                    <CustomInput
                                        autoFocus
                                        className="flex-1 font-semibold"
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        onBlur={() => handleSaveEdit(chapter.id)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(chapter.id)}
                                    />
                                ) : (
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-bold text-gray-700 truncate capitalize">
                                            {chapter.title}
                                        </h3>
                                        <p className="text-[10px] text-gray-400 font-medium">Chapter {index + 1}</p>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-1 ml-4">
                                {editingId === chapter.id ? (
                                    <button onClick={() => handleSaveEdit(chapter.id)} className="p-1.5 text-green-500 hover:bg-green-50 rounded-lg">
                                        <Check size={16} />
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => {
                                                setCurrentChapterId(chapter.id);
                                                setActiveTab('writing');
                                                if (projectId) {
                                                    navigate(`/project/${projectId}/writing`);
                                                }
                                            }}
                                            className="p-1.5 text-gray-400 hover:text-theme-accent hover:bg-theme-accent/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                            title="Open in Writing"
                                        >
                                            <FileText size={16} />
                                        </button>
                                        <button
                                            onClick={() => setImportingChapter(chapter)}
                                            className="p-1.5 text-gray-400 hover:text-green-500 hover:bg-green-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                            title="Import from Text"
                                        >
                                            <Import size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleStartEdit(chapter)}
                                            className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            onClick={() => removeChapter(chapter.id)}
                                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {importingChapter && (
                <ImportChapterModal
                    chapter={importingChapter}
                    onClose={() => setImportingChapter(null)}
                />
            )}
        </div>
    );
};

export default ChaptersPanel;
