import {useQuery} from "@tanstack/react-query";
import {useInfoMutation} from "@/services/query.js";
import {
    createWebinar,
    deleteWebinar,
    endWebinar,
    getWebinar,
    getWebinars,
    startWebinar,
    updateWebinar,
} from "@/services/webinar/api.js";

export const useGetWebinars = (status) => useQuery({
    queryKey: ['webinars', status ?? 'all'],
    queryFn: () => getWebinars(status),
})

export const useGetWebinar = (id) => useQuery({
    queryKey: ['webinar', id],
    queryFn: () => getWebinar(id),
    enabled: !!id,
})

export const useCreateWebinar = () => useInfoMutation({queryKey: ['webinars'], mutationFn: createWebinar})
export const useUpdateWebinar = () => useInfoMutation({
    queryKey: ['webinars'],
    mutationFn: ({id, data}) => updateWebinar(id, data),
})
export const useStartWebinar = () => useInfoMutation({queryKey: ['webinars'], mutationFn: startWebinar})
export const useEndWebinar = () => useInfoMutation({queryKey: ['webinars'], mutationFn: endWebinar})
export const useDeleteWebinar = () => useInfoMutation({queryKey: ['webinars'], mutationFn: deleteWebinar})
