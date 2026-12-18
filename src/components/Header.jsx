import React, { useState } from "react";
import { Box, Avatar, Typography, Stack, Paper, Menu, Button, Divider, ButtonBase } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { gestionaAccesos, iniciales, nombreDeRol } from "../utils/perfil";
import { GESTOR_ACCESOS_DRIVERS } from "../config/menuConfig";
import NotificationBell from "./NotificationBell";

const AVATAR_SX = {
  background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
  color: "white",
  fontWeight: 800,
};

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
        bgcolor: "#ffffff",
        borderBottom: "1px solid #e2e8f0",
        zIndex: 10,
      }}
    >
      <Stack direction="row" spacing={2} alignItems="center">
        <NotificationBell />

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
            bgcolor: abierto ? "#f1f5f9" : "transparent",
            transition: "background-color 0.15s",
            "&:hover": { bgcolor: "#f1f5f9" },
          }}
        >
          <Box sx={{ textAlign: "right" }}>
            <Typography variant="subtitle2" fontWeight={800} color="#0f172a" lineHeight={1.2}>
              {userName}
            </Typography>
            <Typography variant="caption" color="#64748b" fontWeight={700} sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {rol}
            </Typography>
          </Box>
          <Avatar sx={{ ...AVATAR_SX, width: 40, height: 40, boxShadow: "0 2px 4px rgba(15, 23, 42, 0.2)" }}>
            {iniciales(user?.name)}
          </Avatar>
          <KeyboardArrowDownIcon
            fontSize="small"
            sx={{ color: "#94a3b8", transition: "transform 0.2s", transform: abierto ? "rotate(180deg)" : "none" }}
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
                border: "1px solid #e2e8f0",
                boxShadow: "0 16px 40px rgba(15, 23, 42, 0.14)",
                overflow: "hidden",
              },
            },
            list: { sx: { p: 0 } },
          }}
        >
          <Box sx={{ px: 3, pt: 3, pb: 2.5, textAlign: "center", bgcolor: "#f8fafc" }}>
            <Avatar sx={{ ...AVATAR_SX, width: 72, height: 72, mx: "auto", fontSize: "1.6rem" }}>
              {iniciales(user?.name)}
            </Avatar>
            <Typography fontWeight={800} color="#0f172a" sx={{ mt: 1.5, fontSize: "1.05rem" }}>
              ¡Hola, {String(user?.name || "").split(/\s+/)[0] || "de nuevo"}!
            </Typography>
            {user?.username && (
              <Typography variant="body2" color="#64748b" noWrap>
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
                bgcolor: "#e0e7ff",
                color: "#3730a3",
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
                  color: "#0f172a",
                  borderColor: "#cbd5e1",
                  "&:hover": { borderColor: "#0f172a", bgcolor: "#fff" },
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
                color: "#b91c1c",
                "&:hover": { bgcolor: "#fef2f2" },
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
