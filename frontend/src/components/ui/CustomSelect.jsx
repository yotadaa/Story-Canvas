import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const CustomSelect = ({ value, onChange, options, placeholder = "Select...", className = "", labelStyle = {} }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);
    const selectedOption = options.find(opt => opt.value === value);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            // Use capture phase to ensure we catch the event before other handlers stop propagation
            document.addEventListener('pointerdown', handleClickOutside, true);
        }

        return () => {
            document.removeEventListener('pointerdown', handleClickOutside, true);
        };
    }, [isOpen]);

    return (
        <div ref={containerRef} className={`relative min-w-30 ${className} nodrag`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full h-full flex items-center justify-between gap-2 bg-transparent border-none focus:outline-none focus:ring-0 p-0 cursor-pointer"
            >
                <span className="truncate" style={labelStyle}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown size={12} className={`text-theme-text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 5, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-44 border border-[var(--surface-border)] rounded-lg shadow-[0_16px_32px_rgba(0,0,0,0.16)] overscroll-contain z-9999 overflow-hidden p-0.5 bg-white/50"
                    >
                        <div className="max-h-60 overflow-y-auto custom-scrollbar bg-theme-node backdrop-blur-[28px]">
                            {options.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange({ target: { value: option.value } });
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-all text-left
                                        ${value === option.value
                                            ? 'bg-theme-accent text-white'
                                            : 'text-theme-text-muted hover:bg-white/10 hover:text-theme-text'}
                                    `}
                                >
                                    <span className="truncate">{option.label}</span>
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CustomSelect;
