import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { Trash2, Settings2, Image as ImageIcon } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomInput from '../ui/CustomInput';

const ImageNode = ({ id, data, selected }) => {
    const updateNodeData = useStore(state => state.updateNodeData);
    const removeNode = useStore(state => state.removeNode);
    const openBubbleSettings = useStore(state => state.openBubbleSettings);

    const onDelete = (e) => {
        e.stopPropagation();
        removeNode(id);
    };

    return (
        <div
            style={{ width: data.width || 320, minWidth: '200px' }}
            className={`bg-theme-node backdrop-blur-theme-glass transition-all rounded-2xl theme-node group relative flex flex-col border overflow-hidden
                ${selected ? 'shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-theme-accent z-50' : 'shadow-[0_4px_20px_rgb(0,0,0,0.06)] border-white/20'}
            `}
        >
            <Handle type="target" position={Position.Top} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />

            <div className="relative group/img overflow-hidden bg-black/5">
                {data.content ? (
                    <img
                        src={data.content}
                        alt={data.label || 'Story Image'}
                        className="w-full h-auto object-cover max-h-100 pointer-events-none"
                    />
                ) : (
                    <div className="flex items-center justify-center p-12 text-theme-text-muted">
                        <ImageIcon size={48} className="opacity-20" />
                    </div>
                )}

                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={() => openBubbleSettings(id)}
                        className="p-1.5 rounded-full bg-white/80 backdrop-blur-sm shadow-sm border border-white/40 text-gray-500 hover:text-theme-accent"
                        title="Bubble Settings"
                    >
                        <Settings2 size={14} />
                    </button>
                    <button
                        onClick={onDelete}
                        className="p-1.5 rounded-full bg-white/80 backdrop-blur-sm shadow-sm border border-white/40 text-gray-500 hover:text-red-500"
                        title="Delete Node"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>

            <div className="p-3 bg-white/10 backdrop-blur-md border-t border-white/20">
                <CustomInput
                    value={data.label || ''}
                    onChange={(e) => updateNodeData(id, { label: e.target.value })}
                    className="w-full font-serif italic text-sm text-theme-text placeholder-theme-text-muted/50 bg-transparent text-center"
                    placeholder="Add a caption..."
                />
            </div>

            <Handle type="source" position={Position.Bottom} className="w-2.5 h-2.5 bg-gray-300 border-2 border-white" />
        </div>
    );
};

export default memo(ImageNode);
