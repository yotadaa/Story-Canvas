import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
    Plus,
    User,
    Search,
    Trash2,
    Edit2,
    Image as ImageIcon,
    Link2,
    X
} from 'lucide-react';
import useStore from '../../store/useStore';
import CustomInput from '../ui/CustomInput';
import CustomTextArea from '../ui/CustomTextArea';
import CustomSelect from '../ui/CustomSelect';
import CustomFileInput from '../ui/CustomFileInput';
import { useParams } from 'react-router-dom';

const createEmptyCharacterForm = () => ({
    name: '',
    description: '',
    role: '',
    photo: '',
    dob: '',
    personality: '',
    goals: '',
    aliases: [],
    color: '',
    relations: []
});

const mapCharacterToForm = (character) => ({
    name: character?.name || '',
    description: character?.description || '',
    role: character?.role || '',
    photo: character?.photo || '',
    dob: character?.dob || '',
    personality: character?.personality || '',
    goals: character?.goals || '',
    aliases: Array.isArray(character?.aliases) ? character.aliases : [],
    color: character?.color || '',
    relations: Array.isArray(character?.relations)
        ? character.relations.map((relation) => ({
            character_id: relation.character_id ? String(relation.character_id) : '',
            label: relation.label || 'Related'
        }))
        : []
});

