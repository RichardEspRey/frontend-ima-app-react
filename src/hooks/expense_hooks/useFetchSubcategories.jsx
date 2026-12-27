import { useEffect } from 'react';
import { postConReintento } from '../../utils/peticionConReintento';
import { avisarFallo } from '../../utils/avisarFallo';
import { useListaGuardada } from '../useListaGuardada';

const VACIO = [];

const pedirSubcategorias = async () => {
    const formData = new FormData();
    formData.append('op', 'getAllSubcategories');
    const result = await postConReintento(`${import.meta.env.VITE_API_HOST}/save_expense.php`, formData);
    if (result.status !== 'success') throw new Error(result.message || 'Error al obtener las subcategorías');
    return result.data;
};

const useFetchSubcategories = () => {
    const { datos, cargando, error, recargar } = useListaGuardada('catalogo-subcategorias-gasto', pedirSubcategorias);

    useEffect(() => {
        if (error) avisarFallo('No se pudieron cargar las subcategorías', error);
    }, [error]);

    return { subcategories: datos ?? VACIO, loading: cargando, refetch: recargar };
};

export default useFetchSubcategories;
