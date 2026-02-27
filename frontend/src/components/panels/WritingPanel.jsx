import React, { useMemo, useState, useRef, useEffect, useLayoutEffect } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { Switch } from '@headlessui/react';
import { Sparkles, X, Trash2, Brain, ChevronDown, ChevronUp, MessageSquare, Search, BarChart2, CornerDownRight, Layers, Settings2, CheckCircle2, Wand2, AlertTriangle, MapPin, Activity, GitBranch, Image as ImageIcon } from 'lucide-react';
import CustomTextArea from '../ui/CustomTextArea';
import CustomSelect from '../ui/CustomSelect';
import ProjectOnboardingModal from '../modals/ProjectOnboardingModal';
import useStore from '../../store/useStore';
import { NODE_TYPES } from '../../constants/nodeTypes';
import api from '../../api/axiosConfig';

const WritingPanel = () => {
    const {
        nodes,
        edges,
        chapters,
        currentChapterId,
        setCurrentChapterId,
        currentProjectId,
        addNode,
        addEdge,
        removeNode,
        updateNodeData,
        updateChapter,
        writingSuggestions,
        writingSuggestionsLoading,
        writingSuggestionsContext,
        fetchWritingSuggestions,
        fetchChapterSuggestions,
        fetchWritingSuggestionsThinking,
        fetchChapterSuggestionsThinking,
        clearWritingSuggestions,
        thinkingMode,
        thinkingSteps,
        thinkingStreamOpen,
        thinkingGenerated,
        setThinkingMode,
        setThinkingStreamOpen,
        showConfirm,
        project,
        showSuggestionsPane: showSuggestions,
        setShowSuggestionsPane: setShowSuggestions,
        characters,
        locations,
        interactiveMode,
        setInteractiveMode,
        interactivePromptData,
        interactiveModalVisible,
        setInteractiveModalVisible,
        continueWritingSuggestionsThinking,
        continueChapterSuggestionsThinking
    } = useStore();
    const [focusedNodeId, setFocusedNodeId] = useState(null);
    const [suggestionTargetId, setSuggestionTargetId] = useState(null);
    const [openTypeMenuId, setOpenTypeMenuId] = useState(null);
    const [openSpeakerMenuId, setOpenSpeakerMenuId] = useState(null);
    const [speakerSearchQuery, setSpeakerSearchQuery] = useState('');
    const [openLocationMenuId, setOpenLocationMenuId] = useState(null);
    const [locationSearchQuery, setLocationSearchQuery] = useState('');
    const [showSuggestionContext, setShowSuggestionContext] = useState(false);
    const [showMinimap, setShowMinimap] = useState(true);
    const [minimapHeight, setMinimapHeight] = useState(0);
    const [minimapScroll, setMinimapScroll] = useState({ top: 0, height: 0, total: 1 });
    const [isMinimapDragging, setIsMinimapDragging] = useState(false);
    const [minimapBlocks, setMinimapBlocks] = useState([]);
    const [lastDeletedInfo, setLastDeletedInfo] = useState(null);
    const [customPrompt, setCustomPrompt] = useState('');
    const [showOnboarding, setShowOnboarding] = useState(false);
    const scrollRef = useRef(null);
    const paragraphRefs = useRef(new Map());
    const paragraphWrapRefs = useRef(new Map());
    const minimapRef = useRef(null);
    const fileInputRef = useRef(null);

    const currentChapterNodes = useMemo(() => {
        if (!currentChapterId) return [];
        return nodes.filter(n => n.data?.chapter_id == currentChapterId);
    }, [nodes, currentChapterId]);

    const orderedChapterNodes = useMemo(() => {
        if (!currentChapterNodes.length) return [];

        const currentIds = new Set(currentChapterNodes.map((n) => n.id));
        const childrenMap = new Map();
        const inDegree = new Map();

        currentChapterNodes.forEach((n) => {
            childrenMap.set(n.id, []);
            inDegree.set(n.id, 0);
        });

        edges.forEach((edge) => {
            if (currentIds.has(edge.source) && currentIds.has(edge.target)) {
                childrenMap.get(edge.source).push(edge.target);
                inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
            }
        });

        let roots = currentChapterNodes.filter((n) => inDegree.get(n.id) === 0);
        roots.sort((a, b) => (a.position?.y ?? 0) - (b.position?.y ?? 0));

        const ordered = [];
        const visited = new Set();

        const dfs = (nodeId) => {
            if (visited.has(nodeId)) return;
            visited.add(nodeId);
            const node = currentChapterNodes.find((n) => n.id === nodeId);
            if (node) ordered.push(node);

            const childrenIds = childrenMap.get(nodeId) || [];
            const childrenNodes = childrenIds
                .map((id) => currentChapterNodes.find((n) => n.id === id))
                .filter(Boolean);
            childrenNodes.sort((a, b) => (a.position?.y ?? 0) - (b.position?.y ?? 0));

            childrenNodes.forEach((child) => dfs(child.id));
        };

        roots.forEach((root) => dfs(root.id));

        currentChapterNodes.forEach((node) => {
            if (!visited.has(node.id)) {
                ordered.push(node);
                visited.add(node.id);
            }
        });

        return ordered;
    }, [currentChapterNodes, edges]);

    const activeBlock = (() => {
        if (!orderedChapterNodes.length) return null;
        if (focusedNodeId) {
            return orderedChapterNodes.find((n) => n.id === focusedNodeId) || orderedChapterNodes[0];
        }
        return orderedChapterNodes[0];
    })();

    const suggestionTargetNode = suggestionTargetId
        ? orderedChapterNodes.find((node) => node.id === suggestionTargetId)
        : null;
    const resolvedSuggestionNode = suggestionTargetNode || activeBlock || null;

    // targetTypeMeta was unused but available for future UI enhancements.

    const handleAddParagraph = async (afterNode = null, { scrollToBottom = true } = {}) => {
        if (!currentProjectId || !currentChapterId) return;

        let targetX = 0;
        let targetY = 0;
        let parentNodeId = null;

        if (afterNode) {
            const sorted = orderedChapterNodes;
            const index = sorted.findIndex((node) => node.id === afterNode.id);
            const currentY = afterNode.position?.y || 0;
            const nextNode = index >= 0 ? sorted[index + 1] : null;
            const nextY = nextNode?.position?.y ?? currentY + 120;
            const gap = nextY - currentY;
            targetY = gap > 10 ? currentY + gap / 2 : currentY + 8;
            targetX = afterNode.position?.x || 0;
            parentNodeId = afterNode.id;
        } else if (orderedChapterNodes.length > 0) {
            const lastNode = orderedChapterNodes[orderedChapterNodes.length - 1];
            targetY = (lastNode.position?.y || 0) + 120;
            targetX = lastNode.position?.x || 0;
            parentNodeId = lastNode.id;
        } else if (nodes.length > 0) {
            const highestY = nodes.reduce((max, node) => Math.max(max, node.position?.y || 0), 0);
            targetY = highestY + 120;
            targetX = nodes[0].position?.x || 0;
        }

        const newNode = await addNode(currentProjectId, {
            type: 'narration',
            position: { x: targetX, y: targetY },
            width: 360,
            data: {
                label: 'New paragraph',
                content: '',
                chapter_id: currentChapterId
            }
        });
        if (newNode) {
            if (parentNodeId) {
                await addEdge(currentProjectId, { source: parentNodeId, target: newNode.id });
            }

            setFocusedNodeId(newNode.id);
            setSuggestionTargetId(newNode.id);
            setTimeout(() => {
                if (scrollRef.current && scrollToBottom) {
                    scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
                }
                const textarea = paragraphRefs.current.get(newNode.id);
                if (textarea) {
                    textarea.focus();
                }
            }, 100);
        }
    };

    const handleTitleChange = (e) => {
        if (currentChapterId) {
            updateChapter(currentChapterId, { title: e.target.value });
        }
    };

    const handleScrollToBottom = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
        }
    };

    const handleRemoveParagraph = async (nodeId) => {
        const idx = orderedChapterNodes.findIndex((n) => n.id === nodeId);
        const removedNode = orderedChapterNodes[idx] || null;

        await removeNode(nodeId);
        if (removedNode) {
            setLastDeletedInfo({
                chapter_id: removedNode.data?.chapter_id || currentChapterId,
                position: removedNode.position,
                width: removedNode.width || 360,
                type: removedNode.type || 'narration',
            });
        }
        setFocusedNodeId(null);
        if (suggestionTargetId === nodeId) {
            setSuggestionTargetId(null);
        }
    };

    const handleImageUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file || !currentProjectId || !currentChapterId) return;

        const formDataObj = new FormData();
        formDataObj.append('file', file);

        try {
            const res = await api.post('/upload/', formDataObj, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const baseUrl = api.defaults.baseURL?.replace(/\/api\/?$/, '') || '';
            const imageUrl = baseUrl + res.data.url;

            let targetX = 0;
            let targetY = 0;
            let parentNodeId = null;

            if (activeBlock) {
                targetY = (activeBlock.position?.y || 0) + 120;
                targetX = activeBlock.position?.x || 0;
                parentNodeId = activeBlock.id;
            } else if (orderedChapterNodes.length > 0) {
                const lastNode = orderedChapterNodes[orderedChapterNodes.length - 1];
                targetY = (lastNode.position?.y || 0) + 120;
                targetX = lastNode.position?.x || 0;
                parentNodeId = lastNode.id;
            }

            const newNode = await addNode(currentProjectId, {
                type: 'image',
                position: { x: targetX, y: targetY },
                width: 480,
                data: {
                    label: file.name,
                    content: imageUrl,
                    chapter_id: currentChapterId
                }
            });

            if (newNode && parentNodeId) {
                await addEdge(currentProjectId, { source: parentNodeId, target: newNode.id });
            }

            // Clear input
            if (event.target) event.target.value = '';
        } catch (error) {
            console.error('Image upload failed:', error);
            showConfirm({
                title: 'Upload Failed',
                message: 'Could not upload image. Please try again.',
                onConfirm: () => useStore.getState().closeConfirm(),
                isDestructive: false
            });
        }
    };

    const runSuggestionFetch = async (targetNode) => {
        const nodeId = Number(targetNode.id);
        if (Number.isNaN(nodeId)) return;
        setFocusedNodeId(targetNode.id);
        setSuggestionTargetId(targetNode.id);
        setShowSuggestions(true);
        setShowSuggestionContext(false);
        if (thinkingMode !== 'fast') {
            await fetchWritingSuggestionsThinking(nodeId, customPrompt);
        } else {
            await fetchWritingSuggestions(nodeId, customPrompt);
        }
    };

    const runChapterSuggestionFetch = async (chapterId) => {
        if (!chapterId) return;
        setFocusedNodeId(null);
        setSuggestionTargetId(null);
        setShowSuggestions(true);
        setShowSuggestionContext(false);
        if (thinkingMode !== 'fast') {
            await fetchChapterSuggestionsThinking(chapterId, customPrompt);
        } else {
            await fetchChapterSuggestions(chapterId, customPrompt);
        }
    };

    const handleShowSuggestions = async (nodeIdOverride = null) => {
        const fallbackId = suggestionTargetId || activeBlock?.id;
        const targetNodeId = nodeIdOverride || fallbackId;
        const targetNode = targetNodeId ? orderedChapterNodes.find(n => n.id === targetNodeId) : null;
        if (!targetNode) return;

        if (writingSuggestionsLoading && suggestionTargetId && suggestionTargetId !== targetNode.id) {
            showConfirm({
                title: 'Generate New Suggestion?',
                message: 'Generating another suggestion will replace the current process. Continue?',
                onConfirm: () => runSuggestionFetch(targetNode),
            });
            return;
        }

        await runSuggestionFetch(targetNode);
    };

    const handleCloseSuggestions = () => {
        setShowSuggestions(false);
        clearWritingSuggestions();
    };

    const handleToggleSuggestions = () => {
        setShowSuggestions((prev) => {
            const next = !prev;
            if (next && !suggestionTargetId && activeBlock?.id) {
                setSuggestionTargetId(activeBlock.id);
            }
            return next;
        });
    };

    const blockCount = orderedChapterNodes.length;
    const currentChapter = chapters.find(c => c.id === currentChapterId);
    const chapterOptions = chapters.map(c => ({ value: c.id, label: c.title }));
    useEffect(() => {
        if (!currentProjectId || !currentChapterId) return;
        const key = `writing_scroll_${currentProjectId}_${currentChapterId}`;
        const saved = localStorage.getItem(key);
        if (saved && scrollRef.current) {
            scrollRef.current.scrollTop = Number(saved);
        }
    }, [currentProjectId, currentChapterId]);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el || !currentProjectId || !currentChapterId) return;
        const key = `writing_scroll_${currentProjectId}_${currentChapterId}`;
        const onScroll = () => {
            localStorage.setItem(key, String(el.scrollTop));
            setMinimapScroll({
                top: el.scrollTop,
                height: el.clientHeight,
                total: el.scrollHeight || 1
            });
        };
        el.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => el.removeEventListener('scroll', onScroll);
    }, [currentProjectId, currentChapterId]);

    useLayoutEffect(() => {
        const container = scrollRef.current;
        if (!container) return;

        const updateBlocks = () => {
            const blocks = [];
            paragraphWrapRefs.current.forEach((el, id) => {
                if (!el) return;
                blocks.push({
                    id,
                    top: el.offsetTop,
                    height: el.offsetHeight
                });
            });
            blocks.sort((a, b) => a.top - b.top);
            setMinimapBlocks(blocks);
        };

        // Defer to avoid synchronous cascading render warning
        const timer = setTimeout(updateBlocks, 0);
        return () => clearTimeout(timer);
    }, [orderedChapterNodes.length, showMinimap]);

    useEffect(() => {
        if (!openTypeMenuId) return;
        const handleClose = () => setOpenTypeMenuId(null);
        window.addEventListener('mousedown', handleClose);
        return () => window.removeEventListener('mousedown', handleClose);
    }, [openTypeMenuId]);

    useEffect(() => {
        if (!minimapRef.current) return;
        const observer = new ResizeObserver((entries) => {
            if (!entries.length) return;
            setMinimapHeight(entries[0].contentRect.height || 0);
        });
        observer.observe(minimapRef.current);
        return () => observer.disconnect();
    }, [showMinimap]);

    useEffect(() => {
        if (!isMinimapDragging) return;
        const handleMove = (e) => {
            const container = minimapRef.current;
            const scroller = scrollRef.current;
            if (!container || !scroller) return;
            const rect = container.getBoundingClientRect();
            const ratio = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
            const nextTop = ratio * (scroller.scrollHeight - scroller.clientHeight);
            scroller.scrollTo({ top: nextTop });
        };
        const handleUp = () => setIsMinimapDragging(false);
        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleUp);
        return () => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleUp);
        };
    }, [isMinimapDragging]);

    useEffect(() => {
        if (!showSuggestions) return;
        if (!suggestionTargetId && activeBlock?.id) {
            // Defer update to avoid synchronous cascading render warning
            setTimeout(() => {
                setSuggestionTargetId(activeBlock.id);
            }, 0);
        }
    }, [showSuggestions, suggestionTargetId, activeBlock?.id]);

    return (
        <div className="flex h-full gap-0 bg-theme-bg1/40">
            {/* Main Editor Section */}
            <div className="flex-1 flex flex-col h-full relative">

                {/* Sticky Header */}
                <div className="sticky top-0 z-40 w-full flex flex-col items-center py-2 sm:py-4 px-2 sm:px-0 bg-gradient-to-b from-theme-bg1 to-theme-bg1/0 backdrop-blur-[2px]">
                    <div className="bg-white/70 backdrop-blur-xl px-2 sm:px-4 py-2 rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.06)] border border-white/60 flex flex-wrap justify-center items-center gap-1 sm:gap-3 w-full sm:w-auto max-w-full">
                        <span className="text-[9px] sm:text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1 shrink-0">Current Chapter</span>
                        <div className="h-4 w-px bg-gray-200 mx-1" />

                        {chapters.length === 0 ? (
                            <span className="text-sm font-medium text-theme-text-muted">No Chapters Found</span>
                        ) : (
                            <CustomSelect
                                value={currentChapterId || ''}
                                onChange={(e) => setCurrentChapterId(e.target.value ? Number(e.target.value) : null)}
                                options={currentChapterId ? chapterOptions : [{ value: '', label: 'Select a Chapter' }, ...chapterOptions]}
                                labelStyle={{ fontSize: '14px', fontWeight: 'bold', color: '#1F2937' }}
                            />
                        )}

                        <button
                            onClick={() => setShowMinimap(!showMinimap)}
                            className="ml-2 text-[10px] font-bold uppercase tracking-widest text-theme-text-muted hover:text-theme-accent transition-colors flex items-center gap-2"
                            title="Toggle Minimap"
                        >
                            <span className="grid grid-cols-2 gap-0.5">
                                <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/60" />
                                <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/60" />
                                <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/60" />
                            </span>
                            Minimap
                        </button>

                    </div>
                </div>

                {/* Scrollable Document Area */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar pb-56 flex justify-center w-full">
                    <div className="w-full max-w-175 px-8 select-text mb-20">

                        {currentChapterId ? (
                            <div className="mb-8 mt-2 text-center">
                                <input
                                    type="text"
                                    value={currentChapter?.title || ''}
                                    onChange={handleTitleChange}
                                    placeholder="Untitled Chapter"
                                    className="text-3xl font-serif text-theme-text text-center w-full bg-transparent border-none focus:outline-none focus:ring-0 placeholder:text-theme-text/30"
                                />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-theme-text-muted/20 p-12 text-center mt-12">
                                {chapters.length === 0 ? (
                                    <>
                                        <p className="text-lg font-medium text-theme-text/70">It's quiet here...</p>
                                        <button
                                            onClick={() => setShowOnboarding(true)}
                                            className="mt-2 inline-flex items-center gap-2 rounded-full bg-theme-accent px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-theme-accent/90 transition-colors"
                                        >
                                            <Sparkles size={16} /> Define your stories
                                        </button>
                                    </>
                                ) : (
                                    <p className="text-lg font-medium text-theme-text/70">Select a chapter to start writing</p>
                                )}
                            </div>
                        )}

                        {currentChapterId && !blockCount ? (
                            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-theme-text-muted/20 p-12 text-center mt-12">
                                <p className="text-lg font-medium text-theme-text/70">It's quiet here...</p>
                                <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
                                    {chapters.length <= 1 && (
                                        <button
                                            onClick={() => setShowOnboarding(true)}
                                            className="inline-flex items-center gap-2 rounded-full bg-theme-accent px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-theme-accent/90 transition-colors"
                                        >
                                            <Sparkles size={16} /> Define your stories
                                        </button>
                                    )}
                                    <button
                                        onClick={() => handleAddParagraph(null, { scrollToBottom: true })}
                                        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-medium text-theme-text-muted shadow-sm hover:text-theme-text transition-colors border border-theme-text-muted/10"
                                    >
                                        Start empty paragraph
                                    </button>
                                    <button
                                        onClick={() => runChapterSuggestionFetch(currentChapterId)}
                                        className="inline-flex items-center gap-2 rounded-full bg-theme-accent/10 px-6 py-2.5 text-sm font-medium text-theme-accent hover:bg-theme-accent hover:text-white transition-colors"
                                    >
                                        <Sparkles size={16} /> Generate Starter
                                    </button>
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-medium text-theme-text-muted shadow-sm hover:text-theme-text transition-colors border border-theme-text-muted/10"
                                    >
                                        <ImageIcon size={16} /> Insert Image
                                    </button>
                                </div>
                            </div>
                        ) : null}

                        {/* Custom Block Editor */}
                        <div className="relative py-4 space-y-2">
                            {orderedChapterNodes.map((node, index) => {
                                const isActive = focusedNodeId === node.id;
                                const blockType = NODE_TYPES.find((type) => type.value === node.type) || { label: node.type || 'Narration', color: '#94a3b8' };
                                const showInlineAdd = index < orderedChapterNodes.length - 1;
                                const defaultFontSize = project?.default_font_size || 14;
                                const defaultFontFamily = project?.default_font_family || 'Inter';

                                return (
                                    <div
                                        key={`paragraph-${node.id}`}
                                        className="group space-y-2"
                                        ref={(el) => {
                                            if (el) {
                                                paragraphWrapRefs.current.set(node.id, el);
                                            } else {
                                                paragraphWrapRefs.current.delete(node.id);
                                            }
                                        }}
                                    >
                                        <div
                                            className={`relative rounded-xl transition-colors ${isActive ? 'ring-1 ring-theme-accent/40 bg-theme-accent/5' : ''}`}
                                            onClick={() => {
                                                setOpenTypeMenuId(null);
                                                setOpenSpeakerMenuId(null);
                                                setOpenLocationMenuId(null);
                                                setSuggestionTargetId(node.id);
                                                setFocusedNodeId(node.id);
                                            }}
                                        >
                                            <div className="p-3">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className={`relative transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                                        <button
                                                            type="button"
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenTypeMenuId(openTypeMenuId === node.id ? null : node.id);
                                                            }}
                                                            className="text-[10px] font-bold uppercase tracking-widest text-theme-text-muted hover:text-theme-accent transition-colors"
                                                        >
                                                            {blockType.label}
                                                        </button>
                                                        {openTypeMenuId === node.id && (
                                                            <div
                                                                className="absolute left-0 top-full mt-2 w-40 rounded-xl bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)] border border-theme-text-muted/10 z-50 overflow-hidden"
                                                                onMouseDown={(e) => e.stopPropagation()}
                                                            >
                                                                {NODE_TYPES.map((type) => (
                                                                    <button
                                                                        key={type.value}
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            updateNodeData(node.id, { type: type.value });
                                                                            setOpenTypeMenuId(null);
                                                                        }}
                                                                        className="w-full text-left px-3 py-2 text-xs font-semibold text-theme-text hover:bg-theme-accent/10"
                                                                    >
                                                                        {type.label}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Optional Speaker Picker for Dialogue */}
                                                    {node.type === 'dialogue' && (
                                                        <>
                                                            <div className={`h-3 w-px mx-1 bg-theme-text-muted/30 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                                                            <div className={`relative transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                                                <button
                                                                    type="button"
                                                                    onMouseDown={(e) => e.stopPropagation()}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setOpenSpeakerMenuId(openSpeakerMenuId === node.id ? null : node.id);
                                                                    }}
                                                                    className="text-[10px] font-bold uppercase tracking-widest text-[#8b5cf6] hover:text-[#7c3aed] transition-colors flex items-center gap-1"
                                                                >
                                                                    {node.data?.character_id
                                                                        ? (characters.find(c => c.id === node.data.character_id)?.name || 'Speaker')
                                                                        : 'Speaker'}
                                                                </button>
                                                                {openSpeakerMenuId === node.id && (
                                                                    <div
                                                                        className="absolute left-0 top-full mt-2 w-48 max-h-60 overflow-y-auto rounded-xl bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)] border border-theme-text-muted/10 z-50"
                                                                        onMouseDown={(e) => e.stopPropagation()}
                                                                    >
                                                                        <div className="sticky top-0 bg-white/90 backdrop-blur-sm p-2 border-b border-theme-text-muted/10 space-y-2">
                                                                            <div className="flex items-center gap-2 bg-theme-text-muted/5 rounded-lg px-2 py-1.5">
                                                                                <Search size={12} className="text-theme-text-muted/50" />
                                                                                <input
                                                                                    type="text"
                                                                                    autoFocus
                                                                                    placeholder="Search characters..."
                                                                                    className="w-full bg-transparent border-none outline-none text-xs text-theme-text placeholder:text-theme-text-muted focus:ring-0 p-0"
                                                                                    value={speakerSearchQuery}
                                                                                    onChange={(e) => setSpeakerSearchQuery(e.target.value)}
                                                                                    onKeyDown={(e) => e.stopPropagation()}
                                                                                />
                                                                            </div>
                                                                            <div className="px-1 pb-1">
                                                                                <span className="text-[10px] font-bold uppercase tracking-widest text-theme-text-muted">Select Speaker</span>
                                                                            </div>
                                                                        </div>
                                                                        {characters.filter(c => c.name.toLowerCase().includes(speakerSearchQuery.toLowerCase())).length > 0 ? (
                                                                            characters.filter(c => c.name.toLowerCase().includes(speakerSearchQuery.toLowerCase())).map((char) => (
                                                                                <button
                                                                                    key={char.id}
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        updateNodeData(node.id, { character_id: char.id });
                                                                                        setOpenSpeakerMenuId(null);
                                                                                    }}
                                                                                    className="w-full text-left px-3 py-2 text-xs font-semibold text-theme-text hover:bg-[#8b5cf6]/10"
                                                                                >
                                                                                    {char.name}
                                                                                </button>
                                                                            ))
                                                                        ) : (
                                                                            <div className="p-3 text-center">
                                                                                <span className="text-xs text-theme-text-muted">No characters found.</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </>
                                                    )}

                                                    {/* Optional Location Picker for Place */}
                                                    {node.type === 'place' && (
                                                        <>
                                                            <div className={`h-3 w-px mx-1 bg-theme-text-muted/30 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                                                            <div className={`relative transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                                                <button
                                                                    type="button"
                                                                    onMouseDown={(e) => e.stopPropagation()}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setOpenLocationMenuId(openLocationMenuId === node.id ? null : node.id);
                                                                    }}
                                                                    className="text-[10px] font-bold uppercase tracking-widest text-[#10b981] hover:text-[#059669] transition-colors flex items-center gap-1"
                                                                >
                                                                    <MapPin size={10} className="shrink-0" />
                                                                    {node.data?.location_id
                                                                        ? (locations.find(l => l.id === node.data.location_id)?.name || 'Location')
                                                                        : 'Location'}
                                                                </button>
                                                                {openLocationMenuId === node.id && (
                                                                    <div
                                                                        className="absolute left-0 top-full mt-2 w-48 max-h-60 overflow-y-auto rounded-xl bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)] border border-theme-text-muted/10 z-50"
                                                                        onMouseDown={(e) => e.stopPropagation()}
                                                                    >
                                                                        <div className="sticky top-0 bg-white/90 backdrop-blur-sm p-2 border-b border-theme-text-muted/10 space-y-2">
                                                                            <div className="flex items-center gap-2 bg-theme-text-muted/5 rounded-lg px-2 py-1.5">
                                                                                <Search size={12} className="text-theme-text-muted/50" />
                                                                                <input
                                                                                    type="text"
                                                                                    autoFocus
                                                                                    placeholder="Search locations..."
                                                                                    className="w-full bg-transparent border-none outline-none text-xs text-theme-text placeholder:text-theme-text-muted focus:ring-0 p-0"
                                                                                    value={locationSearchQuery}
                                                                                    onChange={(e) => setLocationSearchQuery(e.target.value)}
                                                                                    onKeyDown={(e) => e.stopPropagation()}
                                                                                />
                                                                            </div>
                                                                            <div className="px-1 pb-1">
                                                                                <span className="text-[10px] font-bold uppercase tracking-widest text-theme-text-muted">Select Location</span>
                                                                            </div>
                                                                        </div>
                                                                        {locations.filter(l => l.name.toLowerCase().includes(locationSearchQuery.toLowerCase())).length > 0 ? (
                                                                            locations.filter(l => l.name.toLowerCase().includes(locationSearchQuery.toLowerCase())).map((loc) => (
                                                                                <button
                                                                                    key={loc.id}
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        updateNodeData(node.id, { location_id: loc.id });
                                                                                        setOpenLocationMenuId(null);
                                                                                    }}
                                                                                    className="w-full text-left px-3 py-2 text-xs font-semibold text-theme-text hover:bg-[#10b981]/10"
                                                                                >
                                                                                    {loc.name}
                                                                                </button>
                                                                            ))
                                                                        ) : (
                                                                            <div className="p-3 text-center">
                                                                                <span className="text-xs text-theme-text-muted">No locations found.</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </>
                                                    )}

                                                    <div className="flex-1" />

                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFocusedNodeId(node.id);
                                                                fileInputRef.current?.click();
                                                            }}
                                                            className={`p-1.5 rounded-full text-theme-text-muted hover:text-theme-accent hover:bg-theme-accent/5 transition-all bg-white/60 backdrop-blur-sm shadow-sm border border-theme-text-muted/10 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                                                            title="Insert Image After"
                                                        >
                                                            <ImageIcon size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                showConfirm({
                                                                    title: 'Delete Paragraph?',
                                                                    message: 'Are you sure you want to delete this paragraph? This action cannot be undone.',
                                                                    isDestructive: true,
                                                                    onConfirm: () => {
                                                                        handleRemoveParagraph(node.id);
                                                                        useStore.getState().closeConfirm();
                                                                    },
                                                                    onCancel: () => useStore.getState().closeConfirm()
                                                                });
                                                            }}
                                                            className={`p-1.5 rounded-full text-theme-text-muted hover:text-red-500 hover:bg-red-50 transition-all bg-white/60 backdrop-blur-sm shadow-sm border border-theme-text-muted/10 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                                                            title="Delete Paragraph"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleShowSuggestions(node.id);
                                                            }}
                                                            className={`p-1.5 rounded-full text-theme-text-muted hover:text-theme-accent hover:bg-theme-accent/10 transition-all bg-white/60 backdrop-blur-sm shadow-sm border border-theme-text-muted/10 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                                                            title="Get AI Suggestions"
                                                        >
                                                            <Sparkles size={16} />
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="mt-2 text-theme-text">
                                                    {node.type === 'image' ? (
                                                        <div className="relative group/img overflow-hidden rounded-2xl border border-white/40 shadow-sm bg-black/5">
                                                            <img
                                                                src={node.data?.content}
                                                                alt={node.data?.label || 'Story Image'}
                                                                className="w-full h-auto object-cover max-h-150"
                                                            />
                                                            <div className="p-3 bg-white/20 backdrop-blur-md border-t border-white/20 flex items-center justify-between">
                                                                <input
                                                                    type="text"
                                                                    value={node.data?.label || ''}
                                                                    onChange={(e) => updateNodeData(node.id, { label: e.target.value })}
                                                                    placeholder="Add a caption..."
                                                                    className="flex-1 bg-transparent border-none outline-none text-xs text-theme-text placeholder:text-theme-text-muted italic focus:text-theme-text transition-colors"
                                                                />
                                                                <ImageIcon size={14} className="text-theme-text-muted ml-2 shrink-0" />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <CustomTextArea
                                                            value={node.data?.content || ''}
                                                            onChange={(e) => {
                                                                setSuggestionTargetId(node.id);
                                                                updateNodeData(node.id, { content: e.target.value });
                                                            }}
                                                            onEnter={() => handleAddParagraph(node, { scrollToBottom: false })}
                                                            onEmptyBackspace={() => handleRemoveParagraph(node.id)}
                                                            onFocus={() => {
                                                                setSuggestionTargetId(node.id);
                                                                setFocusedNodeId(node.id);
                                                            }}
                                                            spellCheck={false}
                                                            overlayInteractive={!isActive}
                                                            onOverlayClick={() => {
                                                                setFocusedNodeId(node.id);
                                                                setTimeout(() => {
                                                                    const textarea = paragraphRefs.current.get(node.id);
                                                                    if (textarea) {
                                                                        textarea.focus();
                                                                    }
                                                                }, 0);
                                                            }}
                                                            textareaRef={(el) => {
                                                                if (el) {
                                                                    paragraphRefs.current.set(node.id, el);
                                                                } else {
                                                                    paragraphRefs.current.delete(node.id);
                                                                }
                                                            }}
                                                            placeholder={index === 0 ? "Start writing your chapter..." : ""}
                                                            className="text-theme-text focus:ring-0 border-none! selection:bg-theme-accent/20"
                                                            style={{
                                                                fontWeight: 400,
                                                                fontFamily: node.data?.font_family || defaultFontFamily,
                                                                fontSize: `${node.data?.font_size || defaultFontSize}px`,
                                                                lineHeight: '1.7',
                                                                letterSpacing: '-0.01em'
                                                            }}
                                                            rows={1}
                                                            autoResize
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {showInlineAdd && (
                                            <div className="flex justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddParagraph(node, { scrollToBottom: false })}
                                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-[11px] uppercase tracking-widest text-theme-text-muted hover:text-theme-accent"
                                                >
                                                    + Add another paragraph
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {blockCount > 0 && (
                            <div className="flex justify-center mt-12 mb-12">
                                <button
                                    onClick={() => handleAddParagraph(null, { scrollToBottom: true })}
                                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-theme-text-muted shadow-sm hover:text-theme-text transition-colors border border-theme-text-muted/10"
                                >
                                    + Add another paragraph
                                </button>
                            </div>
                        )}
                        <div className="h-16" />
                    </div>
                </div>

                {showMinimap && (
                    <div
                        ref={minimapRef}
                        className="hidden sm:block absolute top-20 right-6 bottom-24 w-20 bg-white/60 border border-theme-text-muted/10 rounded-2xl shadow-[0_12px_30px_rgba(0,0,0,0.08)] backdrop-blur-md z-30 overflow-hidden cursor-pointer"
                        onMouseDown={(e) => {
                            e.preventDefault();
                            setIsMinimapDragging(true);
                            const container = minimapRef.current;
                            const scroller = scrollRef.current;
                            if (!container || !scroller) return;
                            const rect = container.getBoundingClientRect();
                            const ratio = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
                            const nextTop = ratio * (scroller.scrollHeight - scroller.clientHeight);
                            scroller.scrollTo({ top: nextTop });
                        }}
                    >
                        <div className="relative w-full h-full px-2 py-3">
                            {(() => {
                                const total = minimapScroll.total || 1;
                                const scale = minimapHeight ? minimapHeight / total : 0;
                                return minimapBlocks.map((block) => {
                                    const top = block.top * scale;
                                    const height = Math.max(6, block.height * scale);
                                    return (
                                        <div
                                            key={`mini-${block.id}`}
                                            className="absolute left-0 right-0 rounded-md bg-theme-text-muted/30"
                                            style={{ top, height }}
                                        />
                                    );
                                });
                            })()}
                            <div
                                className="absolute left-0 right-0 rounded-md border border-theme-accent/60 bg-theme-accent/20"
                                style={{
                                    top: (minimapScroll.top / minimapScroll.total) * minimapHeight,
                                    height: (minimapScroll.height / minimapScroll.total) * minimapHeight
                                }}
                            />
                        </div>
                    </div>
                )}

                {/* Floating action buttons */}
                {blockCount > 0 && (
                    <div className="absolute bottom-8 right-8 flex flex-col gap-2 z-40">
                        <button
                            onClick={() => {
                                if (scrollRef.current) {
                                    scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                                }
                            }}
                            className="bg-white/80 backdrop-blur shadow-lg border border-theme-text-muted/10 text-theme-text font-medium text-xs px-4 py-2 rounded-full hover:bg-theme-accent hover:text-white hover:border-theme-accent transition-all flex items-center gap-2"
                        >
                            ↑ Scroll to Top
                        </button>
                        <button
                            onClick={handleScrollToBottom}
                            className="bg-white/80 backdrop-blur shadow-lg border border-theme-text-muted/10 text-theme-text font-medium text-xs px-4 py-2 rounded-full hover:bg-theme-accent hover:text-white hover:border-theme-accent transition-all flex items-center gap-2"
                        >
                            ↓ Scroll to Bottom
                        </button>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {showSuggestions && (
                    <motion.aside
                        initial={{ x: 320, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 320, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        className="fixed top-0 right-0 h-full w-80 z-[150] shadow-2xl border-l border-theme-text-muted/10 bg-white/80 backdrop-blur-xl flex flex-col overflow-hidden"
                    >
                        <div className="p-6">
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles size={18} className="text-theme-accent" />
                                <h3 className="text-sm font-semibold text-theme-text">Story Canvas</h3>
                            </div>
                            <p className="text-xs text-theme-text-muted mb-4">Suggestions are tailored to the active paragraph.</p>

                            <div className="mb-6">
                                <textarea
                                    value={customPrompt}
                                    onChange={(e) => setCustomPrompt(e.target.value)}
                                    placeholder="Optional: Guide the AI (e.g. 'Make it suspenseful')"
                                    className="w-full resize-none rounded-lg border border-theme-text-muted/20 bg-white/50 px-3 py-2 text-xs text-theme-text shadow-sm placeholder:text-theme-text-muted/50 focus:border-theme-accent focus:outline-none focus:ring-1 focus:ring-theme-accent transition-all"
                                    rows={2}
                                />
                            </div>

                            {/* UI Mode Selector */}
                            <div className="mb-4 flex flex-col gap-3 px-1">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Brain size={13} className={thinkingMode !== 'fast' ? 'text-violet-500' : 'text-theme-text-muted'} />
                                        <span className={`text-xs font-semibold tracking-wide ${thinkingMode !== 'fast' ? 'text-violet-600' : 'text-theme-text-muted'}`}>Mode</span>
                                    </div>
                                    <div className="flex items-center bg-gray-100/50 rounded-lg p-1 border border-theme-border/50">
                                        {['fast', 'think', 'complex'].map(mode => (
                                            <button
                                                key={mode}
                                                onClick={() => setThinkingMode(mode)}
                                                className={`px-3 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-md transition-all ${thinkingMode === mode
                                                    ? (mode === 'fast' ? 'bg-white text-theme-text shadow-sm' : 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-[0_0_10px_rgba(139,92,246,0.3)]')
                                                    : 'text-theme-text-muted hover:text-theme-text'}`}
                                            >
                                                {mode}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex items-center justify-between mt-1">
                                    <div className="flex items-center gap-2">
                                        <GitBranch size={13} className={interactiveMode ? 'text-theme-accent' : 'text-theme-text-muted'} />
                                        <span className={`text-[11px] font-semibold tracking-wide ${interactiveMode ? 'text-theme-accent' : 'text-theme-text-muted'}`}>Interactive Prompt</span>
                                    </div>
                                    <LayoutGroup>
                                        <Switch
                                            checked={interactiveMode}
                                            onChange={setInteractiveMode}
                                            as={motion.button}
                                            animate={{
                                                backgroundColor: interactiveMode ? 'var(--color-theme-accent)' : '#cbd5e1',
                                            }}
                                            className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-shadow duration-300 focus:outline-none focus:ring-2 focus:ring-theme-accent/50 focus:ring-offset-1 mr-1 border border-white/20 shadow-inner"
                                        >
                                            <span className="sr-only">Toggle Interactive Mode</span>
                                            <motion.span
                                                layout
                                                transition={{ type: "spring", stiffness: 700, damping: 30 }}
                                                className="pointer-events-none inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xl ring-0"
                                                animate={{
                                                    x: interactiveMode ? 22 : 4,
                                                }}
                                            />
                                        </Switch>
                                    </LayoutGroup>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    if (resolvedSuggestionNode) {
                                        handleShowSuggestions(resolvedSuggestionNode.id);
                                    } else if (currentChapterId && !blockCount) {
                                        runChapterSuggestionFetch(currentChapterId);
                                    } else {
                                        handleShowSuggestions();
                                    }
                                }}
                                disabled={(!orderedChapterNodes.length && !currentChapterId) || writingSuggestionsLoading}
                                className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white transition disabled:opacity-50 shadow-sm ${thinkingMode !== 'fast'
                                    ? 'bg-linear-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 shadow-violet-200'
                                    : 'bg-theme-accent hover:bg-theme-accent/90'
                                    }`}
                            >
                                {writingSuggestionsLoading
                                    ? (thinkingMode !== 'fast' ? <><Brain size={14} className="animate-pulse" /> Processing...</> : 'Thinking...')
                                    : (thinkingMode !== 'fast' ? <><Brain size={14} /> Inspire Me</> : 'Inspire Me')
                                }
                            </button>

                            {/* Resume Interactive Prompt Button */}
                            {interactivePromptData && !interactiveModalVisible && (
                                <button
                                    onClick={() => setInteractiveModalVisible(true)}
                                    className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition shadow-sm"
                                >
                                    <GitBranch size={13} />
                                    Resume Narrative Planning
                                </button>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto px-6 pb-6">
                            <div className="flex flex-wrap items-center justify-between gap-y-2 mb-4 pb-2 border-b border-theme-text-muted/10">
                                <h4 className="text-[11px] sm:text-xs uppercase tracking-wider font-semibold text-theme-text shrink-0 pr-1">Suggestions</h4>
                                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                                    <button
                                        onClick={() => setShowSuggestionContext((prev) => !prev)}
                                        className="text-theme-text-muted hover:text-theme-accent text-[9px] sm:text-[10px] uppercase tracking-widest px-1 sm:px-2 py-1 rounded-md hover:bg-theme-text-muted/10 transition-colors shrink-0"
                                        title="Toggle Considerations"
                                    >
                                        {showSuggestionContext ? 'Hide Context' : 'Show Context'}
                                    </button>
                                    <button
                                        onClick={handleToggleSuggestions}
                                        className="text-theme-text-muted hover:text-theme-accent p-1 rounded-md hover:bg-theme-text-muted/10 transition-colors"
                                        title="Close Suggestions"
                                    >
                                        <span className="grid grid-cols-2 gap-0.5">
                                            <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                            <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                            <span className="h-2 w-2 rounded-[3px] bg-theme-text-muted/70" />
                                        </span>
                                    </button>
                                    <button onClick={handleCloseSuggestions} className="text-theme-text-muted hover:text-theme-accent p-1 rounded-md hover:bg-theme-text-muted/10 transition-colors">
                                        <X size={14} />
                                    </button>
                                </div>
                            </div>

                            {resolvedSuggestionNode && (
                                <div className="mb-6 p-3 rounded-lg bg-theme-accent/5 border border-theme-accent/10">
                                    <h4 className="text-[10px] uppercase tracking-wider font-semibold text-theme-accent mb-2 flex items-center gap-1">
                                        <Sparkles size={12} /> Target Paragraph
                                    </h4>
                                    <p className="text-xs text-theme-text/80 italic line-clamp-4 leading-relaxed">
                                        "{resolvedSuggestionNode.data?.content || 'Empty paragraph...'}"
                                    </p>
                                </div>
                            )}                        <div className="space-y-4">
                                {writingSuggestionsLoading ? (
                                    <div className="animate-pulse flex space-x-4">
                                        <div className="flex-1 space-y-3 py-1">
                                            <div className="h-2 bg-theme-text-muted/20 rounded"></div>
                                            <div className="h-2 bg-theme-text-muted/20 rounded w-5/6"></div>
                                            <div className="h-2 bg-theme-text-muted/20 rounded w-4/6"></div>
                                        </div>
                                    </div>
                                ) : writingSuggestionsLoading && thinkingMode !== 'fast' ? (
                                    <div className="p-8 text-center text-sm text-theme-text-muted flex flex-col items-center justify-center opacity-70">
                                        <Brain size={32} className="mb-4 text-violet-400 animate-pulse" />
                                        <p className="font-medium text-violet-600">Cognitive Engine Active</p>
                                        <p className="text-xs mt-1">Generating multi-dimensional narrative ideas...</p>
                                    </div>
                                ) : writingSuggestions.length ? (
                                    writingSuggestions.map((suggestion, index) => (
                                        <div
                                            key={`suggestion-${index}`}
                                            className={`group p-3 rounded-lg border shadow-sm transition-colors cursor-pointer ${thinkingGenerated
                                                ? 'bg-violet-50/60 border-violet-200/50 hover:border-violet-400/50'
                                                : 'bg-white border-theme-text-muted/10 hover:border-theme-accent/30'
                                                }`}
                                        >
                                            {thinkingGenerated && (
                                                <span className="inline-flex items-center gap-1 mb-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-violet-100 text-violet-600 border border-violet-200/60">
                                                    ⚡ Think
                                                </span>
                                            )}
                                            <p className="text-sm leading-relaxed text-theme-text">
                                                {suggestion}
                                            </p>
                                            <div className="mt-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    type="button"
                                                    className="px-3 py-1 text-[10px] font-semibold uppercase tracking-widest rounded-full border border-theme-text-muted/20 text-theme-text-muted hover:text-theme-accent hover:border-theme-accent/40 transition-colors"
                                                    onClick={() => {
                                                        if (resolvedSuggestionNode) {
                                                            const hasExistingText = resolvedSuggestionNode.data?.content?.trim().length > 0;
                                                            if (hasExistingText) {
                                                                showConfirm({
                                                                    title: 'Replace Paragraph?',
                                                                    message: 'This paragraph already contains text. Are you sure you want to replace it with this suggestion?',
                                                                    onConfirm: () => {
                                                                        updateNodeData(resolvedSuggestionNode.id, { content: suggestion });
                                                                        useStore.getState().closeConfirm();
                                                                    },
                                                                    onCancel: () => useStore.getState().closeConfirm()
                                                                });
                                                            } else {
                                                                updateNodeData(resolvedSuggestionNode.id, { content: suggestion });
                                                            }
                                                            return;
                                                        }

                                                        addNode(currentProjectId, {
                                                            type: lastDeletedInfo?.type || 'narration',
                                                            position: lastDeletedInfo?.position || { x: 0, y: 0 },
                                                            width: lastDeletedInfo?.width || 360,
                                                            data: {
                                                                label: 'New paragraph',
                                                                content: suggestion,
                                                                chapter_id: lastDeletedInfo?.chapter_id || currentChapterId,
                                                            }
                                                        });
                                                        setLastDeletedInfo(null);
                                                    }}
                                                >
                                                    {resolvedSuggestionNode ? 'Replace' : 'Add'}
                                                </button>

                                                {resolvedSuggestionNode && (
                                                    <button
                                                        type="button"
                                                        className="px-3 py-1 text-[10px] font-semibold uppercase tracking-widest rounded-full border border-theme-text-muted/20 text-theme-text-muted hover:text-theme-accent hover:border-theme-accent/40 transition-colors"
                                                        onClick={() => {
                                                            updateNodeData(resolvedSuggestionNode.id, { content: `${resolvedSuggestionNode.data?.content || ''} ${suggestion}`.trim() });
                                                        }}
                                                    >
                                                        Append
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-theme-text-muted italic text-center py-4">Hit "Inspire Me" to get ideas.</p>
                                )}
                            </div>

                            {/* context modal moved to global overlay */}
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showSuggestionContext && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowSuggestionContext(false)}
                            className="fixed inset-0 z-[200] bg-black/30 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98, y: 20 }}
                            className="fixed left-1/2 top-1/2 z-[210] w-[min(760px,90vw)] max-h-[80vh] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white/90 backdrop-blur-xl border border-theme-text-muted/10 shadow-[0_30px_70px_rgba(0,0,0,0.25)] p-6"
                        >
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="text-xs uppercase tracking-wider font-semibold text-theme-text">Suggestion Context</h4>
                                <button
                                    onClick={() => setShowSuggestionContext(false)}
                                    className="text-theme-text-muted hover:text-theme-accent p-1 rounded-md hover:bg-theme-text-muted/10 transition-colors"
                                >
                                    <X size={14} />
                                </button>
                            </div>

                            {/* Thinking stream indicator */}
                            {thinkingMode !== 'fast' && writingSuggestionsLoading && (
                                <button
                                    type="button"
                                    onClick={() => setThinkingStreamOpen(!thinkingStreamOpen)}
                                    className="w-full flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl bg-violet-50 border border-violet-200/60 text-violet-600 hover:bg-violet-100 transition-colors"
                                >
                                    <span className="flex items-center gap-2 text-xs font-semibold">
                                        <Brain size={13} className="animate-pulse" />
                                        Thinking...
                                    </span>
                                    {thinkingStreamOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                </button>
                            )}
                            {thinkingMode !== 'fast' && !writingSuggestionsLoading && thinkingSteps.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setThinkingStreamOpen(!thinkingStreamOpen)}
                                    className="w-full flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl bg-violet-50 border border-violet-200/60 text-violet-500 hover:bg-violet-100 transition-colors"
                                >
                                    <span className="flex items-center gap-2 text-xs font-semibold">
                                        <Brain size={13} />
                                        Thought Process
                                    </span>
                                    {thinkingStreamOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                </button>
                            )}

                            {/* Thinking Stream Panel */}
                            <AnimatePresence>
                                {thinkingStreamOpen && thinkingSteps.length > 0 && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.22, ease: 'easeOut' }}
                                        className="overflow-hidden mb-4"
                                    >
                                        <div className="rounded-xl border border-violet-200/50 bg-gradient-to-b from-violet-50/80 to-white/60 p-3 space-y-2">
                                            {thinkingSteps
                                                .filter(s => s.step !== 'output')
                                                .map((step, idx) => {
                                                    const iconMap = {
                                                        language_analyzer: { icon: <MessageSquare size={13} />, color: 'text-fuchsia-700', bg: 'bg-fuchsia-50/70' },
                                                        intent_analyzer: { icon: <Search size={13} />, color: 'text-sky-700', bg: 'bg-sky-50/80' },
                                                        complexity_estimator: { icon: <BarChart2 size={13} />, color: 'text-indigo-600', bg: 'bg-indigo-50/70' },
                                                        routing: { icon: <CornerDownRight size={13} />, color: 'text-slate-500', bg: 'bg-slate-50/70' },
                                                        state_tracker: { icon: <Activity size={13} />, color: 'text-teal-700', bg: 'bg-teal-50/70' },
                                                        narrative_decision: { icon: <GitBranch size={13} />, color: 'text-rose-700', bg: 'bg-rose-50/70' },
                                                        reasoning_planner: { icon: <Layers size={13} />, color: 'text-violet-700', bg: 'bg-violet-100/60' },
                                                        reasoning_executor: { icon: <Settings2 size={13} />, color: 'text-blue-700', bg: 'bg-blue-50/70' },
                                                        validator: { icon: <CheckCircle2 size={13} />, color: 'text-emerald-600', bg: 'bg-emerald-50/60' },
                                                        synthesizer: { icon: <Wand2 size={13} />, color: 'text-amber-600', bg: 'bg-amber-50/60' },
                                                        error: { icon: <AlertTriangle size={13} />, color: 'text-red-500', bg: 'bg-red-50/60' },
                                                    };
                                                    const m = iconMap[step.step] || { icon: '•', color: 'text-theme-text-muted', bg: 'bg-white/60' };
                                                    const displayLabel = step.label || step.step;
                                                    const isLoading = !step.content;
                                                    return (
                                                        <motion.div
                                                            key={`step-${idx}`}
                                                            initial={{ opacity: 0, y: 6 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ delay: 0.04 * idx, duration: 0.18 }}
                                                            className={`rounded-lg ${m.bg} p-2.5`}
                                                        >
                                                            <p className={`text-xs font-bold uppercase tracking-widest ${m.color} mb-1.5 flex items-center gap-1.5`}>
                                                                <span>{m.icon}</span>
                                                                <span>{displayLabel}</span>
                                                                {isLoading && (
                                                                    <span className="flex gap-0.5 ml-1">
                                                                        {[0, 1, 2].map(i => (
                                                                            <span key={i} className={`inline-block h-1 w-1 rounded-full ${m.color.replace('text-', 'bg-')} animate-bounce`} style={{ animationDelay: `${i * 0.12}s` }} />
                                                                        ))}
                                                                    </span>
                                                                )}
                                                            </p>
                                                            {step.content ? (
                                                                <p className="text-sm text-theme-text/80 leading-relaxed whitespace-pre-wrap">
                                                                    {step.content}
                                                                </p>
                                                            ) : (
                                                                <div className="space-y-1.5 mt-1">
                                                                    <div className="h-1.5 bg-current opacity-10 rounded w-4/5 animate-pulse" />
                                                                    <div className="h-1.5 bg-current opacity-10 rounded w-3/5 animate-pulse" />
                                                                </div>
                                                            )}
                                                        </motion.div>
                                                    );
                                                })}
                                            {writingSuggestionsLoading && (
                                                <div className="flex items-center gap-2 px-2 py-1">
                                                    <div className="flex gap-1">
                                                        {[0, 1, 2].map(i => (
                                                            <span
                                                                key={i}
                                                                className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce"
                                                                style={{ animationDelay: `${i * 0.15}s` }}
                                                            />
                                                        ))}
                                                    </div>
                                                    <span className="text-[10px] text-violet-500">
                                                        {thinkingSteps.length === 0 ? 'Initializing...' : 'Processing next module...'}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="space-y-4">
                                {resolvedSuggestionNode && (
                                    <div>
                                        <h4 className="text-sm uppercase tracking-wider font-semibold text-theme-text-muted mb-2">Current Paragraph</h4>
                                        <div className="bg-white/60 p-2 rounded border border-theme-text-muted/10">
                                            <p className="text-base leading-relaxed text-theme-text-muted line-clamp-3">{resolvedSuggestionNode.data?.content || 'No content.'}</p>
                                        </div>
                                    </div>
                                )}

                                {writingSuggestionsContext?.recent_paragraphs?.length > 0 && (
                                    <div>
                                        <h4 className="text-sm uppercase tracking-wider font-semibold text-theme-text-muted mb-2">Recent Paragraphs</h4>
                                        <ul className="space-y-2">
                                            {writingSuggestionsContext.recent_paragraphs.map((context, idx) => (
                                                <li key={`recent-${context.node_id || idx}`} className="bg-white/60 p-2 rounded border border-theme-text-muted/10">
                                                    <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-1">
                                                        {context.chapter_title ? `${context.chapter_title} • Paragraf ${context.paragraph_index || '-'}` : `Paragraf ${context.paragraph_index || '-'}`}
                                                    </p>
                                                    <p className="text-base leading-relaxed text-theme-text-muted line-clamp-2">{context.excerpt || 'No excerpt available.'}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {writingSuggestionsContext?.rag_context?.length > 0 && (
                                    <div>
                                        <h4 className="text-sm uppercase tracking-wider font-semibold text-theme-text-muted mb-2">Related Paragraphs (RAG)</h4>
                                        <ul className="space-y-2">
                                            {writingSuggestionsContext.rag_context.map((context, idx) => {
                                                const key = context.paragraph_id ?? `${context.source}-${idx}`;
                                                return (
                                                    <li key={`context-${key}`} className="bg-white/60 p-2 rounded border border-theme-text-muted/10">
                                                        <p className="text-sm font-medium text-theme-text mb-1 truncate">{context.source || 'Reference'}</p>
                                                        <p className="text-base leading-relaxed text-theme-text-muted line-clamp-2">{context.excerpt || 'No excerpt available.'}</p>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                )}

                                {writingSuggestionsContext?.story_context?.length > 0 && (
                                    <div>
                                        <h4 className="text-sm uppercase tracking-wider font-semibold text-theme-text-muted mb-2">Related Story Paragraphs</h4>
                                        <ul className="space-y-2">
                                            {writingSuggestionsContext.story_context.map((context, idx) => (
                                                <li key={`story-${context.node_id || idx}`} className="bg-white/60 p-2 rounded border border-theme-text-muted/10">
                                                    <p className="text-xs uppercase tracking-wider text-theme-text-muted mb-1">
                                                        {context.chapter_title ? `${context.chapter_title} • Paragraf ${context.paragraph_index || '-'}` : `Paragraf ${context.paragraph_index || '-'}`}
                                                    </p>
                                                    <p className="text-base leading-relaxed text-theme-text-muted line-clamp-2">{context.excerpt || 'No excerpt available.'}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {writingSuggestionsContext?.related_characters?.length > 0 && (
                                    <div>
                                        <h4 className="text-sm uppercase tracking-wider font-semibold text-theme-text-muted mb-2">Related Characters</h4>
                                        <ul className="space-y-2">
                                            {writingSuggestionsContext.related_characters.map((entry, idx) => (
                                                <li key={`char-${idx}`} className="bg-white/60 p-2 rounded border border-theme-text-muted/10">
                                                    <p className="text-base leading-relaxed text-theme-text-muted">{entry}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {writingSuggestionsContext?.related_locations?.length > 0 && (
                                    <div>
                                        <h4 className="text-xs uppercase tracking-wider font-semibold text-theme-text-muted mb-2">Related Places</h4>
                                        <ul className="space-y-2">
                                            {writingSuggestionsContext.related_locations.map((entry, idx) => (
                                                <li key={`loc-${idx}`} className="bg-white/60 p-2 rounded border border-theme-text-muted/10">
                                                    <p className="text-sm leading-relaxed text-theme-text-muted">{entry}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {interactivePromptData && interactiveModalVisible && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
                        onClick={() => setInteractiveModalVisible(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-theme-border flex flex-col"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-5 py-4 border-b border-theme-border bg-gray-50/50 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <GitBranch className="text-blue-500 w-5 h-5" />
                                    <h3 className="font-semibold text-theme-text">Narrative Direction</h3>
                                </div>
                                <button onClick={handleCloseSuggestions} className="text-gray-400 hover:text-gray-600" title="Interrupt generation">
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="p-5 flex flex-col gap-4">
                                <p className="text-sm text-theme-text-muted">
                                    The AI has paused generation. How should the story proceed?
                                </p>
                                <div className="flex flex-col gap-2">
                                    {interactivePromptData.options?.slice(0, 3).map((opt, i) => (
                                        <button
                                            key={i}
                                            onClick={() => {
                                                if (resolvedSuggestionNode) {
                                                    continueWritingSuggestionsThinking(resolvedSuggestionNode.id, customPrompt, opt);
                                                } else if (currentChapterId && !blockCount) {
                                                    continueChapterSuggestionsThinking(currentChapterId, customPrompt, opt);
                                                }
                                            }}
                                            className="text-left px-4 py-3 rounded-xl border border-theme-border hover:border-blue-500 hover:bg-blue-50/50 transition-colors text-[13px] leading-snug text-theme-text bg-white"
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                                <div className="relative mt-2">
                                    <input
                                        type="text"
                                        placeholder="Or type a custom direction..."
                                        className="w-full pl-3 pr-20 py-2.5 rounded-lg border border-theme-border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && e.target.value.trim() !== '') {
                                                if (resolvedSuggestionNode) {
                                                    continueWritingSuggestionsThinking(resolvedSuggestionNode.id, customPrompt, e.target.value.trim());
                                                } else if (currentChapterId && !blockCount) {
                                                    continueChapterSuggestionsThinking(currentChapterId, customPrompt, e.target.value.trim());
                                                }
                                            }
                                        }}
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-semibold tracking-wider bg-gray-100 px-1.5 py-0.5 rounded">ENTER ↵</span>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            <ProjectOnboardingModal
                isOpen={showOnboarding}
                onClose={() => setShowOnboarding(false)}
                projectId={currentProjectId}
            />

            {/* Hidden File Input for Image Upload */}
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
            />
        </div>
    );
};

export default WritingPanel;
