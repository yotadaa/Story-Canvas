import React, { memo } from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import { motion } from 'framer-motion';
import { X, User } from 'lucide-react';
import useStore from '../../store/useStore';

const DialogueNode = ({ id, data, selected }) => {
    const updateNodeData = useStore(state => state.updateNodeData);
    const { setNodes, setEdges } = useReactFlow();

    const onChange = (evt) => {
        updateNodeData(id, { content: evt.target.value });
    };

    const onCharacterChange = (evt) => {
        // Find the selected character name to store alongside ID, or just store ID
        // For simplicity in Canvas, we'll store just the ID, and the select box will handle the display name mapping automatically via value={id}
        updateNodeData(id, { character: evt.target.value });
    };

    const onDelete = () => {
        setNodes((nodes) => nodes.filter(n => n.id !== id));
        setEdges((edges) => edges.filter(e => e.source !== id && e.target !== id));
    };

    const onLabelChange = (evt) => {
        updateNodeData(id, { label: evt.target.value });
    };

    return (
        <motion.div
            whileHover={{ y: -2 }}
            className={`bg-white/95 backdrop-blur-md px-5 py-4 w-72 transition-all rounded-2xl group
                ${selected ? 'shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-fuchsia-400/60 ring-2 ring-fuchsia-50' : 'shadow-[0_4px_20px_rgb(0,0,0,0.06)] border border-gray-100'}
            `}
        >
            <Handle type="target" position={Position.Top} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />

            <div className="flex items-center justify-between mb-3 border-b border-gray-100/50 pb-2 relative">
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 w-12">
                    <button onClick={onDelete} className="w-2.5 h-2.5 rounded-full bg-red-400 hover:bg-red-500 shadow-sm border border-red-500/20" title="Close" />
                    <button className="w-2.5 h-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 shadow-sm border border-yellow-500/20" title="Minimize" />
                    <button className="w-2.5 h-2.5 rounded-full bg-green-400 hover:bg-green-500 shadow-sm border border-green-500/20" title="Expand" />
                </div>
                <div className="absolute left-0 right-0 flex justify-center pointer-events-none">
                    <input
                        type="text"
                        value={data.label !== undefined ? data.label : 'Dialogue'}
                        onChange={onLabelChange}
                        className="font-semibold text-[10px] uppercase tracking-wider text-fuchsia-600 bg-transparent border-none text-center focus:ring-0 p-0 w-32 pointer-events-auto nodrag"
                    />
                </div>
                <div className="w-12"></div>
            </div>

            <div className="mb-2 flex items-center bg-gray-50 border border-gray-100 rounded-lg px-2 py-1 text-xs relative group/select">
                <User size={12} className="text-gray-400 mr-2 shrink-0" />
                <select
                    className="bg-transparent border-none outline-none w-full text-gray-700 font-medium focus:ring-0 p-0 nodrag appearance-none cursor-pointer"
                    value={data.character || ''}
                    onChange={onCharacterChange}
                >
                    <option value="" disabled className="text-gray-300">Select Character...</option>
                    {useStore(state => state.characters).map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
                <div className="pointer-events-none absolute right-2 flex items-center opacity-50 group-hover/select:opacity-100 transition-opacity">
                    <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
            </div>

            <div className="bg-fuchsia-50/50 p-2 rounded-xl border border-fuchsia-100/50">
                <textarea
                    className="w-full text-sm text-gray-800 bg-transparent border-none resize-none focus:ring-0 focus:outline-none placeholder-fuchsia-300/60 leading-relaxed font-medium overflow-hidden nodrag"
                    value={data.content || ''}
                    onChange={onChange}
                    placeholder="Character speaks here..."
                    rows={3}
                />
            </div>

            <Handle type="source" position={Position.Bottom} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />
        </motion.div>
    );
};

export default memo(DialogueNode);
