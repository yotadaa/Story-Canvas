import React, { useCallback, useState, useEffect, useRef } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    Panel,
    applyNodeChanges,
    applyEdgeChanges,
    useReactFlow,
    useStore as useReactFlowStore,
} from 'reactflow';
import useStore from '../store/useStore';
import CustomSelect from './ui/CustomSelect';
import NarrationNode from './nodes/NarrationNode';
import DialogueNode from './nodes/DialogueNode';
import ActionNode from './nodes/ActionNode';
import PlaceNode from './nodes/PlaceNode';
import CharacterNode from './nodes/CharacterNode';
import EmotionNode from './nodes/EmotionNode';
import DecisionNode from './nodes/DecisionNode';
import ImageNode from './nodes/ImageNode';
import { AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Plus } from 'lucide-react';

const getRandomOffset = () => Math.floor(Math.random() * 20);
const DEFAULT_NODE_WIDTH = 280;
const DEFAULT_NODE_HEIGHT = 200;
const MIN_NODE_WIDTH = 200;
const MIN_NODE_HEIGHT = 150;
const SNAP_THRESHOLD = 8;

const GuidelineLayer = ({ guides }) => {
    const [x, y, zoom] = useReactFlowStore((state) => state.transform);

    if (guides.x === null && guides.y === null) return null;

    return (
        <div className="absolute inset-0 pointer-events-none z-40">
            <svg className="w-full h-full">
                <g transform={`translate(${x}, ${y}) scale(${zoom})`}>
                    {guides.x !== null && (
                        <line
                            x1={guides.x}
                            y1={-10000}
                            x2={guides.x}
                            y2={10000}
                            stroke="rgba(37, 99, 235, 0.65)"
                            strokeWidth="1"
                            strokeDasharray="6 6"
                        />
                    )}
                    {guides.y !== null && (
                        <line
                            x1={-10000}
                            y1={guides.y}
                            x2={10000}
                            y2={guides.y}
                            stroke="rgba(37, 99, 235, 0.65)"
                            strokeWidth="1"
                            strokeDasharray="6 6"
                        />
                    )}
                </g>
            </svg>
        </div>
    );
};

// Map our custom node types
const nodeTypes = {
    narration: NarrationNode,
    dialogue: DialogueNode,
    action: ActionNode,
    place: PlaceNode,
    character: CharacterNode,
    emotion: EmotionNode,
    decision: DecisionNode,
    image: ImageNode,
};

