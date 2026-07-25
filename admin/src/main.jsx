import '@gravity-ui/uikit/styles/fonts.css'
import '@gravity-ui/uikit/styles/styles.css'
import './index.css'
import {createRoot} from 'react-dom/client'
import {QueryClientProvider} from '@tanstack/react-query'
import {ThemeProvider} from '@gravity-ui/uikit'
import {queryClient} from '@/services/query.js'
import App from '@/App.jsx'

createRoot(document.getElementById('root')).render(
    <ThemeProvider theme="light">
        <QueryClientProvider client={queryClient}>
            <App/>
        </QueryClientProvider>
    </ThemeProvider>,
)
