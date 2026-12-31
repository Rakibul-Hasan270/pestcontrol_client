import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "@/app/index.css"
import { RouterProvider } from 'react-router-dom'
import { router } from "@/app/routes/Routes.jsx"
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ItemProvider } from "@/features/booking/providers/ItemProvider.jsx"
import { SummaryProvider } from "@/features/booking/providers/SummaryProvider.jsx"
import { Toaster } from 'react-hot-toast'
import AuthProvider from "@/features/auth/providers/AuthProvider.jsx"

const queryClient = new QueryClient();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <ItemProvider>
          <SummaryProvider>
              <Toaster
                position="top-center"
                toastOptions={{
                  style: {
                    zIndex: 99999,
                  },
                }}
                containerStyle={{
                  zIndex: 99999,
                }}
              />
              <RouterProvider router={router}></RouterProvider>
          </SummaryProvider>
        </ItemProvider>
      </QueryClientProvider>
    </AuthProvider>
  </StrictMode>,
)