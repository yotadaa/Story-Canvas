import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Type, Maximize2 } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomSelect from '../ui/CustomSelect';

const BubbleSettingsModal = () => {
    const {
        bubbleSettingsOpen,
        activeBubbleId,
        closeBubbleSettings,
        nodes,
        updateNodeData,
        project
    } = useStore();

    if (!bubbleSettingsOpen || !activeBubbleId) return null;

    const activeNode = nodes.find(n => n.id === activeBubbleId);
    if (!activeNode) return null;

    const defaultFontSize = project?.default_font_size || 14;
    const defaultFontFamily = project?.default_font_family || 'Inter';

    const fontOptions = [
        { value: 'Inter', label: 'Inter' },
        { value: 'Roboto', label: 'Roboto' },
        { value: 'Merriweather', label: 'Merriweather' },
        { value: 'Playfair Display', label: 'Playfair' },
        { value: 'Fira Code', label: 'Fira Code' },
    ];

    const sizeOptions = [12, 14, 16, 18, 20, 24].map(s => ({ value: s, label: `${s}px` }));

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={closeBubbleSettings}
                    className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-sm bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-white"
                >
                    <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500">
                                <Type size={20} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 leading-none">Bubble Settings</h3>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Appearance & Font</p>
                            </div>
                        </div>
                        <button
                            onClick={closeBubbleSettings}
                            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-50 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="p-6 space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                                <Type size={10} />
                                Font Family
                            </label>
                            <CustomSelect
                                value={activeNode.data.font_family || defaultFontFamily}
                                onChange={(e) => updateNodeData(activeBubbleId, { font_family: e.target.value })}
                                options={fontOptions}
                                className="bg-white border-2 border-blue-600 shadow-sm rounded-xl py-3 px-4"
                                labelStyle={{ fontSize: '13px', fontWeight: 'bold' }}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                                <Maximize2 size={10} />
                                Font Size
                            </label>
                            <CustomSelect
                                value={activeNode.data.font_size || defaultFontSize}
                                onChange={(e) => updateNodeData(activeBubbleId, { font_size: parseInt(e.target.value) })}
                                options={sizeOptions}
                                className="bg-white border-2 border-blue-600 shadow-sm rounded-xl py-3 px-4"
                                labelStyle={{ fontSize: '13px', fontWeight: 'bold' }}
                            />
                        </div>
                    </div>

                    <div className="px-6 py-4 bg-gray-50 flex justify-end rounded-b-[2rem]">
                        <button
                            onClick={closeBubbleSettings}
                            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-blue-100"
                        >
                            Done
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default BubbleSettingsModal;
