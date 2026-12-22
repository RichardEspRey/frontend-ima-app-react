import { Grid, Card, CardContent, Stack, Typography, Box, TextField, InputAdornment } from "@mui/material";
import { Person as PersonIcon, LocalShipping as LocalShippingIcon, AttachMoney as AttachMoneyIcon } from '../ui/iconos';

const TicketInfoCards = ({ driverName, unidad, customRate, setCustomRate }) => {
  return (
    <Grid container spacing={3} mb={4}>
      <Grid size={{ xs: 12, md: 8 }}>
          <Card variant="outlined" sx={{ bgcolor: 'var(--surface-2)', height: '100%' }}>
              <CardContent>
                  <Grid container spacing={2}>
                      <Grid size={{ xs: 6 }}>
                          <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                              <PersonIcon color="action" fontSize="small" />
                              <Typography variant="caption" textTransform="uppercase" fontWeight={600} color="text.secondary">Conductor</Typography>
                          </Stack>
                          <Typography variant="h6" fontWeight={600}>{driverName}</Typography>
                      </Grid>
                      <Grid size={{ xs: 6 }}>
                          <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                              <LocalShippingIcon color="action" fontSize="small" />
                              <Typography variant="caption" textTransform="uppercase" fontWeight={600} color="text.secondary">Unidad</Typography>
                          </Stack>
                          <Typography variant="h6" fontWeight={600}>{unidad}</Typography>
                      </Grid>
                  </Grid>
              </CardContent>
          </Card>
      </Grid>
      
      <Grid size={{ xs: 12, md: 4 }}>
            <Card variant="outlined" sx={{ height: '100%', borderColor: 'primary.light', bgcolor: 'var(--c-e3f2fd)' }}>
              <CardContent>
                  <Typography variant="caption" textTransform="uppercase" fontWeight={600} color="primary.main">Tarifa por Milla</Typography>
                  <Box mt={1}>
                      <TextField 
                          value={customRate}
                          onChange={(e) => setCustomRate(e.target.value)}
                          type="number"
                          fullWidth
                          size="small"
                          InputProps={{
                              startAdornment: <InputAdornment position="start"><AttachMoneyIcon fontSize="small"/></InputAdornment>,
                              style: { fontWeight: 600, fontSize: '1.2rem', backgroundColor: 'var(--surface)' }
                          }}
                      />
                  </Box>
              </CardContent>
            </Card>
      </Grid>
    </Grid>
  );
};

export default TicketInfoCards;