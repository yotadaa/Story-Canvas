import React, { memo } from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import { motion } from 'framer-motion';
import { X, UserCheck, Plus } from 'lucide-react';
import useStore from '../../store/useStore';

const CharacterNode = ({ id, data, selected }) => {
    const updateNodeData = useStore(state => state.updateNodeData);
    const { setNodes, setEdges, getNodes } = useReactFlow();

    const onChange = (evt) => {
        updateNodeData(id, { content: evt.target.value });
    };

    const onDelete = () => {
        setNodes((nodes) => nodes.filter(n => n.id !== id));
        setEdges((edges) => edges.filter(e => e.source !== id && e.target !== id));
    };

    const onAddFollowUp = () => {
        const nodes = getNodes();
        const currentNode = nodes.find(n => n.id === id);
        if (!currentNode) return;

        const newId = `node_${Date.now()}`;
        const newNode = {
            id: newId,
            type: 'character',
            position: { x: currentNode.position.x, y: currentNode.position.y + 150 },
            data: { label: 'Character Intro', content: '' }
        };
        const newEdge = {
            id: `edge_${id}_${newId}`,
            source: id,
            target: newId,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#9CA3AF', strokeWidth: 2 }
        };

        setNodes(nds => [...nds, newNode]);
        setEdges(eds => [...eds, newEdge]);
    };

    const onLabelChange = (evt) => {
        updateNodeData(id, { label: evt.target.value });
    };

    return (
        <motion.div
            whileHover={{ y: -2 }}
            className={`bg-white/95 backdrop-blur-md px-5 py-4 w-72 transition-all rounded-2xl group
                ${selected ? 'shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-indigo-400/60 ring-2 ring-indigo-50' : 'shadow-[0_4px_20px_rgb(0,0,0,0.06)] border border-gray-100'}
            `}
        >
            <Handle type="target" position={Position.Top} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />

            <div className="flex items-center justify-between mb-3 border-b border-gray-100/50 pb-2 relative">
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 w-12">
                    <button onClick={onDelete} className="w-2.5 h-2.5 rounded-full bg-red-400 hover:bg-red-500 shadow-sm border border-red-500/20" title="Close" />
                    <button className="w-2.5 h-2.5 rounded-full bg-yellow-400 hover:bg-yellow-500 shadow-sm border border-yellow-500/20" title="Minimize" />
                    <button className="w-2.5 h-2.5 rounded-full bg-green-400 hover:bg-green-500 shadow-sm border border-green-500/20" title="Expand" />
                </div>
                <div className="absolute left-0 right-0 flex justify-center items-center gap-1 pointer-events-none text-indigo-600">
                    <UserCheck size={10} />
                    <input
                        type="text"
                        value={data.label !== undefined ? data.label : 'Character'}
                        onChange={onLabelChange}
                        className="font-semibold text-[10px] uppercase tracking-wider bg-transparent border-none text-center focus:ring-0 p-0 w-24 pointer-events-auto nodrag"
                    />
                </div>
                <div className="w-12"></div>
            </div>

            <textarea
                className="w-full text-sm text-gray-700 leading-relaxed font-medium bg-transparent border-none resize-none focus:ring-0 focus:outline-none placeholder-gray-300 overflow-hidden nodrag"
                value={data.content || ''}
                onChange={onChange}
                placeholder="Introduce a character..."
                rows={3}
            />

            <button onClick={onAddFollowUp} className="absolute -bottom-3 right-1/2 translate-x-1/2 bg-white border border-gray-200 text-gray-400 hover:text-blue-500 hover:border-blue-200 shadow-sm rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all z-10">
                <Plus size={14} />
            </button>

            <Handle type="source" position={Position.Bottom} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />
        </motion.div>
    );
};

export default memo(CharacterNode);
