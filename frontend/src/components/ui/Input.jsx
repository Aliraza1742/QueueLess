import React from "react";

const Input = ({ 
  label, 
  id, 
  type = "text", 
  placeholder, 
  value, 
  onChange, 
  error, 
  required = false,
  className = "",
  icon: Icon
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      {label && (
        <label 
          htmlFor={id} 
          className="block text-sm font-medium text-text-secondary pl-1"
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative group">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 peer-focus:text-primary transition-colors">
            <Icon size={20} />
          </div>
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={`
            w-full bg-white border border-border rounded-xl py-3 px-4 transition-all duration-200
            ${Icon ? "pl-11" : "px-4"}
            focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none
            ${error ? "border-red-500 ring-red-500/10" : "hover:border-gray-400"}
            placeholder:text-gray-400
          `}
        />
      </div>
      {error && <p className="text-sm text-red-500 pl-1">{error}</p>}
    </div>
  );
};

export default Input;
