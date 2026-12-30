import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Box, Stack, Typography } from "../../shared/ui/piezas";
import { NuevaOrdenManual, PanelInspecciones, PanelPendientes } from "../../features/maintenance";
import TablaOrdenes from "../../features/service-order/ui/TablaOrdenes.jsx";
import {
  COLOR,
  PAGE_SHELL_SX,
  PAGE_TITLE_SX,
  Pestanas,
} from "../../shared/ui";

const PESTANAS = [
  { id: "inspecciones", etiqueta: "Inspecciones" },
  { id: "pendientes", etiqueta: "Reparaciones pendientes" },
  { id: "ordenes", etiqueta: "Órdenes de servicio" },
];

/**
 * El mantenimiento entero, de la inspección a la orden, en una sola pantalla.
 *
 * Las pestañas contestan preguntas distintas: qué reportaron los operadores
 * (con las inspecciones sin fallas y los viajes sin inspección dentro), qué le
 * debemos a cada unidad, y qué se mandó a reparar. Antes eso vivía en dos
 * pantallas y un Excel.
 *
 * Se montan de forma perezosa: cada panel pide sus datos cuando se abre. La
 * pestaña va en la URL (`?pestana=ordenes`) para que editar una orden regrese a
 * la lista de órdenes y no a las inspecciones.
 *
 * @returns {object} La pantalla.
 */
const MantenimientoPage = () => {
  const [parametros, setParametros] = useSearchParams();
  const pedida = parametros.get("pestana");
  const pestana = PESTANAS.some((p) => p.id === pedida)
    ? pedida
    : PESTANAS[0].id;
  const [version, setVersion] = useState(0);
  const setPestana = (valor) =>
    setParametros({ pestana: valor }, { replace: true });

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" flexWrap="wrap" gap={2}>
        <Typography
          variant="h4"
          component="h1"
          fontWeight={650}
          color={COLOR.TINTA}
          sx={PAGE_TITLE_SX}
        >
          Correctivos
        </Typography>
        {pestana === "ordenes" ? (
          <NuevaOrdenManual onCreada={() => setVersion((previa) => previa + 1)} />
        ) : null}
      </Stack>

      <Pestanas
        valor={pestana}
        onChange={setPestana}
        pestanas={PESTANAS}
        sx={{ mb: 3 }}
      />

      {pestana === "inspecciones" ? <PanelInspecciones /> : null}
      {pestana === "pendientes" ? <PanelPendientes /> : null}
      {pestana === "ordenes" ? <TablaOrdenes version={version} /> : null}
    </Box>
  );
};

export default MantenimientoPage;
