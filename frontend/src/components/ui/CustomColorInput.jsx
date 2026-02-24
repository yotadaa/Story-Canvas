import React from 'react';

const CustomColorInput = ({ value, onChange, className = "", ...props }) => {
    return (
        <input
            type="color"
            value={value}
            onChange={onChange}
            className={`h-10 w-12 p-1 bg-white border border-gray-100 rounded-xl cursor-pointer ${className}`}
            {...props}
        />
    );
};

export default CustomColorInput;
