import React, { memo } from 'react';
import { Handle, Position, useReactFlow, NodeResizer } from 'reactflow';
import { Plus, Sparkles, Settings2 } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomSelect from '../ui/CustomSelect';
import CustomInput from '../ui/CustomInput';
import CustomTextArea from '../ui/CustomTextArea';

const NarrationNode = ({ id, data, selected }) => {
    const updateNodeData = useStore(state => state.updateNodeData);
    const openAIModal = useStore(state => state.openAIModal);
    const openBubbleSettings = useStore(state => state.openBubbleSettings);
    const removeNode = useStore(state => state.removeNode);
    const project = useStore(state => state.project);
    const { getNodes } = useReactFlow();

    const defaultFontSize = project?.default_font_size || 14;
    const defaultFontFamily = project?.default_font_family || 'Inter';

    const onChange = (evt) => {
        updateNodeData(id, { content: evt.target.value });
    };

    const onDelete = () => {
        removeNode(id);
    };

    const nodeTypes = [
        { value: 'narration', label: 'Narration', color: '#3B82F6' },
        { value: 'dialogue', label: 'Dialogue', color: '#D946EF' },
        { value: 'action', label: 'Action', color: '#F43F5E' },
        { value: 'place', label: 'Place', color: '#10B981' },
        { value: 'character', label: 'Character', color: '#6366F1' },
        { value: 'emotion', label: 'Emotion', color: '#F97316' },
        { value: 'decision', label: 'Decision', color: '#F59E0B' },
    ];

    const currentType = nodeTypes.find(t => t.value === (data.type || 'narration')) || nodeTypes[0];

    const onTypeChange = (evt) => {
        const newType = evt.target.value;
        updateNodeData(id, { type: newType, label: newType.charAt(0).toUpperCase() + newType.slice(1) });
    };

    const onAddFollowUp = () => {
        const nodes = getNodes();
        const currentNode = nodes.find(n => n.id === id);
        if (!currentNode) return;

        const newNodeData = {
            type: 'narration',
            position: { x: currentNode.position.x, y: currentNode.position.y + 200 },
            width: currentNode.width || 280,
            height: currentNode.height || 150,
            data: { label: 'Narration', content: '', chapter_id: data.chapter_id }
        };
        useStore.getState().addNode(useStore.getState().currentProjectId, newNodeData).then(newNode => {
            if (newNode) {
                useStore.getState().addEdge(useStore.getState().currentProjectId, { source: id, target: newNode.id });
            }
        });
    };

    return (
        <div
            style={{ width: '100%', minWidth: '200px', minHeight: '150px' }}
            className={`bg-theme-node backdrop-blur-theme-glass transition-all rounded-2xl theme-node group relative flex flex-col border-2
                ${selected ? 'shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-theme-accent z-50' : 'shadow-[0_4px_20px_rgb(0,0,0,0.06)] border-white/20'}
            `}
        >
            <NodeResizer
                minWidth={200}
                minHeight={150}
                isVisible={selected}
                lineClassName="border-theme-accent"
                handleClassName="h-3 w-3 bg-white border-2 border-theme-accent rounded-full"
                onResizeEnd={(evt, params) => {
                    updateNodeData(id, { width: params.width, height: params.height });
                }}
            />

            <Handle type="target" position={Position.Top} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />

            <div className="px-4 py-3 border-b border-gray-100/50 relative flex items-center justify-between">
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button onClick={onDelete} className="w-3 h-3 rounded-full bg-red-400 hover:bg-red-500 shadow-sm border border-red-500/20" />
                </div>

                <div className="flex flex-col items-center flex-1 mx-2 relative z-20">
                    <CustomSelect
                        value={data.type || 'narration'}
                        onChange={onTypeChange}
                        options={nodeTypes}
                        className="text-center"
                        labelStyle={{ color: currentType.color, fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    />
                </div>

                <div className="flex gap-1 items-center">
                    <button onClick={() => openBubbleSettings(id)} className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity" title="Bubble Settings">
                        <Settings2 size={12} />
                    </button>
                    <button onClick={() => openAIModal(id, 'enhance')} className="text-purple-400 hover:text-purple-600 bg-purple-50 hover:bg-purple-100 rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity" title="AI Magic Rewrite">
                        <Sparkles size={12} />
                    </button>
                </div>
            </div>

            <div className="p-4 flex flex-col">
                <CustomInput
                    value={data.label || ''}
                    onChange={(e) => updateNodeData(id, { label: e.target.value })}
                    className="w-full font-bold text-theme-text mb-2 placeholder-theme-text-muted/50 bg-transparent"
                    placeholder="Title..."
                />
                <CustomTextArea
                    autoResize
                    style={{
                        fontSize: `${data.font_size || defaultFontSize}px`,
                        fontFamily: data.font_family || defaultFontFamily
                    }}
                    className="w-full text-theme-text-muted hover:text-theme-text leading-relaxed font-medium placeholder-theme-text-muted/50 bg-transparent focus:outline-none resize-none"
                    value={data.content || ''}
                    onChange={onChange}
                    placeholder="Start writing..."
                />
            </div>

            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all z-10">
                <button onClick={onAddFollowUp} className="bg-white border border-gray-200 text-gray-400 hover:text-blue-500 hover:border-blue-200 shadow-sm rounded-full p-1" title="Add Next Node">
                    <Plus size={14} />
                </button>
                <button onClick={() => openAIModal(id, 'suggest')} className="bg-white border border-purple-200 text-purple-400 hover:text-purple-600 hover:bg-purple-50 shadow-sm rounded-full p-1" title="AI Suggest Next">
                    <Sparkles size={14} />
                </button>
            </div>

            <Handle type="source" position={Position.Bottom} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />
        </div>
    );
};

export default memo(NarrationNode);
