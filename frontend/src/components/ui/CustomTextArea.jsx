import React, { useState, useRef } from 'react';
import useStore from '../../store/useStore';

const CustomTextArea = ({ value, onChange, placeholder = "", className = "", style = {}, rows = 3 }) => {
    const { characters, locations } = useStore();
    const [showMentions, setShowMentions] = useState(false);
    const [mentionQuery, setMentionQuery] = useState('');
    const [mentionIndex, setMentionIndex] = useState(0);
    const [cursorPos, setCursorPos] = useState(null);
    const textareaRef = useRef(null);

    const allItems = [
        ...characters.map(c => ({ type: 'Character', name: c.name, id: `char_${c.id}` })),
        ...locations.map(l => ({ type: 'Location', name: l.name, id: `loc_${l.id}` }))
    ];

    const filteredItems = mentionQuery
        ? allItems.filter(item => item.name.toLowerCase().includes(mentionQuery.toLowerCase()))
        : allItems;

    const insertMention = (item) => {
        if (!cursorPos) return;
        const beforeClick = value.substring(0, cursorPos.start);
        const afterClick = value.substring(cursorPos.end);

        const insertedText = `@${item.name} `;
        const newValue = beforeClick + insertedText + afterClick;

        const event = { target: { value: newValue } };
        onChange(event);
        setShowMentions(false);
        setMentionQuery('');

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
                setMentionIndex(prev => (prev + 1) % filteredItems.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setMentionIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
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

        // Find if typing mention (@word)
        const textBeforeCursor = val.substring(0, curPos);
        const segments = textBeforeCursor.split(/[\s\n]/);
        const lastWord = segments[segments.length - 1];

        if (lastWord.startsWith('@')) {
            setShowMentions(true);
            setMentionQuery(lastWord.substring(1));
            setCursorPos({ start: curPos - lastWord.length, end: curPos });
            setMentionIndex(0);
        } else {
            setShowMentions(false);
        }

        onChange(e);
    };

    return (
        <div className={`relative flex flex-col ${className.includes('flex-1') ? 'flex-1' : ''} ${className.includes('w-full') ? 'w-full' : ''}`}>
            <textarea
                ref={textareaRef}
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className={`w-full h-full bg-transparent border-none resize-none focus:ring-0 focus:outline-none transition-all ${className.replace('flex-1', '').replace('w-full', '')} nodrag`}
                style={style}
                rows={rows}
            />
            {showMentions && filteredItems.length > 0 && (
                <div
                    className="absolute z-50 bg-white border border-gray-100 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] w-64 max-h-48 overflow-y-auto"
                    style={{ top: '100%', left: 0 }}
                >
                    {filteredItems.map((item, idx) => (
                        <div
                            key={item.id}
                            className={`px-3 py-2 cursor-pointer flex items-center justify-between text-sm ${idx === mentionIndex ? 'bg-theme-accent/10 text-theme-accent' : 'text-gray-700 hover:bg-gray-50'}`}
                            onClick={() => insertMention(item)}
                        >
                            <span className="font-medium">{item.name}</span>
                            <span className="text-[10px] uppercase text-gray-400 font-bold">{item.type}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CustomTextArea;
