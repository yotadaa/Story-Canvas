import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    Users,
    MessageCircle,
    Activity,
    Search,
    Sparkles,
    ChevronRight,
    UserCircle,
    BookOpen,
    X
} from 'lucide-react';
import useStore from '../../store/useStore';
import api from '../../api/axiosConfig';

const CharacterChronicles = () => {
    const { characters, nodes, currentProjectId, chapters, addCharacter } = useStore();
    const [selectedCharId, setSelectedCharId] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [autoDetecting, setAutoDetecting] = useState(false);
    const [detectionResults, setDetectionResults] = useState(null);

    const selectedChar = characters.find(c => c.id === selectedCharId);

    // Map dialogues for the selected character
    const chronicles = useMemo(() => {
        if (!selectedCharId) return [];

        return nodes
            .filter(n => n.type === 'dialogue' && n.data?.character_id === selectedCharId)
            .map(n => ({
                id: n.id,
                content: n.data?.content || '',
                chapter_id: n.data?.chapter_id,
                chapter_title: chapters.find(c => c.id === n.data?.chapter_id)?.title || 'Unknown Chapter'
            }));
    }, [selectedCharId, nodes, chapters]);

    // Simple interaction mapping (nodes where this character is involved)
    const interactions = useMemo(() => {
        if (!selectedCharId || !selectedChar) return [];
        const charName = selectedChar.name.toLowerCase();

        return nodes
            .filter(n => {
                const content = (n.data?.content || '').toLowerCase();
                const title = (n.data?.label || '').toLowerCase();
                const isManualMention = n.data?.character_id === selectedCharId;
                const matchesName = content.includes(charName) || title.includes(charName);

                // Exclude the current character's dialogues from "interactions" to avoid redundancy
                const isDialogByThem = n.type === 'dialogue' && n.data?.character_id === selectedCharId;

                return (matchesName || isManualMention) && !isDialogByThem;
            })
            .slice(0, 20);
    }, [selectedCharId, selectedChar, nodes]);

    const handleAutoDetect = async () => {
        setAutoDetecting(true);
        try {
            const res = await api.post(`/ai/detect-characters/${currentProjectId}`);
            setDetectionResults(res.data);
        } catch (error) {
            console.error('Auto-detection failed:', error);
            // In a real app, show a toast or alert
        } finally {
            setAutoDetecting(false);
        }
    };

    const handleAddCharacter = async (charData) => {
        if (!currentProjectId) return;
        await addCharacter(currentProjectId, {
            name: charData.name,
            description: charData.description,
            role: 'Secondary',
            personality: '' // Default blank or can be enriched
        });

        // Remove from detection results after adding
        setDetectionResults(prev => prev.filter(c => c.name !== charData.name));
    };

    const handleAddAll = async () => {
        if (!detectionResults || !currentProjectId) return;
        for (const char of detectionResults) {
            await addCharacter(currentProjectId, {
                name: char.name,
                description: char.description,
                role: 'Secondary',
                personality: ''
            });
        }
        setDetectionResults(null);
    };

    return (
        <div className="flex h-full bg-theme-bg1/20 overflow-hidden">
            {/* Sidebar: Character List */}
            <div className="w-80 border-r border-theme-border/40 bg-white/40 flex flex-col h-full backdrop-blur-sm shrink-0">
                <div className="p-4 border-b border-theme-border/40 space-y-4">
                    <h2 className="text-sm font-bold uppercase tracking-widest text-theme-text-muted flex items-center gap-2">
                        <Users size={16} /> Story Cast
                    </h2>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted" size={14} />
                        <input
                            type="text"
                            placeholder="Find a character..."
                            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/60 border border-theme-border/40 text-sm focus:ring-1 focus:ring-theme-accent outline-none transition-all placeholder:text-theme-text-muted/50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                    {characters.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase())).map(char => (
                        <button
                            key={char.id}
                            onClick={() => setSelectedCharId(char.id)}
                            className={`w-full group flex items-center gap-3 p-3 rounded-xl transition-all ${selectedCharId === char.id ? 'bg-theme-accent text-white shadow-lg' : 'hover:bg-theme-accent/5 text-theme-text'}`}
                        >
                            <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
                                style={{
                                    backgroundColor: selectedCharId === char.id ? 'rgba(255,255,255,0.2)' : (char.color || '#eee'),
                                    color: selectedCharId === char.id ? '#fff' : (char.color ? '#fff' : '#666')
                                }}
                            >
                                {char.name.charAt(0)}
                            </div>
                            <div className="flex-1 text-left">
                                <p className="font-semibold text-sm truncate">{char.name}</p>
                                <p className={`text-[10px] font-bold uppercase tracking-tighter ${selectedCharId === char.id ? 'text-white/70' : 'text-theme-text-muted'}`}>
                                    {char.role || 'Secondary'}
                                </p>
                            </div>
                            <ChevronRight size={14} className={`transition-opacity ${selectedCharId === char.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                        </button>
                    ))}
                </div>

                <div className="p-4 border-t border-theme-border/40 bg-white/20">
                    <button
                        onClick={handleAutoDetect}
                        disabled={autoDetecting}
                        className="w-full py-3 rounded-xl bg-theme-accent/10 text-theme-accent font-bold text-xs uppercase tracking-widest hover:bg-theme-accent hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <Sparkles size={14} className={autoDetecting ? 'animate-spin' : ''} />
                        {autoDetecting ? 'Analyzing Story...' : 'Auto-Detect Extras'}
                    </button>
                </div>
            </div>

            {/* Main Content: Chronicles & Interactions */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-linear-to-br from-transparent to-white/30">
                <AnimatePresence mode="wait">
                    {selectedChar ? (
                        <motion.div
                            key={selectedChar.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="max-w-4xl mx-auto space-y-10"
                        >
                            <header className="flex items-end gap-8 pb-10 border-b border-theme-border/40 relative">
                                <div
                                    className="w-32 h-32 rounded-4xl flex items-center justify-center text-5xl font-bold shadow-2xl relative z-10"
                                    style={{ backgroundColor: selectedChar.color || '#3b82f6', color: '#fff' }}
                                >
                                    {selectedChar.name.charAt(0)}
                                    <div className="absolute inset-0 rounded-4xl bg-linear-to-tr from-black/20 to-transparent" />
                                </div>
                                <div className="flex-1 space-y-3 pb-2">
                                    <div className="flex items-center gap-3">
                                        <h1 className="text-5xl font-serif text-theme-text font-medium tracking-tight">{selectedChar.name}</h1>
                                        <span className="px-3 py-1 rounded-full bg-theme-accent/10 text-theme-accent text-[11px] font-bold uppercase tracking-widest">{selectedChar.role || 'Character'}</span>
                                    </div>
                                    <p className="text-theme-text-muted text-lg font-medium leading-relaxed max-w-2xl">{selectedChar.description || 'No description available.'}</p>
                                    <div className="flex items-center gap-6 pt-2">
                                        <div className="flex items-center gap-2 text-theme-text-muted">
                                            <div className="p-1.5 rounded-lg bg-white shadow-sm"><MessageCircle size={16} /></div>
                                            <div className="flex flex-col">
                                                <span className="text-base font-bold text-theme-text leading-tight">{chronicles.length}</span>
                                                <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Dialogues</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 text-theme-text-muted">
                                            <div className="p-1.5 rounded-lg bg-white shadow-sm"><Activity size={16} /></div>
                                            <div className="flex flex-col">
                                                <span className="text-base font-bold text-theme-text leading-tight">{interactions.length}</span>
                                                <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Interactions</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                {/* Dialogues Section */}
                                <section className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-theme-text-muted flex items-center gap-2">
                                            <MessageCircle size={16} className="text-theme-accent" /> Word Matrix
                                        </h3>
                                    </div>
                                    <div className="space-y-4">
                                        {chronicles.length > 0 ? chronicles.map(log => (
                                            <div key={log.id} className="p-5 rounded-3xl bg-white/80 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-white space-y-3 group hover:shadow-lg transition-all duration-300">
                                                <p className="text-sm leading-relaxed text-theme-text font-medium italic">"{log.content}"</p>
                                                <div className="flex items-center justify-between pt-2 border-t border-theme-border/10">
                                                    <span className="text-[10px] font-bold text-theme-accent/70 uppercase tracking-widest">{log.chapter_title}</span>
                                                    <BookOpen size={12} className="text-theme-text-muted/40" />
                                                </div>
                                            </div>
                                        )) : (
                                            <div className="p-12 text-center text-theme-text-muted border-2 border-dashed border-theme-border/20 rounded-4xl bg-white/40">
                                                <MessageCircle className="mx-auto mb-4 opacity-10" size={40} />
                                                <p className="italic text-sm font-medium">No recorded spoken lines in this narrative arc.</p>
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {/* Interactions Section */}
                                <section className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-theme-text-muted flex items-center gap-2">
                                            <Activity size={16} className="text-rose-500" /> Interaction Thread
                                        </h3>
                                    </div>
                                    <div className="space-y-4">
                                        {interactions.length > 0 ? interactions.map(node => (
                                            <div key={node.id} className="p-5 rounded-3xl bg-theme-accent/5 border border-theme-accent/10 space-y-4 hover:bg-theme-accent/10 transition-all duration-300">
                                                <div className="flex items-center gap-2">
                                                    <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase bg-white border border-theme-accent/20 text-theme-accent">{node.type}</span>
                                                    <div className="h-px flex-1 bg-theme-accent/10" />
                                                </div>
                                                <p className="text-[13px] leading-relaxed text-theme-text/80 font-medium">
                                                    {node.data?.content?.substring(0, 180)}
                                                    {node.data?.content?.length > 180 && '...'}
                                                </p>
                                            </div>
                                        )) : (
                                            <div className="p-12 text-center text-theme-text-muted border-2 border-dashed border-theme-border/20 rounded-4xl bg-white/40">
                                                <Activity className="mx-auto mb-4 opacity-10" size={40} />
                                                <p className="italic text-sm font-medium">No significant secondary interactions identified.</p>
                                            </div>
                                        )}
                                    </div>
                                </section>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="h-full flex flex-col items-center justify-center text-center space-y-8"
                        >
                            <div className="relative">
                                <div className="absolute inset-0 bg-theme-accent/20 blur-3xl rounded-full" />
                                <div className="relative w-32 h-32 rounded-[3.5rem] bg-white shadow-2xl flex items-center justify-center text-theme-accent border border-theme-accent/10">
                                    <Users size={56} strokeWidth={1.5} />
                                </div>
                            </div>
                            <div className="max-w-md space-y-3">
                                <h3 className="text-2xl font-black text-theme-text tracking-tight uppercase">Character Chronicles</h3>
                                <p className="text-theme-text-muted text-sm leading-relaxed font-medium">Select a cast member from the Story Cast to unlock their personal narrative timeline, dialogue matrices, and mapped interactions.</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Auto-Detection Results Placeholder Modal/Overlay could go here */}
            <AnimatePresence>
                {detectionResults && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-100 bg-black/40 backdrop-blur-md flex items-center justify-center p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            className="bg-white rounded-4xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] border border-white"
                        >
                            <div className="p-6 border-b border-theme-border flex items-center justify-between bg-theme-accent/5">
                                <div className="flex items-center gap-3 text-theme-accent">
                                    <Sparkles size={24} />
                                    <h3 className="text-lg font-black uppercase tracking-widest">Discovered Extras</h3>
                                </div>
                                <button onClick={() => setDetectionResults(null)} className="p-2 hover:bg-white rounded-full transition-colors text-theme-text-muted">
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-theme-text">
                                <p className="text-sm font-medium opacity-70">The AI analyzed your story and found characters that aren't in your official cast yet. Would you like to add them?</p>
                                <div className="space-y-4">
                                    {detectionResults.map((char, idx) => (
                                        <div key={idx} className="p-5 rounded-3xl bg-gray-50 border border-theme-border/50 flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-xl font-bold text-theme-accent border border-theme-accent/10 shrink-0">
                                                {char.name?.charAt(0)}
                                            </div>
                                            <div className="flex-1 space-y-1">
                                                <h4 className="font-bold text-base">{char.name}</h4>
                                                <p className="text-xs font-serif italic opacity-70">"{char.description}"</p>
                                            </div>
                                            <button
                                                onClick={() => handleAddCharacter(char)}
                                                className="px-4 py-2 rounded-xl bg-theme-accent text-white text-[10px] font-black uppercase tracking-wider hover:bg-theme-accent/90 transition-all shadow-lg shadow-theme-accent/20"
                                            >
                                                Add to Cast
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="p-6 bg-gray-50 border-t border-theme-border flex justify-end gap-3">
                                <button onClick={() => setDetectionResults(null)} className="px-6 py-2.5 rounded-xl border border-theme-border font-bold text-xs uppercase tracking-widest hover:bg-white transition-all">Dismiss</button>
                                <button
                                    onClick={handleAddAll}
                                    className="px-6 py-2.5 rounded-xl bg-theme-accent text-white font-bold text-xs uppercase tracking-widest hover:bg-theme-accent/90 transition-all"
                                >
                                    Add All Discovered
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CharacterChronicles;
