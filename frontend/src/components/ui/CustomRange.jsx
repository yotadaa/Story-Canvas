import React from 'react';

const CustomRange = ({ className = "", ...props }) => {
    return (
        <input
            type="range"
            className={`w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 ${className}`}
            {...props}
        />
    );
};

export default CustomRange;
