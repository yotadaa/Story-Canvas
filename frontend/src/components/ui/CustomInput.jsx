import React from 'react';

const CustomInput = ({
    type = 'text',
    value,
    onChange,
    placeholder = "",
    className = "",
    style = {},
    ...props
}) => {
    return (
        <input
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={`bg-transparent border-none focus:ring-0 p-0 focus:outline-none transition-all ${className} nodrag`}
            style={style}
            {...props}
        />
    );
};

export default CustomInput;
