import React, { useMemo, useState, useRef, useEffect } from 'react';
import useStore from '../../store/useStore';

const mentionBoundaryChars = new Set([' ', '\n', '\t', '', '.', ',', ';', ':', '!', '?', '(', ')', '[', ']', '"', "'", '“', '”', '—', '-', '…']);

const isMentionBoundary = (char) => !char || mentionBoundaryChars.has(char);

const buildHighlightSegments = (text, mentions) => {
    const segments = [];
    if (!text) return segments;
    let buffer = '';

    const flushBuffer = () => {
        if (buffer) {
            segments.push({ text: buffer });
            buffer = '';
        }
    };

    let idx = 0;
    while (idx < text.length) {
        let matched = null;
        for (const mention of mentions) {
            if (!mention.name) continue;
            if (text.substr(idx, mention.name.length) === mention.name) {
                const prev = idx === 0 ? '' : text[idx - 1];
                const next = idx + mention.name.length >= text.length ? '' : text[idx + mention.name.length];
                if (isMentionBoundary(prev) && isMentionBoundary(next)) {
                    matched = mention;
                    break;
                }
            }
        }

        if (matched) {
            flushBuffer();
            segments.push({ mention: matched });
            idx += matched.name.length;
            continue;
        }

        buffer += text[idx];
        idx += 1;
    }

    flushBuffer();
    return segments;
};

const TYPE_FALLBACK_COLOR = {
    Character: '#7c3aed',
    Place: '#059669'
};

