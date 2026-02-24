import React from 'react';

const CustomFileInput = ({ className = "", ...props }) => {
    return (
        <input
            type="file"
            className={className}
            {...props}
        />
    );
};

export default CustomFileInput;
