import { Box, Button, Collapse, Grid, MenuItem, Paper, Stack, TextField, Typography } from "../../../shared/ui/piezas"
import { FilterList as FilterListIcon, Search as SearchIcon } from "../../../shared/ui/iconos"

import { TODOS } from "../../../entities/expense"
import { COLOR } from "../../../shared/ui/tokens"
import { Insignia } from "../../../shared/ui/controles/insignia"
import { money, moneyMXN } from "../estilos"

const CUARTO = { xs: 12, sm: 6, md: 3 }

/**
 * Un selector de filtro; la opción que no filtra se lee «Todos» o «Todas».
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.etiqueta Nombre del filtro.
 * @param {string} props.valor Lo elegido.
 * @param {Array.<string>} props.opciones Las opciones.
 * @param {Function} props.onChange Recibe la opción elegida.
 * @param {string} [props.sinFiltro='Todos'] Cómo se lee la opción que no filtra.
 * @param {boolean} [props.deshabilitado] Si no se puede usar.
 * @param {string} [props.ayuda] Nota bajo el campo.
 * @returns {object} El selector renderizado.
 */
function SelectorFiltro({ etiqueta, valor, opciones, onChange, sinFiltro = "Todos", deshabilitado, ayuda }) {
  return (
    <TextField
      select
      size="small"
      fullWidth
      label={etiqueta}
      value={valor}
      disabled={deshabilitado}
      helperText={ayuda}
      onChange={(e) => onChange(e.target.value)}
    >
      {opciones.map((opcion) => (
        <MenuItem key={opcion} value={opcion}>
          {opcion === TODOS ? sinFiltro : opcion}
        </MenuItem>
      ))}
    </TextField>
  )
}

/**
 * Cuántos gastos se están mirando y cuánto suman, en las dos monedas.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.totales `{cuantos, usd, mxn, sinConversion}`.
 * @returns {object} El resumen renderizado.
 */
function Totales({ totales }) {
  return (
    <Stack direction="row" alignItems="baseline" flexWrap="wrap" gap={2.5} sx={{ ml: "auto", color: COLOR.TEXTO_SUAVE }}>
      <Typography variant="body2">
        {totales.cuantos} gasto{totales.cuantos === 1 ? "" : "s"}
        {totales.sinConversion > 0 && ` · ${totales.sinConversion} sin conversión a pesos`}
      </Typography>
      <Typography variant="body2">
        USD <Box component="strong" sx={{ ml: 0.5, color: COLOR.TINTA, fontWeight: 650 }}>{money(totales.usd)}</Box>
      </Typography>
      <Typography variant="body2">
        MXN <Box component="strong" sx={{ ml: 0.5, color: COLOR.TINTA, fontWeight: 650 }}>{moneyMXN(totales.mxn)}</Box>
      </Typography>
    </Stack>
  )
}

/**
 * La barra de filtros del Expense Manager, con lo que suman los gastos a la vista.
 *
 * Los tres selectores de clasificación van encadenados: elegir un tipo acota
 * las categorías, y elegir una categoría acota las subcategorías. El de
 * subcategoría siempre está, apagado mientras no haya de dónde elegir, para que
 * los campos no se muevan de lugar.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.filtros Lo que hay puesto.
 * @param {Function} props.onFiltroChange Recibe `(campo, valor)`.
 * @param {Function} props.onLimpiar Vacía todos los filtros.
 * @param {boolean} props.abiertos Si el panel está desplegado.
 * @param {Function} props.onAlternar Pliega o despliega el panel.
 * @param {number} props.activos Cuántos filtros están puestos.
 * @param {object} props.opciones Los catálogos ya acotados.
 * @param {(object|null)} [props.totales] Lo que suman los gastos a la vista.
 * @returns {object} La barra renderizada.
 */
export function FiltrosGastos({
  filtros,
  onFiltroChange,
  onLimpiar,
  abiertos,
  onAlternar,
  activos,
  opciones,
  totales,
}) {
  const { paises, tipos, categorias, subcategorias } = opciones
  const sinCategoria = filtros.filterCategory === TODOS
  const haySubcategorias = subcategorias.length > 0
  const texto = (campo) => ({
    size: "small",
    fullWidth: true,
    value: filtros[campo],
    onChange: (e) => onFiltroChange(campo, e.target.value),
  })
  const seleccion = (campo) => ({
    valor: filtros[campo],
    onChange: (valor) => onFiltroChange(campo, valor),
  })

  return (
    <>
      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5} sx={{ mb: 2 }}>
        <Button variant="outlined" startIcon={<FilterListIcon />} aria-expanded={abiertos} onClick={onAlternar}>
          {abiertos ? "Ocultar filtros" : "Mostrar filtros"}
          {activos > 0 && <Insignia tono="marca">{activos}</Insignia>}
        </Button>
        {activos > 0 && <Button onClick={onLimpiar}>Limpiar filtros</Button>}
        {totales && <Totales totales={totales} />}
      </Stack>

      <Collapse in={abiertos}>
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Grid container spacing={2}>
            <Grid size={CUARTO}>
              <TextField
                label="Buscar"
                placeholder="ID, país, moneda…"
                InputProps={{ startAdornment: <SearchIcon fontSize="small" /> }}
                {...texto("search")}
              />
            </Grid>
            <Grid size={CUARTO}>
              <TextField label="Descripción" placeholder="Llantas, aceite, filtro…" {...texto("filterDescription")} />
            </Grid>
            <Grid size={CUARTO}>
              <SelectorFiltro etiqueta="País" opciones={paises} {...seleccion("filterCountry")} />
            </Grid>
            <Grid size={CUARTO}>
              <SelectorFiltro etiqueta="Tipo de gasto" opciones={tipos} {...seleccion("filterType")} />
            </Grid>
            <Grid size={CUARTO}>
              <SelectorFiltro etiqueta="Categoría" sinFiltro="Todas" opciones={categorias} {...seleccion("filterCategory")} />
            </Grid>
            <Grid size={CUARTO}>
              <SelectorFiltro
                etiqueta="Subcategoría"
                sinFiltro={sinCategoria ? "Elige una categoría primero" : "Todas"}
                opciones={[TODOS, ...subcategorias]}
                deshabilitado={!haySubcategorias}
                ayuda={!sinCategoria && !haySubcategorias ? `"${filtros.filterCategory}" no tiene subcategorías` : undefined}
                {...seleccion("filterSubcategory")}
              />
            </Grid>
            <Grid size={CUARTO}>
              <TextField label="Fecha inicio" type="date" {...texto("startDate")} />
            </Grid>
            <Grid size={CUARTO}>
              <TextField label="Fecha fin" type="date" {...texto("endDate")} />
            </Grid>
          </Grid>
        </Paper>
      </Collapse>
    </>
  )
}
