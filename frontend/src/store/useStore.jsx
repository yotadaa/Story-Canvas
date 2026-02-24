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
    updateNodeData: (id, dataUpdate) => set({
        nodes: get().nodes.map(node =>
            node.id === id ? { ...node, data: { ...node.data, ...dataUpdate } } : node
        )
    }),

    // --- Characters Management ---
    characters: [
        { id: 'c1', name: 'John Doe', description: 'The brave protagonist looking for his lost memories.', role: 'Protagonist' },
        { id: 'c2', name: 'Jane Smith', description: 'A cunning thief with a heart of gold.', role: 'Deuteragonist' }
    ],
    setCharacters: (chars) => set({ characters: chars }),
    addCharacter: (char) => set((state) => ({ characters: [...state.characters, char] })),
    updateCharacter: (id, data) => set((state) => ({
        characters: state.characters.map((c) => (c.id === id ? { ...c, ...data } : c)),
    })),
    removeCharacter: (id) => set((state) => ({
        characters: state.characters.filter((c) => c.id !== id),
    })),

    // --- Locations Management ---
    locations: [],
    setLocations: (locs) => set({ locations: locs }),
    addLocation: (loc) => set((state) => ({ locations: [...state.locations, loc] })),
    updateLocation: (id, data) => set((state) => ({
        locations: state.locations.map((l) => (l.id === id ? { ...l, ...data } : l)),
    })),
    removeLocation: (id) => set((state) => ({
        locations: state.locations.filter((l) => l.id !== id),
    })),
}));

export default useStore;
