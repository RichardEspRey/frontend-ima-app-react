import React, { useState } from "react";
import { Box, Avatar, Typography, Stack, Paper, Menu, Button, Divider, ButtonBase } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { gestionaAccesos, iniciales, nombreDeRol } from "../entities/user";
import { GESTOR_ACCESOS_DRIVERS } from "../config/menuConfig";
import { CampanaNotificaciones } from "../features/notifications";
import { COLOR, TINTE } from "../shared/ui/tokens";

const AVATAR_SX = {
  background: `linear-gradient(135deg, ${COLOR.TINTA_CLARA} 0%, ${COLOR.TINTA} 100%)`,
  color: "white",
  fontWeight: 800,
};

/**
 * Encabezado de la app: la campana y el menú de la cuenta, que se abre al picar el nombre
 * (como el de Chrome) con «Ver mi perfil» y «Cerrar sesión».
 *
 * @returns {JSX.Element} El encabezado.
 */
const Header = () => {
  const { user, logout, userPermissions } = useAuthStore();
  const navigate = useNavigate();
  const [ancla, setAncla] = useState(null);
  const abierto = Boolean(ancla);

  const userName = user?.name || "Cargando...";
  const rol = nombreDeRol(user?.tipo_usuario, {
    gestionaAccesos: gestionaAccesos(userPermissions?.[GESTOR_ACCESOS_DRIVERS.featureKey]),
  });

  const cerrar = () => setAncla(null);
  const verPerfil = () => {
    cerrar();
    navigate("/perfil");
  };
  const salir = () => {
    cerrar();
    logout();
  };

  return (
    <Paper
      square
      elevation={0}
      sx={{
        height: 70,
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        px: 4,
        bgcolor: COLOR.BLANCO,
        borderBottom: `1px solid ${COLOR.BORDE}`,
        zIndex: 10,
      }}
    >
      <Stack direction="row" spacing={2} alignItems="center">
        <CampanaNotificaciones />

        <ButtonBase
          onClick={(e) => setAncla(e.currentTarget)}
          aria-haspopup="menu"
          aria-expanded={abierto}
          aria-label="Abrir menú de la cuenta"
          sx={{
            borderRadius: 999,
            pl: 1.5,
            pr: 0.75,
            py: 0.5,
            mr: -1,
            gap: 1.5,
            bgcolor: abierto ? COLOR.RELLENO : "transparent",
            transition: "background-color 0.15s",
            "&:hover": { bgcolor: COLOR.RELLENO },
          }}
        >
          <Box sx={{ textAlign: "right" }}>
            <Typography variant="subtitle2" fontWeight={800} color={COLOR.TINTA} lineHeight={1.2}>
              {userName}
            </Typography>
            <Typography variant="caption" color={COLOR.APAGADO} fontWeight={700} sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {rol}
            </Typography>
          </Box>
          <Avatar sx={{ ...AVATAR_SX, width: 40, height: 40, boxShadow: "0 2px 4px rgba(15, 23, 42, 0.2)" }}>
            {iniciales(user?.name)}
          </Avatar>
          <KeyboardArrowDownIcon
            fontSize="small"
            sx={{ color: COLOR.TENUE, transition: "transform 0.2s", transform: abierto ? "rotate(180deg)" : "none" }}
          />
        </ButtonBase>

        <Menu
          anchorEl={ancla}
          open={abierto}
          onClose={cerrar}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{
            paper: {
              elevation: 0,
              sx: {
                mt: 1,
                width: 300,
                borderRadius: 4,
                border: `1px solid ${COLOR.BORDE}`,
                boxShadow: "0 16px 40px rgba(15, 23, 42, 0.14)",
                overflow: "hidden",
              },
            },
            list: { sx: { p: 0 } },
          }}
        >
          <Box sx={{ px: 3, pt: 3, pb: 2.5, textAlign: "center", bgcolor: COLOR.LIENZO }}>
            <Avatar sx={{ ...AVATAR_SX, width: 72, height: 72, mx: "auto", fontSize: "1.6rem" }}>
              {iniciales(user?.name)}
            </Avatar>
            <Typography fontWeight={800} color={COLOR.TINTA} sx={{ mt: 1.5, fontSize: "1.05rem" }}>
              ¡Hola, {String(user?.name || "").split(/\s+/)[0] || "de nuevo"}!
            </Typography>
            {user?.username && (
              <Typography variant="body2" color={COLOR.APAGADO} noWrap>
                {user.username}
              </Typography>
            )}
            <Box
              component="span"
              sx={{
                display: "inline-block",
                mt: 1,
                px: 1.25,
                py: 0.25,
                borderRadius: 999,
                fontSize: "0.7rem",
                fontWeight: 800,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                bgcolor: TINTE.INDIGO.borde,
                color: TINTE.INDIGO.texto,
              }}
            >
              {rol}
            </Box>
            <Box sx={{ mt: 2 }}>
              <Button
                variant="outlined"
                startIcon={<PersonOutlineIcon />}
                onClick={verPerfil}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 999,
                  px: 2.5,
                  color: COLOR.TINTA,
                  borderColor: COLOR.BORDE_FUERTE,
                  "&:hover": { borderColor: COLOR.TINTA, bgcolor: COLOR.BLANCO },
                }}
              >
                Ver mi perfil
              </Button>
            </Box>
          </Box>
          <Divider />
          <Box sx={{ p: 1 }}>
            <Button
              fullWidth
              startIcon={<LogoutIcon />}
              onClick={salir}
              sx={{
                justifyContent: "flex-start",
                textTransform: "none",
                fontWeight: 700,
                borderRadius: 2,
                px: 2,
                py: 1,
                color: COLOR.PELIGRO,
                "&:hover": { bgcolor: COLOR.PELIGRO_FONDO },
              }}
            >
              Cerrar sesión
            </Button>
          </Box>
        </Menu>
      </Stack>
    </Paper>
  );
};

export default Header;
