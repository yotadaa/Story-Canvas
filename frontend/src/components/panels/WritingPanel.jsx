import React, { useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import CustomTextArea from '../ui/CustomTextArea';
import useStore from '../../store/useStore';
import { NODE_TYPES } from '../../constants/nodeTypes';

const WritingPanel = () => {
    const {
        nodes,
        currentProjectId,
        addNode,
        updateNodeData,
        writingSuggestions,
        writingSuggestionsLoading,
        writingSuggestionsContext,
        fetchWritingSuggestions,
        clearWritingSuggestions
    } = useStore();
    const [focusedNodeId, setFocusedNodeId] = useState(null);
    const [showSuggestions, setShowSuggestions] = useState(false);

    const sortedBlocks = useMemo(
        () => [...nodes].sort((a, b) => (a.position?.y || 0) - (b.position?.y || 0)),
        [nodes]
    );

    const activeBlock = useMemo(() => {
        if (!sortedBlocks.length) return null;
        if (focusedNodeId) {
            return sortedBlocks.find((block) => block.id === focusedNodeId) || sortedBlocks[0];
        }
        return sortedBlocks[0];
    }, [focusedNodeId, sortedBlocks]);

    const typeMeta = useMemo(() => {
        const nodeType = NODE_TYPES.find((type) => type.value === (activeBlock?.type || 'narration'));
        return nodeType || { label: activeBlock?.type || 'Narration', color: '#94a3b8' };
    }, [activeBlock]);

    const handleAddParagraph = async () => {
        if (!currentProjectId) return;
        const highestY = sortedBlocks.reduce((max, block) => Math.max(max, block.position?.y || 0), 0);
        const newNode = await addNode(currentProjectId, {
            type: 'narration',
            position: { x: 0, y: highestY + 200 },
            width: 360,
            data: {
                label: 'New paragraph',
                content: ''
            }
        });
        if (newNode) {
            setFocusedNodeId(newNode.id);
        }
    };

    const handleShowSuggestions = async () => {
        if (!activeBlock) return;
        const nodeId = Number(activeBlock.id);
        if (Number.isNaN(nodeId)) return;
        setShowSuggestions(true);
        await fetchWritingSuggestions(nodeId);
    };

    const handleCloseSuggestions = () => {
        setShowSuggestions(false);
        clearWritingSuggestions();
    };

    const blockCount = sortedBlocks.length;

    return (
        <div className="flex h-full gap-0">
            <div className="flex-1 h-full overflow-y-auto space-y-5 pb-10">
                <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-theme-text-muted">Writing</p>
                    <h2 className="text-2xl font-semibold text-theme-text">Write as if you are in WordPress.</h2>
                    <p className="text-sm text-theme-text-muted">
                        Each paragraph mirrors a node but keeps the typing surface simple and familiar.
                        Suggestions are fetched when you press the button on the right.
                    </p>
                </div>

                {!blockCount && (
                    <div className="flex flex-col items-start gap-3 rounded-3xl bg-white/70 p-6 shadow-[0_25px_60px_rgba(15,23,42,0.09)]">
                        <p className="text-lg font-semibold text-theme-text">No paragraphs yet</p>
                        <p className="text-sm text-theme-text-muted">Start writing to build your story flow.</p>
                        <button
                            onClick={handleAddParagraph}
                            className="inline-flex items-center gap-2 rounded-full bg-theme-accent px-4 py-2 text-xs font-semibold text-white shadow-sm"
                        >
                            Add paragraph
                        </button>
                    </div>
                )}

                <div className="flex flex-col gap-3">
                    {sortedBlocks.map((block, index) => {
                        const isActive = focusedNodeId === block.id;
                        const blockType = NODE_TYPES.find((type) => type.value === block.type) || { label: block.type || 'Narration', color: '#94a3b8' };

                        return (
                            <article
                                key={block.id}
                                className={`flex flex-col bg-theme-node/0 transition ${isActive ? 'ring-2 ring-theme-accent/80' : 'ring-[1px] ring-white/10'} px-4 py-1`}
                            >
                                <div className="flex items-center justify-between text-xs uppercase tracking-[0.3em] text-theme-text-muted">
                                    <span>Paragraph {index + 1}</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFocusedNodeId(block.id);
                                            handleShowSuggestions();
                                        }}
                                        className="flex items-center gap-1 text-theme-text-muted hover:text-theme-accent"
                                    >
                                        <Sparkles size={16} />
                                        Suggestions
                                    </button>
                                </div>
                                <div className="flex items-end justify-between gap-4 pb-2 pt-1 text-sm font-semibold text-theme-text" style={{ color: blockType.color }}>
                                    <span>{blockType.label}</span>
                                </div>
                                <CustomTextArea
                                    value={block.data?.content || ''}
                                    onChange={(e) => updateNodeData(block.id, { content: e.target.value })}
                                    placeholder="Start writing... (single-flow editor, @ mentions characters/places)"
                                    autoResize
                                    rows={5}
                                    className="text-base leading-relaxed text-theme-text focus:ring-0 bg-transparent"
                                    style={{ minHeight: '160px', fontWeight: 400, borderRadius: 0, border: 'none' }}
                                    onFocus={() => setFocusedNodeId(block.id)}
                                />
                            </article>
                        );
                    })}
                </div>

                <div className="flex justify-end">
                    <button
                        onClick={handleAddParagraph}
                        className="inline-flex items-center gap-2 rounded-full bg-white/80 px-5 py-2 text-xs font-semibold text-theme-text border border-theme-text-muted/20 shadow-[0_10px_30px_rgba(15,23,42,0.15)]"
                    >
                        Add paragraph
                    </button>
                </div>
            </div>

            <aside className="w-[360px] flex-shrink-0 h-full shadow-[0_30px_60px_rgba(15,23,42,0.35)]">
                <div className="flex h-full flex-col bg-white/95 p-5">
                    <div className="flex items-center gap-3">
                        <Sparkles size={20} className="text-theme-accent" />
                        <div>
                            <p className="text-xs uppercase tracking-[0.4em] text-theme-text-muted">AI Suggestions</p>
                            <p className="text-sm text-theme-text">Only generated when you ask for them.</p>
                        </div>
                    </div>
                    <button
                        onClick={handleShowSuggestions}
                        disabled={!activeBlock || writingSuggestionsLoading}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-theme-accent px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                    >
                        {writingSuggestionsLoading ? 'Fetching suggestions…' : 'Get suggestions for the active paragraph'}
                    </button>
                    {activeBlock && (
                        <p className="mt-3 text-[11px] uppercase tracking-[0.4em] text-theme-text-muted">
                            Current paragraph: {typeMeta.label}
                        </p>
                    )}
                </div>

                {showSuggestions && (
                    <div className="relative mt-2 flex-1">
                        <div className="h-full">
                            <div className="flex items-start justify-between gap-3 px-5 py-3">
                                <div>
                                    <p className="text-[10px] uppercase tracking-[0.3em] text-theme-text-muted">RAG Context</p>
                                    <p className="text-sm font-semibold text-theme-text">Paragraph suggestions</p>
                                </div>
                                <button onClick={handleCloseSuggestions} className="text-theme-text-muted hover:text-theme-accent">
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="space-y-3 px-5 pb-4">
                                {writingSuggestionsLoading ? (
                                    <p className="text-sm text-theme-text-muted">Working on it…</p>
                                ) : writingSuggestions.length ? (
                                    writingSuggestions.map((suggestion, index) => (
                                        <p key={`suggestion-${index}`} className="text-sm leading-relaxed text-theme-text">
                                            <span className="font-semibold text-theme-accent">{index + 1}.</span> {suggestion}
                                        </p>
                                    ))
                                ) : (
                                    <p className="text-sm text-theme-text-muted">Suggestions will appear here once you request them.</p>
                                )}
                            </div>
                            {writingSuggestionsContext.length > 0 && (
                                <div className="border-t border-white/30 px-5 py-3 bg-white/100">
                                        <p className="text-[10px] uppercase tracking-[0.4em] text-theme-text-muted">Context used</p>
                                        <ul className="mt-3 space-y-2">
                                            {writingSuggestionsContext.map((context, idx) => {
                                                const key = context.paragraph_id ?? `${context.source}-${idx}`;
                                                return (
                                                    <li key={`context-${key}`}>
                                                        <p className="text-[11px] font-semibold text-theme-text">{context.source || 'Reference'}</p>
                                                        <p className="text-[11px] text-theme-text-muted">{context.excerpt || 'No excerpt available.'}</p>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                )}
                        </div>
                    </div>
                )}
            </aside>
        </div>
    );
};

export default WritingPanel;