const CharactersPanel = () => {
    const { projectId } = useParams();
    const { characters, addCharacter, updateCharacter, removeCharacter } = useStore();
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingChar, setEditingChar] = useState(null);
    const [detailChar, setDetailChar] = useState(null);
    const [formData, setFormData] = useState(createEmptyCharacterForm());
    
    const handleCardKeyDown = (event, character) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setDetailChar(character);
        }
    };

    const filteredCharacters = characters.filter((character) =>
        character.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (character.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const relationOptions = useMemo(
        () => characters
            .filter((character) => character.id !== editingChar)
            .map((character) => ({ value: String(character.id), label: character.name })),
        [characters, editingChar]
    );

    const getCharacterNameById = (id) => {
        const relatedCharacter = characters.find((character) => character.id === Number(id));
        return relatedCharacter?.name || `Character #${id}`;
    };

    const handleOpenForm = (character = null) => {
        if (character) {
            setEditingChar(character.id);
            setFormData(mapCharacterToForm(character));
        } else {
            setEditingChar(null);
            setFormData(createEmptyCharacterForm());
        }
        setIsFormOpen(true);
    };

    const handleSave = (event) => {
        event.preventDefault();
        if (!formData.name || !formData.description) return;

        const normalizedRelations = formData.relations
            .filter((relation) => relation.character_id)
            .filter((relation) => Number(relation.character_id) !== Number(editingChar))
            .map((relation) => ({
                character_id: Number(relation.character_id),
                label: relation.label || 'Related'
            }));

        const payload = {
            ...formData,
            relations: normalizedRelations
        };

        if (editingChar) {
            updateCharacter(editingChar, payload);
        } else {
            addCharacter(projectId, payload);
        }
        setIsFormOpen(false);
    };

    const addRelationRow = () => {
        setFormData((prev) => ({
            ...prev,
            relations: [...prev.relations, { character_id: '', label: 'Related' }]
        }));
    };

    const updateRelation = (index, field, value) => {
        setFormData((prev) => ({
            ...prev,
            relations: prev.relations.map((relation, relationIndex) =>
                relationIndex === index ? { ...relation, [field]: value } : relation
            )
        }));
    };

    const removeRelation = (index) => {
        setFormData((prev) => ({
            ...prev,
            relations: prev.relations.filter((_, relationIndex) => relationIndex !== index)
        }));
    };

    return (
        <div className="h-full flex flex-col pt-2 pb-8 px-8 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-theme-text tracking-tight">Characters</h2>
                    <p className="text-theme-text-muted text-sm mt-1">Manage the people in your story universe.</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleOpenForm()}
                    className="bg-theme-accent hover:brightness-110 text-white px-4 py-2 rounded-xl shadow-sm text-sm font-medium transition-colors flex items-center gap-2"
                >
                    <Plus size={16} />
                    Add Character
                </motion.button>
            </div>

            <div className="mb-6 relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted z-10" />
                <CustomInput
                    placeholder="Search characters by name or description..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className="pl-10"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 overflow-y-auto pb-20">
                {filteredCharacters.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 bg-theme-node backdrop-blur-xl border border-white/60 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.03)] theme-panel">
                        <User size={48} className="text-theme-text-muted mb-4" />
                        <p className="text-theme-text-muted font-medium">No characters found.</p>
                    </div>
                ) : (
                    filteredCharacters.map((character) => (
                        <motion.div
                            key={character.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-theme-node backdrop-blur-xl border border-white/60 rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] transition-all group relative flex flex-col h-full theme-panel cursor-pointer"
                            onClick={() => setDetailChar(character)}
                            onKeyDown={(event) => handleCardKeyDown(event, character)}
                            role="button"
                            tabIndex={0}
                        >
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 flex items-center justify-center relative border-2 border-white shadow-sm" style={{ backgroundColor: (character.color || '#cbd5f5') + '22', borderColor: (character.color || '#cbd5f5') + '66' }}>
                                    {character.photo ? (
                                        <img src={character.photo} alt={character.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User size={20} style={{ color: character.color || '#6366f1' }} />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-theme-text truncate" title={character.name}>{character.name}</h3>
                                    <span className="text-xs font-medium px-2 py-0.5 rounded-md border inline-block mt-1" style={{ color: character.color || 'var(--accent-color)', backgroundColor: (character.color || '#6366f1') + '22', borderColor: (character.color || '#6366f1') + '55' }}>
                                        {character.role || 'Character'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1">
                                <p className="text-sm text-theme-text-muted line-clamp-4 leading-relaxed bg-white/10 p-3 rounded-xl border border-white/20 h-full">
                                    {character.description}
                                </p>
                            </div>

                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1.5 bg-theme-node backdrop-blur-md p-1 rounded-lg border border-white/20 shadow-sm">
                                <button
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        handleOpenForm(character);
                                    }}
                                    className="p-1.5 text-theme-text-muted hover:text-theme-accent hover:bg-white/10 rounded-md transition-colors"
                                    title="Edit"
                                >
                                    <Edit2 size={14} />
                                </button>
                                <button
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        removeCharacter(character.id);
                                    }}
                                    className="p-1.5 text-theme-text-muted hover:text-rose-400 hover:bg-white/10 rounded-md transition-colors"
                                    title="Delete"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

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
                        className="bg-theme-node backdrop-blur-2xl rounded-3xl p-8 w-full max-w-3xl relative z-10 shadow-[0_24px_60px_rgb(0,0,0,0.15)] border border-white/60 max-h-[90vh] flex flex-col theme-panel"
                    >
                        <h3 className="text-xl font-bold text-theme-text mb-6">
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
                                    <CustomFileInput
                                        accept="image/*"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={(event) => {
                                            if (event.target.files?.[0]) {
                                                setFormData({ ...formData, photo: URL.createObjectURL(event.target.files[0]) });
                                            }
                                        }}
                                    />
                                </div>
                                <div className="flex-1 space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Name *</label>
                                        <CustomInput
                                            required
                                            value={formData.name}
                                            onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                                            placeholder="John Doe"
                                            className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                                        />
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="flex-1">
                                            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Role (Optional)</label>
                                            <CustomInput
                                                value={formData.role}
                                                onChange={(event) => setFormData({ ...formData, role: event.target.value })}
                                                placeholder="Protagonist, Villain..."
                                                className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Date of Birth (Optional)</label>
                                            <CustomInput
                                                type="date"
                                                value={formData.dob}
                                                onChange={(event) => setFormData({ ...formData, dob: event.target.value })}
                                                className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all appearance-none"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Description / Background *</label>
                                <CustomTextArea
                                    required
                                    rows={4}
                                    value={formData.description}
                                    onChange={(event) => setFormData({ ...formData, description: event.target.value })}
                                    placeholder="Brief background story and visual description..."
                                    className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Personality Traits (Optional)</label>
                                    <CustomTextArea
                                        rows={2}
                                        value={formData.personality}
                                        onChange={(event) => setFormData({ ...formData, personality: event.target.value })}
                                        placeholder="Brave, stubborn, loyal..."
                                        className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Goals / Motivations (Optional)</label>
                                    <CustomTextArea
                                        rows={2}
                                        value={formData.goals}
                                        onChange={(event) => setFormData({ ...formData, goals: event.target.value })}
                                        placeholder="Determined to find the truth..."
                                        className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Aliases (Optional)</label>
                                <CustomInput
                                    value={formData.aliases.join(', ')}
                                    onChange={(event) => {
                                        const aliases = event.target.value
                                            .split(',')
                                            .map((alias) => alias.trim())
                                            .filter(Boolean);
                                        setFormData({ ...formData, aliases });
                                    }}
                                    placeholder="Alon, Count Alon, The Third Son"
                                    className="w-full bg-white/60 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all"
                                />
                                <p className="text-xs text-gray-400 mt-1">Pisahkan alias dengan koma.</p>
                            </div>

                            <div className="pt-4 border-t border-gray-100">
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide flex items-center gap-2">
                                        <Link2 size={12} />
                                        Character Relations
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addRelationRow}
                                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                                    >
                                        Add Relation
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {formData.relations.length === 0 && (
                                        <p className="text-xs text-gray-400">No relations added.</p>
                                    )}
                                    {formData.relations.map((relation, index) => (
                                        <div key={`${index}-${relation.character_id}`} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                                            <CustomSelect
                                                value={relation.character_id || ''}
                                                onChange={(event) => updateRelation(index, 'character_id', event.target.value)}
                                                options={relationOptions}
                                                placeholder="Select character"
                                                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-100"
                                                labelStyle={{ fontSize: '13px', fontWeight: '600' }}
                                            />
                                            <CustomInput
                                                value={relation.label}
                                                onChange={(event) => updateRelation(index, 'label', event.target.value)}
                                                placeholder="Sibling / Rival / Mentor..."
                                                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-100 text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeRelation(index)}
                                                className="h-9 w-9 rounded-xl border border-gray-200 text-gray-400 hover:text-rose-500 hover:border-rose-200 transition-colors flex items-center justify-center"
                                                title="Remove relation"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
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

            {detailChar && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-gray-900/20 backdrop-blur-sm"
                        onClick={() => setDetailChar(null)}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="bg-theme-node backdrop-blur-2xl rounded-3xl p-8 w-full max-w-2xl relative z-10 shadow-[0_24px_60px_rgb(0,0,0,0.15)] border border-white/60 max-h-[90vh] flex flex-col theme-panel"
                    >
                        <h3 className="text-xl font-bold text-theme-text mb-6">Character Detail</h3>
                        <div className="overflow-y-auto pr-2 custom-scrollbar space-y-5">
                            <div className="flex items-start gap-4">
                                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/40 bg-white/20 flex items-center justify-center">
                                    {detailChar.photo ? (
                                        <img src={detailChar.photo} alt={detailChar.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User size={20} className="text-theme-text-muted" />
                                    )}
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold text-theme-text">{detailChar.name}</h4>
                                    <p className="text-sm text-theme-text-muted">{detailChar.role || 'Character'}</p>
                                </div>
                            </div>
                            <p className="text-sm text-theme-text-muted leading-relaxed">{detailChar.description || '-'}</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-3 rounded-xl bg-white/10 border border-white/20">
                                    <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-1">Birth Date</p>
                                    <p className="text-sm text-theme-text">{detailChar.dob || '-'}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-white/10 border border-white/20">
                                    <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-1">Personality</p>
                                    <p className="text-sm text-theme-text">{detailChar.personality || '-'}</p>
                                </div>
                            </div>
                            <div className="p-3 rounded-xl bg-white/10 border border-white/20">
                                <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-1">Goals</p>
                                <p className="text-sm text-theme-text">{detailChar.goals || '-'}</p>
                            </div>
                            <div className="p-3 rounded-xl bg-white/10 border border-white/20">
                                <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-1">Aliases</p>
                                <p className="text-sm text-theme-text">
                                    {Array.isArray(detailChar.aliases) && detailChar.aliases.length > 0
                                        ? detailChar.aliases.join(', ')
                                        : '-'}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-white/10 border border-white/20">
                                <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-2">Relations</p>
                                {Array.isArray(detailChar.relations) && detailChar.relations.length > 0 ? (
                                    <div className="space-y-2">
                                        {detailChar.relations.map((relation, index) => (
                                            <div key={`${relation.character_id}-${index}`} className="text-sm text-theme-text flex items-center justify-between">
                                                <span>{getCharacterNameById(relation.character_id)}</span>
                                                <span className="text-theme-text-muted">{relation.label || 'Related'}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-theme-text-muted">No relations.</p>
                                )}
                            </div>
                        </div>
                        <div className="pt-5 mt-5 border-t border-white/20 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setDetailChar(null)}
                                className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default CharactersPanel;
