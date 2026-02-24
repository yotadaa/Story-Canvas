import React from 'react';
import { Handle, Position } from 'reactflow';

const NarrationNode = ({ data }) => {
    return (
        <div className="bg-white px-4 py-3 rounded shadow-md border-t-4 border-blue-500 w-64">
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-blue-500" />
            <div className="font-bold text-sm text-gray-800 mb-2 truncate">
                {data.label || 'Narration'}
            </div>
            <div className="text-xs text-gray-600 line-clamp-4">
                {data.content || 'Start writing...'}
            </div>
            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-blue-500" />
        </div>
    );
};

export default NarrationNode;