const Canvas = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const {
        nodes: allNodes,
        edges: allEdges,
        chapters,
        currentChapterId,
        setCurrentChapterId,
        setActiveTab,
        onNodesChange,
        onEdgesChange,
        removeNode,
        removeEdge,
        viewport: savedViewport,
        updateViewport
    } = useStore();

    const [isNavCollapsed, setIsNavCollapsed] = useState(false);
    const [isShiftPressed, setIsShiftPressed] = useState(false);
    const [guides, setGuides] = useState({ x: null, y: null });
    const keyStateRef = useRef({ shift: false, ctrl: false, meta: false });
    const dragStateRef = useRef({ nodeId: null, origin: null, lockedAxis: null });

    // Filter nodes and edges by the current chapter
    const nodes = React.useMemo(() =>
        allNodes.filter(n => n.data.chapter_id === currentChapterId),
        [allNodes, currentChapterId]);

    const edges = React.useMemo(() =>
        allEdges.filter(e => {
            const sourceNode = allNodes.find(n => n.id === e.source);
            const targetNode = allNodes.find(n => n.id === e.target);
            return sourceNode?.data.chapter_id === currentChapterId && targetNode?.data.chapter_id === currentChapterId;
        }),
        [allEdges, allNodes, currentChapterId]);

    const getNodeBounds = useCallback((node, positionOverride = null, dimensionsOverride = null) => {
        const width = Number(dimensionsOverride?.width || node.width || node.style?.width || node.measured?.width || DEFAULT_NODE_WIDTH);
        const height = Number(
            dimensionsOverride?.height ||
            node.height ||
            node.style?.height ||
            node.style?.minHeight ||
            node.measured?.height ||
            DEFAULT_NODE_HEIGHT
        );
        const position = positionOverride || node.position;
        return {
            x: position.x,
            y: position.y,
            width,
            height,
            centerX: position.x + width / 2,
            centerY: position.y + height / 2,
            right: position.x + width,
            bottom: position.y + height
        };
    }, []);

    const findSnappedPosition = useCallback((nodeId, proposedPosition, axisLock = null) => {
        const currentNode = allNodes.find(n => n.id === nodeId);
        if (!currentNode) return { position: proposedPosition, guides: { x: null, y: null } };

        const dragBounds = getNodeBounds(currentNode, proposedPosition);
        let bestX = { delta: 0, distance: Infinity, target: null };
        let bestY = { delta: 0, distance: Infinity, target: null };

        for (const other of nodes) {
            if (other.id === nodeId) continue;
            const otherBounds = getNodeBounds(other);

            const xTargets = [
                otherBounds.x,
                otherBounds.centerX,
                otherBounds.right
            ];

            const dragX = [
                dragBounds.x,
                dragBounds.centerX,
                dragBounds.right
            ];

            xTargets.forEach(target => {
                dragX.forEach(source => {
                    const delta = target - source;
                    const distance = Math.abs(delta);
                    if (distance <= SNAP_THRESHOLD && distance < bestX.distance) {
                        bestX = { delta, distance, target };
                    }
                });
            });

            const yTargets = [
                otherBounds.y,
                otherBounds.centerY,
                otherBounds.bottom
            ];

            const dragY = [
                dragBounds.y,
                dragBounds.centerY,
                dragBounds.bottom
            ];

            yTargets.forEach(target => {
                dragY.forEach(source => {
                    const delta = target - source;
                    const distance = Math.abs(delta);
                    if (distance <= SNAP_THRESHOLD && distance < bestY.distance) {
                        bestY = { delta, distance, target };
                    }
                });
            });
        }

        const snapped = { ...proposedPosition };
        const guideLines = { x: null, y: null };
        if (axisLock !== 'y') {
            if (bestX.distance !== Infinity) {
                snapped.x += bestX.delta;
                guideLines.x = bestX.target;
            }
        }
        if (axisLock !== 'x') {
            if (bestY.distance !== Infinity) {
                snapped.y += bestY.delta;
                guideLines.y = bestY.target;
            }
        }
        return { position: snapped, guides: guideLines };
    }, [allNodes, getNodeBounds, nodes]);

    const findResizeSnap = useCallback((nodeId, proposedPosition, proposedDimensions) => {
        const currentNode = allNodes.find(n => n.id === nodeId);
        if (!currentNode) return { position: proposedPosition, dimensions: proposedDimensions, guides: { x: null, y: null } };

        const nextPosition = { ...proposedPosition };
        const nextDimensions = {
            width: Math.max(MIN_NODE_WIDTH, proposedDimensions.width),
            height: Math.max(MIN_NODE_HEIGHT, proposedDimensions.height)
        };

        const resizeBounds = getNodeBounds(currentNode, nextPosition, nextDimensions);
        let bestX = { delta: 0, distance: Infinity, type: null, target: null };
        let bestY = { delta: 0, distance: Infinity, type: null, target: null };

        for (const other of nodes) {
            if (other.id === nodeId) continue;
            const otherBounds = getNodeBounds(other);

            const xTargets = [
                { value: otherBounds.x, type: 'left' },
                { value: otherBounds.centerX, type: 'center' },
                { value: otherBounds.right, type: 'right' }
            ];
            const yTargets = [
                { value: otherBounds.y, type: 'top' },
                { value: otherBounds.centerY, type: 'center' },
                { value: otherBounds.bottom, type: 'bottom' }
            ];

            xTargets.forEach(target => {
                const source = target.type === 'left'
                    ? resizeBounds.x
                    : target.type === 'center'
                        ? resizeBounds.centerX
                        : resizeBounds.right;
                const delta = target.value - source;
                const distance = Math.abs(delta);
                if (distance <= SNAP_THRESHOLD && distance < bestX.distance) {
                    bestX = { delta, distance, type: target.type, target: target.value };
                }
            });

            yTargets.forEach(target => {
                const source = target.type === 'top'
                    ? resizeBounds.y
                    : target.type === 'center'
                        ? resizeBounds.centerY
                        : resizeBounds.bottom;
                const delta = target.value - source;
                const distance = Math.abs(delta);
                if (distance <= SNAP_THRESHOLD && distance < bestY.distance) {
                    bestY = { delta, distance, type: target.type, target: target.value };
                }
            });
        }

        const guideLines = { x: null, y: null };
        if (bestX.distance !== Infinity) {
            if (bestX.type === 'left') {
                nextPosition.x += bestX.delta;
                nextDimensions.width = Math.max(MIN_NODE_WIDTH, nextDimensions.width - bestX.delta);
            } else if (bestX.type === 'right') {
                nextDimensions.width = Math.max(MIN_NODE_WIDTH, nextDimensions.width + bestX.delta);
            } else {
                nextPosition.x += bestX.delta;
            }
            guideLines.x = bestX.target;
        }

        if (bestY.distance !== Infinity) {
            if (bestY.type === 'top') {
                nextPosition.y += bestY.delta;
                nextDimensions.height = Math.max(MIN_NODE_HEIGHT, nextDimensions.height - bestY.delta);
            } else if (bestY.type === 'bottom') {
                nextDimensions.height = Math.max(MIN_NODE_HEIGHT, nextDimensions.height + bestY.delta);
            } else {
                nextPosition.y += bestY.delta;
            }
            guideLines.y = bestY.target;
        }

        return { position: nextPosition, dimensions: nextDimensions, guides: guideLines };
    }, [allNodes, getNodeBounds, nodes]);

    const handleNodesChange = useCallback(
        (changes) => {
            let nextGuides = { x: null, y: null };
            const adjusted = changes.map(change => {
                if (change.type !== 'position' || !change.dragging) return change;

                const keyState = keyStateRef.current;
                const dragState = dragStateRef.current;
                let nextPos = { ...change.position };

                if (dragState.nodeId === change.id && dragState.origin) {
                    if (keyState.shift) {
                        if (!dragState.lockedAxis) {
                            const dx = Math.abs(nextPos.x - dragState.origin.x);
                            const dy = Math.abs(nextPos.y - dragState.origin.y);
                            if (dx > 2 || dy > 2) {
                                dragState.lockedAxis = dx >= dy ? 'x' : 'y';
                            }
                        }
                        if (dragState.lockedAxis === 'x') {
                            nextPos.y = dragState.origin.y;
                        } else if (dragState.lockedAxis === 'y') {
                            nextPos.x = dragState.origin.x;
                        }
                    } else {
                        dragState.lockedAxis = null;
                    }
                }

                if (!(keyState.ctrl || keyState.meta)) {
                    const snapped = findSnappedPosition(change.id, nextPos, dragState.lockedAxis);
                    nextPos = snapped.position;
                    nextGuides = snapped.guides;
                }

                return { ...change, position: nextPos };
            });

            const adjustedWithResize = adjusted.map(change => {
                if (change.type !== 'dimensions' || !change.resizing) return change;

                const keyState = keyStateRef.current;
                if (keyState.ctrl || keyState.meta) return change;

                const currentNode = allNodes.find(n => n.id === change.id);
                if (!currentNode) return change;

                const basePosition = change.position || currentNode.position;
                const baseDimensions = {
                    width: change.dimensions?.width ?? currentNode.width ?? DEFAULT_NODE_WIDTH,
                    height: change.dimensions?.height ?? currentNode.height ?? DEFAULT_NODE_HEIGHT
                };

                const snapped = findResizeSnap(change.id, basePosition, baseDimensions);
                nextGuides = snapped.guides;

                return {
                    ...change,
                    position: snapped.position,
                    dimensions: snapped.dimensions
                };
            });

            setGuides(nextGuides);
            onNodesChange(applyNodeChanges(adjustedWithResize, allNodes));
        },
        [allNodes, findResizeSnap, findSnappedPosition, onNodesChange]
    );

    const onNodeDragStop = useCallback(
        (event, node) => {
            useStore.getState().syncNodePosition(node.id, node.position);
            dragStateRef.current = { nodeId: null, origin: null, lockedAxis: null };
            setGuides({ x: null, y: null });
        },
        []
    );

    const onNodeDragStart = useCallback((event, node) => {
        dragStateRef.current = { nodeId: node.id, origin: { ...node.position }, lockedAxis: null };
    }, []);

    const handleEdgesChange = useCallback(
        (changes) => onEdgesChange(applyEdgeChanges(changes, allEdges)),
        [allEdges, onEdgesChange]
    );

    const handleConnect = useCallback(
        (connection) => {
            useStore.getState().addEdge(projectId, connection);
        },
        [projectId]
    );

    const { screenToFlowPosition, setViewport } = useReactFlow();

    useEffect(() => {
        if (savedViewport) {
            setViewport(savedViewport, { duration: 800 });
        }
    }, [setViewport, savedViewport]);

    const onMoveEnd = useCallback((event, viewport) => {
        updateViewport(projectId, viewport);
    }, [projectId, updateViewport]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Shift') {
                keyStateRef.current.shift = true;
                setIsShiftPressed(true);
            }
            if (event.key === 'Control') keyStateRef.current.ctrl = true;
            if (event.key === 'Meta') keyStateRef.current.meta = true;
        };

        const handleKeyUp = (event) => {
            if (event.key === 'Shift') {
                keyStateRef.current.shift = false;
                setIsShiftPressed(false);
            }
            if (event.key === 'Control') keyStateRef.current.ctrl = false;
            if (event.key === 'Meta') keyStateRef.current.meta = false;
        };

        const handleBlur = () => {
            keyStateRef.current = { shift: false, ctrl: false, meta: false };
            dragStateRef.current.lockedAxis = null;
            setIsShiftPressed(false);
            setGuides({ x: null, y: null });
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        window.addEventListener('blur', handleBlur);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            window.removeEventListener('blur', handleBlur);
        };
    }, []);

    const handleAddNode = (type) => {
        if (!currentChapterId) return;

        // Get the center of the screen
        const screenCenterX = window.innerWidth / 2;
        const screenCenterY = window.innerHeight / 2;

        // Project screen coordinates to flow coordinates
        const flowPos = screenToFlowPosition({ x: screenCenterX, y: screenCenterY });

        const randomOffsetX = getRandomOffset();
        const randomOffsetY = getRandomOffset();

        const newNodeData = {
            type,
            position: {
                x: flowPos.x - 140 + randomOffsetX,
                y: flowPos.y - 100 + randomOffsetY
            },
            width: 280,
            height: 200,
            data: {
                label: type.charAt(0).toUpperCase() + type.slice(1),
                content: '',
                chapter_id: currentChapterId
            }
        };
        useStore.getState().addNode(projectId, newNodeData);
    };

    const bubbleTypes = [
        { type: 'narration', label: 'Narration', color: '#3B82F6', bgColor: 'bg-blue-500' },
        { type: 'dialogue', label: 'Dialogue', color: '#D946EF', bgColor: 'bg-fuchsia-500' },
        { type: 'action', label: 'Action', color: '#F43F5E', bgColor: 'bg-rose-500' },
        { type: 'place', label: 'Place', color: '#10B981', bgColor: 'bg-emerald-500' },
        { type: 'character', label: 'Character', color: '#6366F1', bgColor: 'bg-indigo-500' },
        { type: 'emotion', label: 'Emotion', color: '#F97316', bgColor: 'bg-orange-500' },
        { type: 'decision', label: 'Decision', color: '#F59E0B', bgColor: 'bg-amber-500' },
        { type: 'image', label: 'Image', color: '#8B5CF6', bgColor: 'bg-purple-500' },
    ];

    const chapterOptions = chapters.map(c => ({ value: c.id, label: c.title }));

    if (chapters.length === 0) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50/50 p-8 text-center">
                <div className="bg-white/80 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-white max-w-md">
                    <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center text-blue-600 mb-6 mx-auto">
                        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                    </div>
                    <h2 className="text-2xl font-black text-gray-800 mb-3 tracking-tight">Belum ada Chapter</h2>
                    <p className="text-gray-500 font-medium mb-8 leading-relaxed">Story Canvas memerlukan chapter agar Anda bisa mulai menulis. Silakan buat chapter pertama Anda.</p>
                    <button
                        onClick={() => {
                            setActiveTab('chapters');
                            if (projectId) {
                                navigate(`/project/${projectId}/chapters`);
                            }
                        }}
                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-blue-200"
                    >
                        Buka Manajemen Chapter
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-gray-50/50 relative">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={handleNodesChange}
                onEdgesChange={handleEdgesChange}
                onNodeDragStart={onNodeDragStart}
                onNodeDragStop={onNodeDragStop}
                onNodesDelete={(deletedNodes) => deletedNodes.forEach(n => removeNode(n.id))}
                onEdgesDelete={(deletedEdges) => deletedEdges.forEach(e => removeEdge(e.id))}
                onConnect={handleConnect}
                zoomOnScroll={!isShiftPressed}
                panOnScroll={isShiftPressed}
                panOnScrollMode="vertical"
                nodeTypes={nodeTypes}
                deleteKeyCode={['Delete', 'Backspace']}
                onMoveEnd={onMoveEnd}
            >
                <GuidelineLayer guides={guides} />
                <Background gap={12} size={1} />
                <Controls />
                <MiniMap />

                {/* Chapter Switcher Panel */}
                <Panel position="top-center" className="mt-4">
                    <div className="bg-white/70 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-white/40 flex items-center gap-3">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">Current Chapter</span>
                        <div className="h-4 w-px bg-gray-200 mx-1" />

                        <CustomSelect
                            value={currentChapterId || ''}
                            onChange={(e) => setCurrentChapterId(parseInt(e.target.value))}
                            options={chapterOptions}
                            labelStyle={{ fontSize: '14px', fontWeight: 'bold', color: '#1F2937' }}
                        />
                    </div>
                </Panel>

                <Panel position="bottom-center" className="mb-6">
                    <motion.div
                        layout
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/40 flex items-center overflow-hidden transition-all duration-300"
                    >
                        <div className="flex items-center p-3 gap-2 overflow-x-auto max-w-full relative">
                            <AnimatePresence mode="wait">
                                {!isNavCollapsed ? (
                                    <motion.div
                                        key="expanded"
                                        initial={{ width: 0, opacity: 0 }}
                                        animate={{ width: 'auto', opacity: 1 }}
                                        exit={{ width: 0, opacity: 0 }}
                                        className="flex items-center gap-2"
                                    >
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mr-2 ml-1">Tools</span>
                                        <div className="h-4 w-px bg-gray-200 mx-2" />
                                        {bubbleTypes.map(t => (
                                            <button
                                                key={t.type}
                                                onClick={() => handleAddNode(t.type)}
                                                className="px-3 py-1.5 rounded-lg text-sm font-semibold transition-all hover:bg-white/80 text-gray-700 whitespace-nowrap border border-gray-100/50 flex items-center gap-2 group/btn focus:outline-none focus:ring-0"
                                            >
                                                <span className={`w-2 h-2 rounded-full ${t.bgColor} shadow-[0_0_8px_rgba(0,0,0,0.1)] group-hover/btn:scale-125 transition-transform`} />
                                                {t.label}
                                            </button>
                                        ))}
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="collapsed"
                                        initial={{ width: 0, opacity: 0 }}
                                        animate={{ width: 'auto', opacity: 1 }}
                                        exit={{ width: 0, opacity: 0 }}
                                        className="flex items-center pr-2"
                                    >
                                        <button
                                            onClick={() => setIsNavCollapsed(false)}
                                            className="p-2 bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-600 transition-all flex items-center gap-2"
                                        >
                                            <Plus size={18} />
                                            <span className="text-xs font-bold pr-1">Add Bubble</span>
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <button
                                onClick={() => setIsNavCollapsed(!isNavCollapsed)}
                                className={`p-1.5 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-white text-gray-400 hover:text-gray-600 transition-all ml-1`}
                            >
                                {isNavCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                            </button>
                        </div>
                    </motion.div>
                </Panel>
            </ReactFlow>
        </div>
    );
};

export default Canvas;
