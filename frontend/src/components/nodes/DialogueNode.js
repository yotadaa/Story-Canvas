import React from 'react';
import { Handle, Position } from 'reactflow';

const DialogueNode = ({ data }) => {
    return (
        <div className="bg-white px-4 py-3 rounded-lg shadow-md border-t-4 border-purple-500 w-64">
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-purple-500" />
            <div className="font-bold text-sm text-purple-700 mb-1 flex justify-between items-center">
                <span>{data.label || 'Dialogue'}</span>
            </div>
            <div className="text-xs text-gray-800 italic bg-gray-50 p-2 rounded mb-2">
                "{data.content || 'Character speaks here...'}"
            </div>
            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-purple-500" />
        </div>
    );
};

export default DialogueNode;
