import {api} from "@/services/api.js";
import {useQuery} from "@tanstack/react-query";
import {useInfoMutation} from "@/services/query.js";

export async function getSettings() {
    const res = await api.get('admin/settings')
    return res.data
}

export async function updateSettings(data) {
    const res = await api.patch('admin/settings', data)
    return {...res.data, message: 'Sozlamalar saqlandi'}
}

export const useGetSettings = () => useQuery({queryKey: ['settings'], queryFn: getSettings})
export const useUpdateSettings = () => useInfoMutation({queryKey: ['settings'], mutationFn: updateSettings})
