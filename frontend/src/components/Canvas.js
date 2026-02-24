import React, { useCallback } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    addEdge,
    applyNodeChanges,
    applyEdgeChanges,
} from 'reactflow';
import useStore from '../store/useStore';
import NarrationNode from './nodes/NarrationNode';
import DialogueNode from './nodes/DialogueNode';
import ActionNode from './nodes/ActionNode';

// Map our custom node types
const nodeTypes = {
    narration: NarrationNode,
    dialogue: DialogueNode,
    action: ActionNode,
};

const Canvas = () => {
    const { nodes, edges, onNodesChange, onEdgesChange, setNodes, setEdges } = useStore();

    const handleNodesChange = useCallback(
        (changes) => onNodesChange(applyNodeChanges(changes, nodes)),
        [nodes, onNodesChange]
    );

    const handleEdgesChange = useCallback(
        (changes) => onEdgesChange(applyEdgeChanges(changes, edges)),
        [edges, onEdgesChange]
    );

    const handleConnect = useCallback(
        (connection) => setEdges((eds) => addEdge(connection, eds)),
        [setEdges]
    );

    return (
        <div className="w-full h-full">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={handleNodesChange}
                onEdgesChange={handleEdgesChange}
                onConnect={handleConnect}
                nodeTypes={nodeTypes}
                fitView
            >
                <Background gap={12} size={1} />
                <Controls />
                <MiniMap />
            </ReactFlow>
        </div>
    );
};

export default Canvas;
