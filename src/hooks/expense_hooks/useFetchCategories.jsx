import { postConReintento } from '../../utils/peticionConReintento';
import { useListaGuardada } from '../useListaGuardada';

const VACIO = [];

const pedirCategorias = async () => {
  const formData = new FormData();
  formData.append('op', 'getCategories');
  const data = await postConReintento(`${import.meta.env.VITE_API_HOST}/save_expense.php`, formData);
  if (data.status !== 'success' || !Array.isArray(data.data)) {
    throw new Error(data.message || 'Error al obtener las categorías de mantenimiento');
  }
  return data.data.map(({ value, label, id_tipo_gasto }) => ({ value, label, id_tipo_gasto }));
};

function useFetchCategories() {
  const { datos, cargando, error, recargar } = useListaGuardada('catalogo-categorias-gasto', pedirCategorias);
  return {
    maintenanceCategories: datos ?? VACIO,
    loading: cargando,
    error: error && 'Error de red al obtener las categorías',
    refetch: recargar,
  };
}

export default useFetchCategories;
