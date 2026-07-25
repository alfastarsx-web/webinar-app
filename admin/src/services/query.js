import {QueryClient, useMutation, useQueryClient} from "@tanstack/react-query";
import {toaster} from "@/services/toaster.js";

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: false,
        },
    },
})

// ai.myteacher.uz admin bilan bir xil: toast + query invalidatsiya bilan mutation.
export const useInfoMutation = ({queryKey, mutationFn, onSuccess, onError, successMessage}) => {
    const client = useQueryClient()

    return useMutation({
        mutationFn,
        onSuccess: async (data) => {
            if (queryKey) await client.invalidateQueries({queryKey, exact: false})

            const message = data?.message ?? successMessage
            if (message) {
                toaster.add({name: `success-${Date.now()}`, content: message, theme: 'success', timeout: 3000})
            }
            if (onSuccess) onSuccess(data)
        },
        onError: (error) => {
            const message = error?.response?.data?.message ?? error?.message
            if (message) {
                toaster.add({
                    name: `error-${Date.now()}`,
                    content: Array.isArray(message) ? message.join(', ') : message,
                    theme: 'danger',
                    timeout: 5000,
                })
            }
            if (onError) onError(error)
        },
    })
}
