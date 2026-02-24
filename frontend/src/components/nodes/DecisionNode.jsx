import React, { memo } from 'react';
import { Handle, Position, useReactFlow, NodeResizer } from 'reactflow';
import { GitBranch, Plus, Settings2 } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomSelect from '../ui/CustomSelect';
import CustomInput from '../ui/CustomInput';
import CustomTextArea from '../ui/CustomTextArea';
import { NODE_TYPES } from '../../constants/nodeTypes';

const DecisionNode = ({ id, data, selected }) => {
    const updateNodeData = useStore(state => state.updateNodeData);
    const openBubbleSettings = useStore(state => state.openBubbleSettings);
    const removeNode = useStore(state => state.removeNode);
    const project = useStore(state => state.project);
    const { getNodes } = useReactFlow();

    const defaultFontSize = project?.default_font_size || 14;
    const defaultFontFamily = project?.default_font_family || 'Inter';

    const onChange = (evt) => {
        updateNodeData(id, { content: evt.target.value });
    };

    const currentType = NODE_TYPES.find((t) => t.value === (data.type || 'decision')) || NODE_TYPES[6];

    const onTypeChange = (evt) => {
        const newType = evt.target.value;
        updateNodeData(id, { type: newType, label: newType.charAt(0).toUpperCase() + newType.slice(1) });
    };

    const onDelete = () => {
        removeNode(id);
    };

    const onAddFollowUp = () => {
        const nodes = getNodes();
        const currentNode = nodes.find(n => n.id === id);
        if (!currentNode) return;

        const newNodeData = {
            type: 'decision',
            position: { x: currentNode.position.x, y: currentNode.position.y + 150 },
            width: currentNode.width || 280,
            height: currentNode.height || 120,
            data: { label: 'Decision', content: '', chapter_id: data.chapter_id }
        };
        useStore.getState().addNode(useStore.getState().currentProjectId, newNodeData).then(newNode => {
            if (newNode) {
                useStore.getState().addEdge(useStore.getState().currentProjectId, { source: id, target: newNode.id });
            }
        });
    };

    return (
        <div
            style={{ width: '100%', minWidth: '200px', minHeight: '120px' }}
            className={`bg-theme-node backdrop-blur-theme-glass transition-all rounded-2xl theme-node group flex flex-col border-l-4 border
                ${selected ? 'shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-amber-400 z-50 border-l-amber-500' : 'shadow-[0_4px_20px_rgb(0,0,0,0.06)] border-white/50 border-l-amber-300'}
            `}
        >
            <NodeResizer
                minWidth={200}
                minHeight={120}
                isVisible={selected}
                lineClassName="border-amber-400"
                handleClassName="h-3 w-3 bg-white border-2 border-amber-400 rounded-full"
                onResizeEnd={(evt, params) => {
                    updateNodeData(id, { width: params.width, height: params.height });
                }}
            />

            <Handle type="target" position={Position.Top} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />

            <div className="px-4 py-3 border-b border-gray-100/50 relative flex items-center justify-between">
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button onClick={onDelete} className="w-3 h-3 rounded-full bg-red-400 hover:bg-red-500 shadow-sm border border-red-500/20" />
                </div>

                <div className="flex-1 flex items-center justify-center gap-1 relative z-20 text-amber-600">
                    <GitBranch size={10} className="shrink-0" />
                    <CustomSelect
                        value={data.type || 'decision'}
                        onChange={onTypeChange}
                        options={NODE_TYPES}
                        className="text-center max-w-[120px]"
                        labelStyle={{ color: currentType.color, fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.04em' }}
                    />
                </div>
                <div className="flex gap-1 items-center">
                    <button onClick={() => openBubbleSettings(id)} className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity" title="Bubble Settings">
                        <Settings2 size={12} />
                    </button>
                    <div className="w-4"></div>
                </div>
            </div>

            <div className="p-4 flex flex-col">
                <CustomInput
                    value={data.label || ''}
                    onChange={(e) => updateNodeData(id, { label: e.target.value })}
                    className="w-full font-bold text-gray-800 mb-2 placeholder-gray-300"
                    placeholder="Decision Title..."
                />
                <CustomTextArea
                    autoResize
                    style={{
                        fontSize: `${data.font_size || defaultFontSize}px`,
                        fontFamily: data.font_family || defaultFontFamily
                    }}
                    className="w-full text-gray-700 font-medium placeholder-gray-300 leading-relaxed"
                    value={data.content || ''}
                    onChange={onChange}
                    placeholder="What choice is made?..."
                />
            </div>

            <button onClick={onAddFollowUp} className="absolute -bottom-3 right-1/2 translate-x-1/2 bg-white border border-gray-200 text-gray-400 hover:text-blue-500 hover:border-blue-200 shadow-sm rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all z-10">
                <Plus size={14} />
            </button>

            <Handle type="source" position={Position.Bottom} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />
        </div>
    );
};

export default memo(DecisionNode);
