import React, { useMemo, useEffect, useCallback, useRef } from 'react';
import YooptaEditor, { createYooptaEditor, serializeTextNodes } from '@yoopta/editor';
import Paragraph from '@yoopta/paragraph';

// Generate a random ID for blocks
const generateId = () => Math.random().toString(36).substring(2, 9);

const insertParagraphs = (editor, text = '') => {
    try {
        const lines = text.length ? text.split('\n') : [''];
        const newValue = {};

        lines.forEach((line, index) => {
            const blockId = generateId();
            newValue[blockId] = {
                id: blockId,
                type: 'Paragraph',
                meta: { order: index, depth: 0 },
                value: [
                    {
                        id: generateId(),
                        type: 'paragraph',
                        children: [{ text: line }]
                    }
                ]
            };
        });

        editor.setEditorValue(newValue);
    } catch (err) {
        console.warn('Yoopta update bypassed to prevent crash:', err);
    }
};

const YooptaEditorField = ({
    value = '',
    initialValue = null,
    rawMode = false,
    onChange,
    placeholder = '',
    className = '',
    ...props
}) => {
    const editor = useMemo(() => createYooptaEditor(), []);
    const lastValueRef = useRef(rawMode ? initialValue : value);
    const isReady = useRef(false);

    const triggerChange = useCallback(
        (nextValue) => {
            if (rawMode) {
                lastValueRef.current = nextValue;
                if (typeof onChange === 'function') {
                    onChange(nextValue);
                }
                return;
            }

            const text = serializeTextNodes(nextValue);
            lastValueRef.current = text;
            if (typeof onChange === 'function') {
                onChange({ target: { value: text } });
            }
        },
        [onChange, rawMode]
    );

    const handleChange = (nextValue) => {
        triggerChange(nextValue);
    };

    // On mount or external value change (e.g., AI suggestion append)
    useEffect(() => {
        if (!editor || rawMode) return;
        const normalized = value ?? '';

        // Skip if the internal state matches the new prop value to avoid cursor jump
        if (isReady.current && lastValueRef.current === normalized) return;

        insertParagraphs(editor, normalized);
        lastValueRef.current = normalized;
        isReady.current = true;
    }, [value, editor, rawMode]);

    return (
        <YooptaEditor
            editor={editor}
            plugins={[Paragraph]}
            className={className}
            placeholder={placeholder}
            onChange={handleChange}
            value={initialValue}
            autoFocus={false}
            selectionBoxRoot={false}
            {...props}
        />
    );
};

export default YooptaEditorField;
