import React from 'react';

interface SelectInputProps {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: string[];
  placeholder: string;
  disabled?: boolean;
}

const SelectInput: React.FC<SelectInputProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
}) => {
  return (
    <div>
      <label htmlFor={label} className="block text-xs font-semibold text-indigo-200 uppercase tracking-wider mb-2">
        {label}
      </label>
      <div className="relative">
        <select
          id={label}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className="block w-full pl-3 pr-10 py-3 text-base border-gray-600 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg bg-slate-800/50 text-white border border-slate-700/50 backdrop-blur-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:bg-slate-800/80"
        >
          <option value="" className="text-gray-500">{placeholder}</option>
          {options.map((option) => (
            <option key={option} value={option} className="bg-slate-800 text-white">
              {option}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default SelectInput;