import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import { Box, InputLabel } from '@/components/ui/piezas';

const customSelectStyles = {
    dropdownIndicator: (base) => ({ ...base, padding: 7 }),
    clearIndicator: (base) => ({ ...base, padding: 7 }),
    control: (provided) => ({
        ...provided,
        padding: 0,
        borderRadius: '5px',
        border: '1px solid var(--line-strong)',
        fontSize: '0.8125rem',
        minHeight: 36,
    }),
    menu: (provided) => ({
        ...provided,
        zIndex: 9999, 
    }),
};

const ExpenseSelect = ({ label, isCreatable = false, ...props }) => {
    const Component = isCreatable ? CreatableSelect : Select;
    return (
        <Box sx={{ mb: 2 }}>
            <InputLabel sx={{ fontWeight: 600, mb: 0.5, fontSize: '0.9rem', color: 'text.primary' }}>{label}</InputLabel>
            <Component
                styles={customSelectStyles}
                {...props}
            />
        </Box>
    );
};

export default ExpenseSelect;