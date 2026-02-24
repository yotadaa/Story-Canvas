import React, { useCallback } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    Panel,
    addEdge,
    applyNodeChanges,
    applyEdgeChanges,
} from 'reactflow';
import useStore from '../store/useStore';
import NarrationNode from './nodes/NarrationNode';
import DialogueNode from './nodes/DialogueNode';
import ActionNode from './nodes/ActionNode';
import PlaceNode from './nodes/PlaceNode';
import CharacterNode from './nodes/CharacterNode';
import EmotionNode from './nodes/EmotionNode';
import DecisionNode from './nodes/DecisionNode';
import { motion } from 'framer-motion';

// Map our custom node types
const nodeTypes = {
    narration: NarrationNode,
    dialogue: DialogueNode,
    action: ActionNode,
    place: PlaceNode,
    character: CharacterNode,
    emotion: EmotionNode,
    decision: DecisionNode,
};

const Canvas = () => {
    const { nodes, edges, onNodesChange, onEdgesChange, setEdges, addNode } = useStore();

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

    const handleAddNode = (type) => {
        const newNode = {
            id: `node_${Date.now()}`,
            type,
            position: { x: window.innerWidth / 2 - 100 + (Math.random() * 50), y: window.innerHeight / 2 - 100 + (Math.random() * 50) },
            data: { label: type.charAt(0).toUpperCase() + type.slice(1), content: '' }
        };
        addNode(newNode);
    };

    const bubbleTypes = [
        { type: 'narration', label: 'Narration', color: 'blue' },
        { type: 'dialogue', label: 'Dialogue', color: 'fuchsia' },
        { type: 'action', label: 'Action', color: 'rose' },
        { type: 'place', label: 'Place', color: 'emerald' },
        { type: 'character', label: 'Character', color: 'indigo' },
        { type: 'emotion', label: 'Emotion', color: 'orange' },
        { type: 'decision', label: 'Decision', color: 'amber' },
    ];

    return (
        <div className="w-full h-full bg-gray-50/50">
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

                <Panel position="bottom-center" className="mb-6">
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="bg-white/70 backdrop-blur-xl px-4 py-3 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/40 flex gap-2 items-center overflow-x-auto max-w-full"
                    >
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mr-2">Add</span>
                        {bubbleTypes.map(t => (
                            <button
                                key={t.type}
                                onClick={() => handleAddNode(t.type)}
                                className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors hover:bg-white/80 text-gray-700 whitespace-nowrap shadow-sm border border-gray-100/50"
                            >
                                {t.label}
                            </button>
                        ))}
                    </motion.div>
                </Panel>
            </ReactFlow>
        </div>
    );
};

export default Canvas;
