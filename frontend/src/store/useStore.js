import { create } from 'zustand';

// Initial dummy data to verify the setup
const initialNodes = [
    {
        id: '1',
        type: 'narration',
        position: { x: 250, y: 100 },
        data: { label: 'Chapter 1: The Beginning', content: 'It was a dark and stormy night...' },
    },
    {
        id: '2',
        type: 'dialogue',
        position: { x: 250, y: 300 },
        data: { label: 'Sherlock', content: 'Did you hear that noise, Watson?' },
    },
    {
        id: '3',
        type: 'action',
        position: { x: 550, y: 200 },
        data: { label: 'Investigation', content: 'Watson draws his revolver and approaches the window.' },
    },
];

const initialEdges = [
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e2-3', source: '2', target: '3' },
];

const useStore = create((set, get) => ({
    nodes: initialNodes,
    edges: initialEdges,
    setNodes: (nodes) => set({ nodes }),
    setEdges: (edges) => set({ edges }),
    onNodesChange: (nodes) => set({ nodes }),
    onEdgesChange: (edges) => set({ edges }),
    addNode: (node) => set({ nodes: [...get().nodes, node] }),
}));

export default useStore;
