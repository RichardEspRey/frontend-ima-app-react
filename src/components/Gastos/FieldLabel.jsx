import { Typography } from '@/components/ui/piezas';

const FieldLabel = ({ children }) => (
  <Typography
    variant="caption"
    sx={{ display: 'block', mb: 0.5, color: 'var(--fg-muted)', fontWeight: 600, fontSize: '0.75rem' }}
  >
    {children}
  </Typography>
);

export default FieldLabel;
