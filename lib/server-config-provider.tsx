'use client'

import React, {
    createContext,
    useContext,
    useState,
    ReactNode,
    useEffect,
} from 'react'

type ServerConfig = 'EU' | 'US'
type ServerConfigContextType = {
    serverConfig: ServerConfig
    setServerConfig: (config: ServerConfig) => void
    isLoading: boolean
}

const ServerConfigContext = createContext<ServerConfigContextType | undefined>(
    undefined,
)

export function ServerConfigProvider({ children }: { children: ReactNode }) {
    const [serverConfig, setServerConfig] = useState<ServerConfig>(
        (process.env.NEXT_PUBLIC_APP_SERVER_CONFIG as ServerConfig) || 'EU',
    )
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        // Only check localStorage in development/demo mode
        if (process.env.NEXT_PUBLIC_SERVER_TYPE === 'DEV' || process.env.NEXT_PUBLIC_SERVER_TYPE === 'DEMO') {
            const storedConfig = localStorage.getItem('serverConfig') as ServerConfig | null
            if (storedConfig && ['EU', 'US'].includes(storedConfig)) {
                setServerConfig(storedConfig)
            }
        }
        setIsLoading(false)
    }, [])

    const handleSetServerConfig = (config: ServerConfig) => {
        if (process.env.NEXT_PUBLIC_SERVER_TYPE === 'DEV' || process.env.NEXT_PUBLIC_SERVER_TYPE === 'DEMO') {
            setServerConfig(config)
            localStorage.setItem('serverConfig', config)
            // Remove the window.location.reload() to prevent infinite loops
            // Components will automatically re-render when serverConfig changes
        }
    }

    return (
        <ServerConfigContext.Provider
            value={{ serverConfig, setServerConfig: handleSetServerConfig, isLoading }}
        >
            {children}
        </ServerConfigContext.Provider>
    )
}

export function useServerConfig() {
    const context = useContext(ServerConfigContext)
    if (context === undefined) {
        throw new Error('useServerConfig must be used within a ServerConfigProvider')
    }
    return context
} 