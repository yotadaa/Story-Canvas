import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, User, Search, Trash2, Edit2, Image as ImageIcon } from 'lucide-react';
import useStore from '../store/useStore';

const CharactersPanel = () => {
    const { characters, addCharacter, updateCharacter, removeCharacter } = useStore();
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingChar, setEditingChar] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        role: '',
        photo: '',
        dob: '',
        personality: '',
        goals: ''
    });

    const filteredCharacters = characters.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleOpenForm = (char = null) => {
        if (char) {
            setEditingChar(char.id);
            setFormData({ ...char });
        } else {
            setEditingChar(null);
            setFormData({ name: '', description: '', role: '', photo: '', dob: '', personality: '', goals: '' });
        }
        setIsFormOpen(true);
    };

    const handleSave = (e) => {
        e.preventDefault();
        if (!formData.name || !formData.description) return;

        if (editingChar) {
            updateCharacter(editingChar, formData);
        } else {
            addCharacter({
                id: `char_${Date.now()}`,
                ...formData
            });
        }
        setIsFormOpen(false);
    };

    return (
        <div className="h-full flex flex-col pt-2 pb-8 px-8 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Characters</h2>
                    <p className="text-gray-500 text-sm mt-1">Manage the people in your story universe.</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleOpenForm()}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl shadow-sm text-sm font-medium transition-colors flex items-center gap-2"
                >
                    <Plus size={16} />
                    Add Character
                </motion.button>
            </div>

            <div className="mb-6 relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    placeholder="Search characters by name or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white/60 backdrop-blur-md border border-white/60 shadow-[0_4px_20px_rgb(0,0,0,0.03)] rounded-xl py-2.5 pl-10 pr-4 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 overflow-y-auto pb-20">
                {filteredCharacters.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white/40 backdrop-blur-xl border border-white/60 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
                        <User size={48} className="text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">No characters found.</p>
                    </div>
                ) : (
                    filteredCharacters.map(char => (
                        <motion.div
                            key={char.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white/60 backdrop-blur-xl border border-white/60 rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] transition-all group relative flex flex-col h-full"
                        >
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-blue-100 flex items-center justify-center relative border-2 border-white shadow-sm">
                                    {char.photo ? (
                                        <img src={char.photo} alt={char.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User size={20} className="text-blue-500" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-gray-900 truncate" title={char.name}>{char.name}</h3>
                                    <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100/50 inline-block mt-1">
                                        {char.role || 'Character'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1">
                                <p className="text-sm text-gray-600 line-clamp-4 leading-relaxed bg-white/40 p-3 rounded-xl border border-white/50 h-full">
                                    {char.description}
                                </p>
                            </div>

                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1.5 bg-white/90 backdrop-blur-md p-1 rounded-lg border border-gray-100 shadow-sm">
                                <button onClick={() => handleOpenForm(char)} className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors" title="Edit">
                                    <Edit2 size={14} />
                                </button>
                                <button onClick={() => removeCharacter(char.id)} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors" title="Delete">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {/* Glassmorphism Modal for Add/Edit */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-gray-900/20 backdrop-blur-sm"
                        onClick={() => setIsFormOpen(false)}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="bg-white/90 backdrop-blur-2xl rounded-3xl p-8 w-full max-w-2xl relative z-10 shadow-[0_24px_60px_rgb(0,0,0,0.15)] border border-white/60 max-h-[90vh] flex flex-col"
                    >
                        <h3 className="text-xl font-bold text-gray-800 mb-6">
                            {editingChar ? 'Edit Character' : 'Add New Character'}
                        </h3>

                        <form onSubmit={handleSave} className="space-y-5 overflow-y-auto pr-2 custom-scrollbar">
                            <div className="flex gap-6 items-start">
                                <div className="w-24 h-24 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors shrink-0 group overflow-hidden relative">
                                    {formData.photo ? (
                                        <img src={formData.photo} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        <>
                                            <ImageIcon size={24} className="text-gray-400 group-hover:text-blue-500 transition-colors mb-2" />
                                            <span className="text-[10px] text-gray-500 font-medium">Add Photo</span>
                                        </>
                                    )}
                                    {/* Dummy photo input for now */}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={(e) => {
                                            if (e.target.files[0]) {
                                                setFormData({ ...formData, photo: URL.createObjectURL(e.target.files[0]) })
                                            }
                                        }}
                                    />
                                </div>
                                <div className="flex-1 space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all text-sm font-medium"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="flex-1">
                                            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Role (Optional)</label>
                                            <input
                                                type="text"
                                                value={formData.role}
                                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                                className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all text-sm"
                                                placeholder="Protagonist, Villain..."
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Date of Birth (Optional)</label>
                                            <input
                                                type="date"
                                                value={formData.dob}
                                                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                                className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all text-sm text-gray-700"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Description / Background *</label>
                                <textarea
                                    required
                                    rows="4"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all text-sm resize-none"
                                    placeholder="Brief background story and visual description..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Personality Traits (Optional)</label>
                                    <textarea
                                        rows="2"
                                        value={formData.personality}
                                        onChange={(e) => setFormData({ ...formData, personality: e.target.value })}
                                        className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all text-sm resize-none"
                                        placeholder="Brave, stubborn, loyal..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Goals / Motivations (Optional)</label>
                                    <textarea
                                        rows="2"
                                        value={formData.goals}
                                        onChange={(e) => setFormData({ ...formData, goals: e.target.value })}
                                        className="w-full bg-white/50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all text-sm resize-none"
                                        placeholder="Determine to find the truth..."
                                    />
                                </div>
                            </div>

                            <div className="pt-6 flex justify-end gap-3 border-t border-gray-100 mt-6 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-colors"
                                >
                                    {editingChar ? 'Save Changes' : 'Create Character'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default CharactersPanel;
