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
    X,
    Dices
} from 'lucide-react';
import useStore from '../../store/useStore';
import CustomInput from '../ui/CustomInput';
import { useParams } from 'react-router-dom';
import api from '../../api/axiosConfig';
import CustomTextArea from '../ui/CustomTextArea';
import CustomSelect from '../ui/CustomSelect';
import CustomFileInput from '../ui/CustomFileInput';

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
                <div className="flex gap-3">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            if (characters.length === 0) return;
                            useStore.getState().showConfirm({
                                title: "Randomize Colors?",
                                message: "This will assign a new random color to every character in this project. Existing colors will be lost. Do you want to continue?",
                                onConfirm: () => {
                                    useStore.getState().randomizeAllCharacterColors(projectId);
                                    useStore.getState().closeConfirm();
                                },
                                onCancel: () => useStore.getState().closeConfirm(),
                                isDestructive: false
                            });
                        }}
                        className={`px-4 py-2 rounded-xl shadow-sm border text-sm font-medium transition-colors flex items-center gap-2 ${characters.length === 0 ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
                        disabled={characters.length === 0}
                        title="Randomize all character colors"
                    >
                        <Dices size={16} />
                        Randomize Colors
                    </motion.button>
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

            {/* REFINED CHARACTER FORM MODAL — calmer, cleaner, more premium */}

            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 bg-black/25 backdrop-blur-md"
                        onClick={() => setIsFormOpen(false)}
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 10 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="
                relative z-10
                w-full max-w-4xl
                max-h-[90vh]
                flex flex-col
                rounded-3xl
                border border-white/50
                bg-white/70
                backdrop-blur-2xl
                shadow-[0_30px_80px_rgba(0,0,0,0.15)]
                overflow-hidden
            "
                    >
                        {/* Header */}
                        <div className="px-8 py-6 border-b border-black/5 flex items-center justify-between shrink-0">
                            <div>
                                <h3 className="text-xl font-semibold text-gray-800">
                                    {editingChar ? "Edit Character" : "Create Character"}
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">
                                    Fill character details for your story
                                </p>
                            </div>

                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="h-9 w-9 rounded-xl hover:bg-black/5 transition flex items-center justify-center"
                            >
                                <X size={16} className="text-gray-500" />
                            </button>
                        </div>

                        {/* Body */}
                        <form
                            onSubmit={handleSave}
                            className="flex-1 overflow-y-auto px-8 py-6 space-y-6 custom-scrollbar"
                        >
                            {/* Top section */}
                            <div className="flex gap-6 items-start">
                                {/* Avatar */}
                                <div className="
                        w-24 h-24 rounded-2xl
                        bg-white/70
                        border border-black/10
                        flex items-center justify-center
                        overflow-hidden
                        relative
                        group
                        shrink-0
                    ">
                                    {formData.photo ? (
                                        <img
                                            src={formData.photo}
                                            alt="Avatar"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex flex-col items-center text-gray-400">
                                            <ImageIcon size={22} />
                                            <span className="text-[10px] mt-1">Add Photo</span>
                                        </div>
                                    )}

                                    <CustomFileInput
                                        accept="image/*"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={async (event) => {
                                            const file = event.target.files?.[0];
                                            if (file) {
                                                try {
                                                    const formDataObj = new FormData();
                                                    formDataObj.append("file", file);
                                                    const res = await api.post("/upload/", formDataObj, {
                                                        headers: { "Content-Type": "multipart/form-data" }
                                                    });
                                                    const baseUrl = api.defaults.baseURL?.replace(/\/api\/?$/, "") || "";
                                                    setFormData({
                                                        ...formData,
                                                        photo: baseUrl + res.data.url,
                                                    });
                                                } catch (error) {
                                                    console.error("Failed to upload photo:", error);
                                                }
                                            }
                                        }}
                                    />
                                </div>

                                {/* Main fields */}
                                <div className="flex-1 space-y-4">
                                    <div className="flex gap-4">
                                        <div className="flex-1">
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                                Name *
                                            </label>
                                            <CustomInput
                                                required
                                                value={formData.name}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, name: e.target.value })
                                                }
                                                placeholder="John Doe"
                                                className="
                                        w-full rounded-xl
                                        bg-white/80
                                        border border-black/10
                                        px-4 py-2.5 text-sm
                                        focus:ring-2 focus:ring-blue-500/30
                                        focus:border-blue-400
                                        transition
                                    "
                                            />
                                        </div>
                                        <div className="w-24 flex flex-col items-end">
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block truncate w-full text-right">
                                                Color
                                            </label>
                                            <div className="flex gap-2 w-full justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const randomColor = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
                                                        setFormData({ ...formData, color: randomColor });
                                                    }}
                                                    className="w-10 h-[42px] rounded-xl flex items-center justify-center border border-black/10 bg-white/50 hover:bg-gray-100 hover:border-blue-400 text-gray-500 transition shadow-sm shrink-0"
                                                    title="Randomize color"
                                                >
                                                    <Dices size={16} />
                                                </button>
                                                <div className="relative w-10 h-[42px] rounded-xl overflow-hidden border border-black/10 shadow-sm cursor-pointer hover:border-blue-400 transition shrink-0" title="Choose character color">
                                                    <input
                                                        type="color"
                                                        value={formData.color || '#6366f1'}
                                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                                        className="absolute -inset-2 w-[150%] h-[150%] cursor-pointer"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                                Role
                                            </label>
                                            <CustomInput
                                                value={formData.role}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, role: e.target.value })
                                                }
                                                placeholder="Protagonist..."
                                                className="w-full rounded-xl bg-white/80 border border-black/10 px-4 py-2.5 text-sm"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                                Date of Birth
                                            </label>
                                            <CustomInput
                                                type="date"
                                                value={formData.dob}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, dob: e.target.value })
                                                }
                                                className="w-full rounded-xl bg-white/80 border border-black/10 px-4 py-2.5 text-sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Description */}
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                    Description *
                                </label>
                                <CustomTextArea
                                    required
                                    rows={4}
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData({ ...formData, description: e.target.value })
                                    }
                                    placeholder="Brief background story..."
                                    className="
                            w-full rounded-xl
                            bg-white/80 border border-black/10
                            px-4 py-2.5 text-sm
                            focus:ring-2 focus:ring-blue-500/30
                        "
                                />
                            </div>

                            {/* Traits + Goals */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                        Personality
                                    </label>
                                    <CustomTextArea
                                        rows={2}
                                        value={formData.personality}
                                        onChange={(e) =>
                                            setFormData({ ...formData, personality: e.target.value })
                                        }
                                        className="w-full rounded-xl bg-white/80 border border-black/10 px-4 py-2.5 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                        Goals
                                    </label>
                                    <CustomTextArea
                                        rows={2}
                                        value={formData.goals}
                                        onChange={(e) =>
                                            setFormData({ ...formData, goals: e.target.value })
                                        }
                                        className="w-full rounded-xl bg-white/80 border border-black/10 px-4 py-2.5 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Aliases */}
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                                    Aliases
                                </label>
                                <CustomInput
                                    value={formData.aliases.join(", ")}
                                    onChange={(e) => {
                                        const aliases = e.target.value
                                            .split(",")
                                            .map((a) => a.trim())
                                            .filter(Boolean);
                                        setFormData({ ...formData, aliases });
                                    }}
                                    placeholder="Alon, The Third Son..."
                                    className="w-full rounded-xl bg-white/80 border border-black/10 px-4 py-2.5 text-sm"
                                />
                            </div>
                        </form>

                        {/* Footer */}
                        <div className="px-8 py-5 border-t border-black/5 flex justify-end gap-3 shrink-0 bg-white/40 backdrop-blur-xl">
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                className="px-5 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-black/5 transition"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                onClick={handleSave}
                                className="
                        px-5 py-2.5 rounded-xl text-sm font-medium text-white
                        bg-blue-600 hover:bg-blue-700
                        shadow-[0_8px_20px_rgba(37,99,235,0.35)]
                        transition
                    "
                            >
                                {editingChar ? "Save Changes" : "Create Character"}
                            </button>
                        </div>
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
