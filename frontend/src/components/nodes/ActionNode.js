import React from 'react';
import { Handle, Position } from 'reactflow';

const ActionNode = ({ data }) => {
    return (
        <div className="bg-white px-4 py-3 rounded-lg shadow-md border-t-4 border-red-500 w-64">
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-red-500" />
            <div className="font-bold text-sm text-red-700 mb-2">
                {data.label || 'Action'}
            </div>
            <div className="text-sm text-gray-700 font-medium">
                {data.content || 'Action sequence...'}
            </div>
            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-red-500" />
        </div>
    );
};

export default ActionNode;
