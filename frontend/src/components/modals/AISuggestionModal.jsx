import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X, Check, Loader2, ArrowRight } from 'lucide-react';
import useStore from '../../store/useStore';

const AISuggestionModal = () => {
    const {
        aiModalOpen, aiMode, aiResults, aiLoading,
        closeAIModal, runAIQuery, applyAIResult
    } = useStore();

    useEffect(() => {
        if (aiModalOpen && !aiResults && !aiLoading) {
            runAIQuery();
        }
    }, [aiModalOpen, aiResults, aiLoading, runAIQuery]);

    if (!aiModalOpen) return null;

    const title = aiMode === 'enhance' ? 'AI Magic Rewrite' : 'AI Story Suggestions';
    const description = aiMode === 'enhance'
        ? 'Refining your prose, fixing grammar, and improving flow.'
        : 'Generating ideas for what could happen next based on story context...';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
                onClick={closeAIModal}
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white/90 backdrop-blur-2xl rounded-3xl p-8 w-full max-w-xl relative z-10 shadow-[0_24px_60px_rgb(0,0,0,0.15)] border border-white/60 flex flex-col"
            >
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center border border-purple-200 shadow-sm">
                            <Sparkles size={20} className="text-purple-600" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-800 tracking-tight">{title}</h3>
                            <p className="text-xs text-gray-500 font-medium">{description}</p>
                        </div>
                    </div>
                    <button onClick={closeAIModal} className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors">
                        <X size={16} />
                    </button>
                </div>

                <div className="min-h-37.5 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2 flex flex-col">
                    {aiLoading ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-purple-600 gap-3 py-10">
                            <Loader2 size={32} className="animate-spin" />
                            <p className="text-sm font-medium animate-pulse">Working magic...</p>
                        </div>
                    ) : aiResults ? (
                        <div className="space-y-4">
                            {aiMode === 'enhance' ? (
                                <div className="bg-white/50 border border-purple-100 rounded-xl p-4 shadow-sm text-sm text-gray-700 leading-relaxed">
                                    {aiResults.enhanced}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {aiResults.options.map((opt, idx) => (
                                        <div key={idx} className="bg-white/50 border border-purple-100 rounded-xl p-4 shadow-sm hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex gap-4 items-start group cursor-pointer" onClick={() => applyAIResult(opt)}>
                                            <span className="shrink-0 w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold">{idx + 1}</span>
                                            <p className="text-sm text-gray-700 leading-relaxed flex-1 mt-0.5">{opt}</p>
                                            <div className="opacity-0 group-hover:opacity-100 text-purple-600 mt-0.5 transition-opacity">
                                                <ArrowRight size={16} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : null}
                </div>

                {aiMode === 'enhance' && !aiLoading && aiResults && (
                    <div className="pt-6 border-t border-gray-100 mt-6 flex justify-end gap-3 shrink-0">
                        <button onClick={closeAIModal} className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
                            Keep Original
                        </button>
                        <button onClick={() => applyAIResult(aiResults.enhanced)} className="px-5 py-2.5 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-sm transition-colors flex items-center gap-2">
                            <Check size={16} /> Apply Magic
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default AISuggestionModal;
