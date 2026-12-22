import { forwardRef } from 'react';
import { SvgIcon } from '@mui/material';

export const crearIcono = (Phosphor, weight = 'regular') => {
  const Glifo = forwardRef(function Glifo(props, ref) {
    const resto = { ...props };
    delete resto.ownerState;
    return <Phosphor ref={ref} weight={weight} {...resto} />;
  });
  const Icono = forwardRef(function Icono(props, ref) {
    return <SvgIcon ref={ref} component={Glifo} inheritViewBox {...props} />;
  });
  Icono.muiName = 'SvgIcon';
  return Icono;
};
