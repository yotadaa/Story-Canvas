import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    Upload,
    Users,
    MapPin,
    Check,
    Loader2,
    AlertCircle,
    Search,
    UserPlus,
    PlusCircle
} from 'lucide-react';
import useStore from '../../store/useStore';
import api from '../../api/axiosConfig';

const ImportChapterModal = ({ chapter, onClose }) => {
    const { currentProjectId, addCharacter, addLocation, showAlert, fetchProjectData } = useStore();
    const [step, setStep] = useState(1); // 1: Input, 2: Processing, 3: Review
    const [text, setText] = useState('');
    const [results, setResults] = useState(null);
    const [selectedTab, setSelectedTab] = useState('characters');
    const [selectedEntities, setSelectedEntities] = useState({ characters: [], locations: [] });
    const [batchLoading, setBatchLoading] = useState(false);

    const handleImport = async () => {
        if (!text.trim()) return;
        setStep(2);
        try {
            const res = await api.post(`/chapters/${chapter.id}/import`, { text });
            setResults(res.data);
            setSelectedEntities({
                characters: res.data.characters.filter(c => c.is_new).map(c => c.name),
                locations: res.data.locations.filter(l => l.is_new).map(l => l.name)
            });
            setStep(3);
        } catch (error) {
            console.error('Import error:', error);
            showAlert('Import Failed', 'There was an error processing your text. Please try again.');
            setStep(1);
        }
    };

    const toggleEntitySelection = (type, name) => {
        setSelectedEntities(prev => ({
            ...prev,
            [type]: prev[type].includes(name)
                ? prev[type].filter(n => n !== name)
                : [...prev[type], name]
        }));
    };

    const handleBatchAdd = async () => {
        setBatchLoading(true);
        try {
            const charPromises = results.characters
                .filter(c => selectedEntities.characters.includes(c.name))
                .map(c => addCharacter(currentProjectId, { name: c.name, description: c.description }));

            const locPromises = results.locations
                .filter(l => selectedEntities.locations.includes(l.name))
                .map(l => addLocation(currentProjectId, { name: l.name, description: l.description }));

            await Promise.all([...charPromises, ...locPromises]);
            await fetchProjectData(currentProjectId);
            onClose();
            showAlert('Success', 'Selected entities added to project and chapter content updated.');
        } catch (error) {
            console.error('Batch add error:', error);
            showAlert('Batch Add Failed', 'Some entities could not be added.');
        } finally {
            setBatchLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                {/* Header */}
                <div className="p-6 border-b flex justify-between items-center bg-gray-50/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 text-green-600 rounded-xl">
                            <Upload size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-800">Import to {chapter.title}</h3>
                            <p className="text-xs text-gray-500">Paste text to populate chapter and detect lore</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <X size={20} className="text-gray-400" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex gap-3 text-amber-800">
                                <AlertCircle size={20} className="shrink-0" />
                                <p className="text-xs leading-relaxed">
                                    <strong>Warning:</strong> Importing will replace all existing nodes in this chapter.
                                    Double-check before proceeding.
                                </p>
                            </div>
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                placeholder="Paste your story excerpt here (paragraphs separated by blank lines)..."
                                className="w-full h-64 p-4 rounded-2xl border border-gray-100 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm leading-relaxed resize-none custom-scrollbar"
                            />
                        </div>
                    )}

                    {step === 2 && (
                        <div className="h-64 flex flex-col items-center justify-center space-y-4">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                            >
                                <Loader2 size={40} className="text-blue-600" />
                            </motion.div>
                            <div className="text-center">
                                <p className="font-bold text-gray-800">Analyzing Content...</p>
                                <p className="text-xs text-gray-500 mt-1">Splitting nodes and detecting characters/places</p>
                            </div>
                        </div>
                    )}

                    {step === 3 && results && (
                        <div className="space-y-6">
                            <div className="flex bg-gray-100 p-1 rounded-xl">
                                <button
                                    onClick={() => setSelectedTab('characters')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${selectedTab === 'characters' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    <Users size={16} />
                                    Characters ({results.characters.length})
                                </button>
                                <button
                                    onClick={() => setSelectedTab('locations')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${selectedTab === 'locations' ? 'bg-white shadow-sm text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    <MapPin size={16} />
                                    Locations ({results.locations.length})
                                </button>
                            </div>

                            <div className="space-y-3">
                                {(selectedTab === 'characters' ? results.characters : results.locations).map((entity, i) => (
                                    <div
                                        key={i}
                                        onClick={() => toggleEntitySelection(selectedTab, entity.name)}
                                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${selectedEntities[selectedTab].includes(entity.name)
                                            ? (selectedTab === 'characters' ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200')
                                            : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm'
                                            }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${selectedEntities[selectedTab].includes(entity.name)
                                                ? (selectedTab === 'characters' ? 'bg-blue-600 border-blue-600' : 'bg-green-600 border-green-600')
                                                : 'bg-white border-gray-300'
                                                }`}>
                                                {selectedEntities[selectedTab].includes(entity.name) && <Check size={14} className="text-white" />}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className="text-sm font-bold text-gray-800">{entity.name}</h4>
                                                    {entity.similar_to ? (
                                                        <div className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-bold rounded-full flex items-center gap-1">
                                                            <Search size={10} />
                                                            Similar to {entity.similar_to.name}
                                                        </div>
                                                    ) : !entity.is_new ? (
                                                        <div className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-bold rounded-full">
                                                            Existing
                                                        </div>
                                                    ) : (
                                                        <div className="px-2 py-0.5 bg-green-100 text-green-700 text-[9px] font-bold rounded-full">
                                                            New
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1 line-clamp-1">{entity.description}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {(selectedTab === 'characters' ? results.characters : results.locations).length === 0 && (
                                    <div className="py-12 text-center text-gray-400">
                                        <p className="text-sm">No {selectedTab} detected.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t bg-gray-50/50 flex justify-end gap-3">
                    {step === 1 && (
                        <>
                            <button onClick={onClose} className="px-6 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-700">
                                Cancel
                            </button>
                            <button
                                onClick={handleImport}
                                disabled={!text.trim()}
                                className="px-6 py-2.5 bg-blue-600 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-600/20 disabled:opacity-50 transition-all hover:bg-blue-700 active:scale-95"
                            >
                                Start Import
                            </button>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <button
                                onClick={async () => {
                                    await fetchProjectData(currentProjectId);
                                    onClose();
                                    showAlert('Import Complete', `${results?.nodes_created} nodes added to chapter.`);
                                }}
                                className="px-6 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-700"
                            >
                                Finish without adding lore
                            </button>
                            <button
                                onClick={handleBatchAdd}
                                disabled={batchLoading || (selectedEntities.characters.length === 0 && selectedEntities.locations.length === 0)}
                                className="px-6 py-2.5 bg-green-600 text-white rounded-2xl text-sm font-bold shadow-lg shadow-green-600/20 disabled:opacity-50 transition-all hover:bg-green-700 active:scale-95 flex items-center gap-2"
                            >
                                {batchLoading ? <Loader2 size={16} className="animate-spin" /> : <PlusCircle size={16} />}
                                Add Selected Lore & Finish
                            </button>
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default ImportChapterModal;
