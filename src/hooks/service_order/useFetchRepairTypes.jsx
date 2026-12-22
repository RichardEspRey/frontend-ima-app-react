import { useState, useEffect } from 'react';
import { avisarFallo } from '../../shared/ui'

const useFetchRepairTypes = () => {
    const apiHost = import.meta.env.VITE_API_HOST;
    
    const [repairTypes, setRepairTypes] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchTypes = async () => {
        setLoading(true);
        const formData = new FormData();
        formData.append('op', 'getRepairTypes'); 

        try {
            const response = await fetch(`${apiHost}/service_order.php`, {
                method: 'POST',
                body: formData,
            });
            const result = await response.json();
            if (result.status === 'success') {
                setRepairTypes(result.data);
            }
        } catch (error) { avisarFallo('No se pudieron cargar los tipos de reparación', error) } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTypes();
    }, []);

    return { 
        repairTypes, 
        loadingRepairTypes: loading,
        refetchRepairTypes: fetchTypes
    };
};

export default useFetchRepairTypes;