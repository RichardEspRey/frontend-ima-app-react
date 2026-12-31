import { postConReintento } from '../../utils/peticionConReintento';
import { mensajeDeError } from '../../utils/errores';
import { useListaGuardada } from '../useListaGuardada';

const VACIO = [];

const pedirTipos = async () => {
    const formData = new FormData();
    formData.append('op', 'getExpenseTypes');
    const result = await postConReintento(`${import.meta.env.VITE_API_HOST}/save_expense.php`, formData);
    if (result.status !== 'success') throw new Error(result.message || 'Error fetching expense types');
    return result.data;
};

const useFetchExpenseTypes = () => {
    const { datos, cargando, error, recargar } = useListaGuardada('catalogo-tipos-gasto', pedirTipos);
    return { expenseTypes: datos ?? VACIO, loading: cargando, error: error && mensajeDeError(error), refetch: recargar };
};

export default useFetchExpenseTypes;
