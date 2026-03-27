'use client'

import { useState, useEffect } from 'react'
import { DataTable } from './data-table'
import { Dictionary } from '@/types/dictionary'
import { useServerConfig } from '@/lib/server-config-provider'

interface AdminPromptsClientProps {
    dict: Dictionary
    searchParams: {
        page?: string
        pageSize?: string
        sort?: string
        order?: string
        search?: string
        type?: string
    }
}

export default function AdminPromptsClient({ dict, searchParams }: AdminPromptsClientProps) {
    const [data, setData] = useState([])
    const [pageCount, setPageCount] = useState(0)
    const [totalItems, setTotalItems] = useState(0)
    const [isLoading, setIsLoading] = useState(true)
    const { serverConfig, isLoading: configLoading } = useServerConfig()

    const page = searchParams.page || '1'
    const pageSize = searchParams.pageSize || '10'
    const sort = searchParams.sort
    const order = searchParams.order
    const search = searchParams.search
    const type = searchParams.type

    useEffect(() => {
        if (configLoading || !serverConfig) return

        const fetchPrompts = async () => {
            try {
                setIsLoading(true)
                const query = new URLSearchParams({
                    page,
                    pageSize,
                    server: serverConfig,
                })
                if (sort) query.append('sort', sort)
                if (order) query.append('order', order)
                if (search) query.append('search', search)
                if (type) query.append('type', type)

                const response = await fetch(`/api/admin/prompts?${query.toString()}`)
                if (!response.ok) {
                    throw new Error('Failed to fetch prompts')
                }
                const result = await response.json()

                setData(result.data)
                setPageCount(result.pageCount)
                setTotalItems(result.totalItems)
            } catch (error) {
                console.error('Error fetching prompts:', error)
                setData([])
                setPageCount(0)
                setTotalItems(0)
            } finally {
                setIsLoading(false)
            }
        }

        fetchPrompts()
    }, [serverConfig, configLoading, page, pageSize, sort, order, search, type])

    if (configLoading) {
        return <div className="flex justify-center p-8">Loading configuration...</div>
    }

    if (isLoading) {
        return <div className="flex justify-center p-8">Loading prompts...</div>
    }

    return (
        <DataTable
            data={data}
            pageCount={pageCount}
            dict={dict}
            totalItems={totalItems}
            initialPage={Number(page)}
            searchValue={search || ''}
            typeFilter={type || 'all'}
        />
    )
} 