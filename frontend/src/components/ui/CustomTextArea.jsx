import React, { useMemo, useState, useRef, useEffect } from 'react';
import useStore from '../../store/useStore';

const mentionBoundaryChars = new Set([' ', '\n', '\t', '', '.', ',', ';', ':', '!', '?', '(', ')', '[', ']', '"', "'", '“', '”', '—', '-', '…']);

const isMentionBoundary = (char) => !char || mentionBoundaryChars.has(char);

const escapeHtml = (unsafe = '') => {
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

const buildHighlightHtml = (text, mentions) => {
    if (!text) return '';
    let idx = 0;
    let html = '';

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
            html += `<span class="mention-highlight" style="color:${matched.color};border-color:${matched.color}">${escapeHtml(matched.name)}</span>`;
            idx += matched.name.length;
            continue;
        }

        const char = text[idx];
        if (char === '\n') {
            html += '<br />';
        } else {
            html += escapeHtml(char);
        }
        idx += 1;
    }

    return html;
};

const TYPE_FALLBACK_COLOR = {
    Character: '#7c3aed',
    Place: '#059669'
};

const CustomTextArea = ({
    value,
    onChange,
    placeholder = "",
    className = "",
    style = {},
    rows = 3,
    autoResize = false,
    ...props
}) => {
    const { characters, locations } = useStore();
    const [showMentions, setShowMentions] = useState(false);
    const [mentionQuery, setMentionQuery] = useState('');
    const [mentionIndex, setMentionIndex] = useState(0);
    const [cursorPos, setCursorPos] = useState(null);
    const [scrollTop, setScrollTop] = useState(0);
    const textareaRef = useRef(null);

    const syncAutoHeight = (textarea) => {
        if (!textarea || !autoResize) return;
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    };

    useEffect(() => {
        syncAutoHeight(textareaRef.current);
    }, [value, autoResize]);

    const mentionSources = useMemo(() => {
        const items = [];
        characters.forEach((c) => {
            if (!c.name) return;
            items.push({
                id: `char_${c.id}`,
                type: 'Character',
                name: c.name,
                color: c.color || TYPE_FALLBACK_COLOR.Character
            });
            if (Array.isArray(c.aliases)) {
                c.aliases
                    .filter((alias) => typeof alias === 'string' && alias.trim())
                    .forEach((alias, index) => {
                        items.push({
                            id: `char_alias_${c.id}_${index}`,
                            type: 'Character',
                            name: alias.trim(),
                            color: c.color || TYPE_FALLBACK_COLOR.Character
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
                color: l.color || TYPE_FALLBACK_COLOR.Place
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

    const highlightedMarkup = useMemo(() => buildHighlightHtml(value || '', mentionMatches), [value, mentionMatches]);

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

    const structuralWrapperClasses = `relative flex flex-col ${className.includes('flex-1') ? 'flex-1' : ''} ${className.includes('w-full') ? 'w-full' : ''}`;
    const textAreaClassName = `custom-mention-textarea w-full ${autoResize ? 'h-auto overflow-hidden' : 'h-full'} bg-transparent border-none resize-none focus:ring-0 focus:outline-none transition-all nodrag ${className
        .replace('flex-1', '')
        .replace('w-full', '')
        .trim()}`;

    const textareaStyle = {
        ...style,
        color: 'transparent',
        background: 'transparent',
        caretColor: 'var(--text-primary, #1f2937)',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
        position: 'relative',
        zIndex: 1
    };

    const overlayStyle = {
        fontFamily: style.fontFamily || 'inherit',
        fontSize: style.fontSize || 'inherit',
        lineHeight: style.lineHeight || '1.5',
        transform: `translateY(${-scrollTop}px)`,
        padding: 0
    };

    return (
        <div className={structuralWrapperClasses}>
            <div
                className="mention-overlay absolute inset-0 pointer-events-none z-0 whitespace-pre-wrap break-words"
                style={overlayStyle}
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: highlightedMarkup }}
            />
            <textarea
                ref={textareaRef}
                value={value ?? ''}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onScroll={handleScroll}
                placeholder={placeholder}
                className={textAreaClassName}
                style={textareaStyle}
                rows={rows}
                {...props}
            />
            {showMentions && filteredItems.length > 0 && (
                <div
                    className="absolute z-50 bg-white border border-gray-100 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] w-64 max-h-48 overflow-y-auto mt-2"
                    style={{ top: '100%', left: 0 }}
                >
                    {filteredItems.map((item, idx) => (
                        <div
                            key={item.id}
                            className={`px-3 py-2 cursor-pointer flex items-center justify-between text-sm ${idx === mentionIndex ? 'bg-theme-accent/10 text-theme-accent' : 'text-gray-700 hover:bg-gray-50'}`}
                            onClick={() => insertMention(item)}
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span className="font-medium">{item.name}</span>
                            </div>
                            <span className="text-[10px] uppercase text-gray-400 font-bold">{item.type}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CustomTextArea;
