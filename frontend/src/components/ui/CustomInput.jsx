import React from 'react';

const CustomInput = ({ value, onChange, placeholder = "", className = "", style = {} }) => {
    return (
        <input
            type="text"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={`bg-transparent border-none focus:ring-0 p-0 focus:outline-none transition-all ${className} nodrag`}
            style={style}
        />
    );
};

export default CustomInput;
