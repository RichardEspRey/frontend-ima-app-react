import { useState, useEffect, useCallback } from 'react';

import { postConReintento } from '../../utils/peticionConReintento';
import { avisarFallo } from '../../utils/avisarFallo';

// Este hook ahora trae TODAS las subcategorías de una vez.
const useFetchSubcategories = () => {
    const apiHost = import.meta.env.VITE_API_HOST;
    const [subcategories, setSubcategories] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchAllSubcategories = useCallback(async () => {
            const formData = new FormData();
            // La operación en PHP debe ser una que traiga todas las subcategorías
            formData.append('op', 'getAllSubcategories'); 

            try {
                const result = await postConReintento(`${apiHost}/save_expense.php`, formData);
                if (result.status === 'success') {
                    // Importante: La data de PHP debe incluir el ID de la categoría padre
                    // para poder filtrar. Ej: { value: 10, label: 'Sub X', id_categoria: 1 }
                    setSubcategories(result.data);
                }
            } catch (error) { avisarFallo('No se pudieron cargar las subcategorías', error); } finally {
                setLoading(false);
            }
    }, [apiHost]);

    useEffect(() => { fetchAllSubcategories(); }, [fetchAllSubcategories]);

    return { subcategories, loading, refetch: fetchAllSubcategories };
};

export default useFetchSubcategories;