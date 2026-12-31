import React from 'react';
import { Select, CreatableSelect } from '@/components/ui/listaDesplegable';
import { InputLabel, Box } from '@/components/ui/piezas';
import { MensajeDeCampo } from '@/components/ui/campoValidado';

const selectStyles = {
    dropdownIndicator: (base) => ({ ...base, padding: 7 }),
    clearIndicator: (base) => ({ ...base, padding: 7 }),
    control: (provided, state) => ({
        ...provided,
        padding: 0,
        borderRadius: '6px',
        border: `1px solid ${state.selectProps['aria-invalid'] ? 'var(--red-600)' : 'var(--line-strong)'}`,
        fontSize: '0.8125rem',
        minHeight: 36,
    }),
    menu: (provided) => ({
        ...provided,
        zIndex: 9999,
        backgroundColor: 'var(--surface)',
        boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)',
    }),
    option: (provided, state) => ({
        ...provided,
        backgroundColor: state.isSelected ? 'var(--accion)' : state.isFocused ? 'var(--surface-3)' : null,
        color: state.isSelected ? 'white' : 'var(--fg)',
    }),
};

const SelectWrapper = ({ label, isCreatable, value, onChange, onCreateOption, options, isLoading, isDisabled, placeholder, error, recientes, formatCreateLabel = (v) => `Crear: "${v}"` }) => {
    const Component = isCreatable ? CreatableSelect : Select;

    return (
        <Box sx={{ mb: 2 }} data-error={error ? '' : undefined}>
            <InputLabel sx={{ fontWeight: 600, mb: 0.5, fontSize: '0.75rem', color: 'text.secondary' }}>{label}</InputLabel>
            <Component
                value={value}
                onChange={onChange}
                options={options}
                isLoading={isLoading}
                isDisabled={isDisabled}
                placeholder={placeholder}
                styles={selectStyles}
                recientes={recientes}
                isClearable
                aria-invalid={Boolean(error)}
                {...(isCreatable && { onCreateOption: onCreateOption, formatCreateLabel: formatCreateLabel })}
            />
            <MensajeDeCampo error={error} />
        </Box>
    );
};

export default SelectWrapper;