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
                <ChevronDown size={12} className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 5, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-45 bg-white/80 backdrop-blur-xl border border-white/40 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.12)] overscroll-contain z-9999 overflow-hidden p-1.5"
                    >
                        <div className="max-h-60 overflow-y-auto custom-scrollbar">
                            {options.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange({ target: { value: option.value } });
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left
                                        ${value === option.value
                                            ? 'bg-blue-600 text-white shadow-md'
                                            : 'text-gray-600 hover:bg-gray-100/50 hover:text-gray-900'}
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