const CustomTextArea = ({
    value,
    onChange,
    onEnter,
    onEmptyBackspace,
    placeholder = "",
    className = "",
    style = {},
    rows = 3,
    autoResize = false,
    overlayInteractive = false,
    onOverlayClick,
    textareaRef: externalTextareaRef,
    ...props
}) => {
    const { characters, locations } = useStore();
    const [showMentions, setShowMentions] = useState(false);
    const [mentionQuery, setMentionQuery] = useState('');
    const [mentionIndex, setMentionIndex] = useState(0);
    const [cursorPos, setCursorPos] = useState(null);
    const [scrollTop, setScrollTop] = useState(0);
    const textareaRef = useRef(null);
    const overlayRef = useRef(null);
    const [mentionPreview, setMentionPreview] = useState(null);
    const [isFocused, setIsFocused] = useState(false);

    const syncAutoHeight = (textarea) => {
        if (!textarea || !autoResize) return;
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    };

    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea || !autoResize) return;
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    }, [value, autoResize]);

    const mentionSources = useMemo(() => {
        const items = [];
        characters.forEach((c) => {
            if (!c.name) return;
            items.push({
                id: `char_${c.id}`,
                type: 'Character',
                name: c.name,
                color: c.color || TYPE_FALLBACK_COLOR.Character,
                preview: c.description || 'No description provided yet.'
            });
            if (Array.isArray(c.aliases)) {
                c.aliases
                    .filter((alias) => typeof alias === 'string' && alias.trim())
                    .forEach((alias, index) => {
                        items.push({
                            id: `char_alias_${c.id}_${index}`,
                            type: 'Character',
                            name: alias.trim(),
                            color: c.color || TYPE_FALLBACK_COLOR.Character,
                            preview: c.description || 'No description provided yet.'
                        });
                    });
            }
        });
        locations.forEach((l) => {
            if (!l.name) return;
            items.push({
                id: `loc_${l.id}`,
                type: 'Place',
                name: l.name,
                color: l.color || TYPE_FALLBACK_COLOR.Place,
                preview: l.description || l.climate || 'No details provided yet.'
            });
        });
        const dedupedByName = new Map();
        items.forEach((item) => {
            const key = item.name.toLowerCase();
            if (!dedupedByName.has(key)) {
                dedupedByName.set(key, item);
            }
        });
        return Array.from(dedupedByName.values());
    }, [characters, locations]);

    const mentionMatches = useMemo(() => {
        return mentionSources
            .filter(item => item.name)
            .slice()
            .sort((a, b) => b.name.length - a.name.length);
    }, [mentionSources]);

    const filteredItems = mentionQuery
        ? mentionSources.filter(item => item.name.toLowerCase().includes(mentionQuery.toLowerCase()))
        : mentionSources;

    const mentionSegments = useMemo(() => buildHighlightSegments(value || '', mentionMatches), [value, mentionMatches]);

    const insertMention = (item) => {
        const currentValue = value || '';
        const selection = cursorPos || {
            start: textareaRef.current?.selectionStart ?? currentValue.length,
            end: textareaRef.current?.selectionEnd ?? currentValue.length
        };
        const beforeClick = currentValue.substring(0, selection.start);
        const afterClick = currentValue.substring(selection.end);

        const insertedText = `${item.name} `;
        const newValue = beforeClick + insertedText + afterClick;

        onChange({ target: { value: newValue } });
        setShowMentions(false);
        setMentionQuery('');
        setCursorPos(null);

        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                textareaRef.current.selectionStart = beforeClick.length + insertedText.length;
                textareaRef.current.selectionEnd = beforeClick.length + insertedText.length;
            }
        }, 0);
    };

    const handleMentionPointer = (mention, event) => {
        const overlayEl = overlayRef.current;
        if (!overlayEl) return;
        const overlayRect = overlayEl.getBoundingClientRect();
        const targetRect = event.currentTarget.getBoundingClientRect();

        setMentionPreview({
            info: mention,
            top: targetRect.bottom - overlayRect.top + 6,
            left: targetRect.left - overlayRect.left
        });
    };

    const hideMentionPreview = () => {
        setMentionPreview(null);
    };

    const handleKeyDown = (e) => {
        if (showMentions) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (filteredItems.length > 0) {
                    setMentionIndex(prev => (prev + 1) % filteredItems.length);
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (filteredItems.length > 0) {
                    setMentionIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
                }
            } else if (e.key === 'Tab' || e.key === 'Enter') {
                e.preventDefault();
                if (filteredItems[mentionIndex]) {
                    insertMention(filteredItems[mentionIndex]);
                }
            } else if (e.key === 'Escape') {
                setShowMentions(false);
            }
            return;
        }

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (typeof onEnter === 'function') {
                onEnter();
            }
            return;
        }

        if (e.key === 'Backspace') {
            const currentValue = value ?? '';
            if (currentValue.length === 0 && typeof onEmptyBackspace === 'function') {
                e.preventDefault();
                onEmptyBackspace();
            }
        }
    };

    const handleChange = (e) => {
        const val = e.target.value;
        const curPos = e.target.selectionStart;

        const textBeforeCursor = val.substring(0, curPos);
        const segments = textBeforeCursor.split(/[\s\n]/);
        const lastWord = segments[segments.length - 1] || '';

        if (lastWord.startsWith('@')) {
            setShowMentions(true);
            setMentionQuery(lastWord.substring(1));
            setCursorPos({ start: curPos - lastWord.length, end: curPos });
            setMentionIndex(0);
        } else {
            setShowMentions(false);
        }

        syncAutoHeight(e.target);
        onChange(e);
    };

    const handleScroll = (e) => {
        setScrollTop(e.target.scrollTop);
    };

    const structuralWrapperClasses = `focus:outline-none overflow-hidden focus:border-none overflow-scroll outline-none  border-none relative flex flex-col ${className.includes('flex-1') ? 'flex-1' : ''} ${className.includes('w-full') ? 'w-full' : ''}`;
    const textAreaClassName = `custom-mention-textarea w-full ${autoResize ? 'h-auto overflow-hidden' : 'h-full'} bg-transparent border-none resize-none focus:ring-0 focus:outline-none transition-all nodrag ${className
        .replace('flex-1', '')
        .replace('w-full', '')
        .trim()}`;

    const textareaStyle = {
        ...style,
        fontFamily: style.fontFamily || 'inherit',
        fontSize: style.fontSize || 'inherit',
        lineHeight: style.lineHeight || '1.5',
        letterSpacing: style.letterSpacing || 'normal',
        fontWeight: style.fontWeight || 'inherit',
        fontVariantLigatures: 'none',
        fontKerning: 'normal',
        textRendering: 'geometricPrecision',
        textIndent: 0,
        color: 'transparent',
        WebkitTextFillColor: 'transparent',
        textShadow: '0 0 0 transparent',
        background: 'transparent',
        caretColor: 'var(--text-primary, #1f2937)',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
        position: 'relative',
        zIndex: 1,
        padding: 0
    };

    const overlayStyle = {
        fontFamily: style.fontFamily || 'inherit',
        fontSize: style.fontSize || 'inherit',
        lineHeight: style.lineHeight || '1.5',
        letterSpacing: style.letterSpacing || 'normal',
        fontWeight: style.fontWeight || 'inherit',
        fontVariantLigatures: 'none',
        fontKerning: 'normal',
        textRendering: 'geometricPrecision',
        textIndent: 0,
        transform: `translateY(${-scrollTop}px)`,
        padding: 0
    };

    return (
        <div className={`relative ${className.includes('flex-1') ? 'flex-1' : ''} ${className.includes('w-full') ? 'w-full' : ''}`}>

            {/* Shared content wrapper (IMPORTANT) */}
            <div
                className={`
    relative w-full h-full rounded-xl overflow-hidden
    transition-[box-shadow] duration-200 ease-out
    ${isFocused
                        ? 'shadow-[0_0_0_2px_rgba(59,130,246,0.35)]'
                        : 'shadow-[0_0_0_0px_rgba(59,130,246,0)]'
                    }
  `}
            >
                {/* Overlay */}
                <div
                    ref={overlayRef}
                    onMouseDown={(e) => {
                        if (overlayInteractive && onOverlayClick) {
                            e.preventDefault();
                            onOverlayClick(e);
                        } else if (textareaRef.current) {
                            textareaRef.current.focus();
                            const end = textareaRef.current.value?.length ?? 0;
                            textareaRef.current.selectionStart = end;
                            textareaRef.current.selectionEnd = end;
                        }
                    }}
                    onMouseLeave={hideMentionPreview}
                    className={`
                    absolute inset-0
                    whitespace-pre-wrap break-words
                `}
                    style={{
                        ...overlayStyle,
                        padding: '0.5rem 0.75rem',
                        zIndex: isFocused || !overlayInteractive ? 0 : 2,
                        pointerEvents: isFocused || !overlayInteractive ? 'none' : 'auto'
                    }}
                >
                    {mentionSegments.map((segment, idx) =>
                        segment.mention ? (
                            <span
                                key={`${segment.mention.id}-${idx}`}
                                className="mention-highlight"
                                style={{
                                    color: segment.mention.color,
                                    borderColor: segment.mention.color
                                }}
                                onMouseEnter={(event) => handleMentionPointer(segment.mention, event)}
                                onMouseLeave={hideMentionPreview}
                            >
                                {segment.mention.name}
                            </span>
                        ) : (
                            <span key={`text-${idx}`}>
                                {segment.text}
                            </span>
                        )
                    )}
                </div>

                {/* Real Textarea */}
                <textarea
                    ref={(el) => {
                        textareaRef.current = el;
                        if (externalTextareaRef) {
                            if (typeof externalTextareaRef === 'function') {
                                externalTextareaRef(el);
                            } else {
                                // eslint-disable-next-line
                                externalTextareaRef.current = el;
                            }
                        }
                    }}
                    onFocus={() => {
                        setIsFocused(true);
                    }}
                    onBlur={() => {
                        setIsFocused(false);
                    }}
                    value={value ?? ''}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    onScroll={handleScroll}
                    placeholder={placeholder}
                    className={`
                    w-full h-full
                    resize-none
                    bg-transparent
                    border-none
                    outline-none
                `}
                    style={{
                        ...textareaStyle,
                        padding: '0.5rem 0.75rem',
                        zIndex: isFocused || !overlayInteractive ? 2 : 1
                    }}
                    rows={rows}
                    {...props}
                />
            </div>

            {mentionPreview && (
                <div
                    className="mention-preview-card"
                    style={{
                        top: mentionPreview.top,
                        left: mentionPreview.left
                    }}
                >
                    <div className="text-[11px] font-bold uppercase tracking-widest text-theme-text-muted mb-2">
                        {mentionPreview.info.type}
                    </div>
                    <div className="text-sm font-semibold text-theme-text mb-1">
                        {mentionPreview.info.name}
                    </div>
                    <div className="text-xs text-theme-text-muted leading-relaxed">
                        {mentionPreview.info.preview}
                    </div>
                </div>
            )}

            {/* Mention dropdown stays same */}
            {showMentions && filteredItems.length > 0 && (
                <div
                    className="absolute z-50 bg-white border border-gray-100 rounded-xl shadow-lg w-64 max-h-48 overflow-y-auto mt-2"
                    style={{ top: '100%', left: 0 }}
                >
                    {filteredItems.map((item, idx) => (
                        <div
                            key={item.id}
                            className={`px-3 py-2 cursor-pointer flex items-center justify-between text-sm ${idx === mentionIndex
                                ? 'bg-theme-accent/10 text-theme-accent'
                                : 'hover:bg-gray-50'
                                }`}
                            onClick={() => insertMention(item)}
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span>{item.name}</span>
                            </div>
                            <span className="text-[10px] uppercase text-gray-400 font-bold">
                                {item.type}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CustomTextArea;
