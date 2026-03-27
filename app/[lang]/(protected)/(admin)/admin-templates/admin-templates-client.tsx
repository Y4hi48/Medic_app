'use client'

import { useState, useEffect } from 'react'
import DataTable from './data-table'
import { useServerConfig } from '@/lib/server-config-provider'

interface AdminTemplatesClientProps {
    searchParams: {
        page?: string
        pageSize?: string
        sort?: string
        order?: string
        search?: string
        category?: string
    }
}

export default function AdminTemplatesClient({ searchParams }: AdminTemplatesClientProps) {
    const [data, setData] = useState([])
    const [pageCount, setPageCount] = useState(0)
    const [isLoading, setIsLoading] = useState(true)
    const { serverConfig, isLoading: configLoading } = useServerConfig()

    const page = searchParams.page || '1'
    const pageSize = searchParams.pageSize || '10'
    const sort = searchParams.sort
    const order = searchParams.order
    const search = searchParams.search
    const category = searchParams.category

    useEffect(() => {
        if (configLoading || !serverConfig) return

        const fetchTemplates = async () => {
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
                if (category) query.append('category', category)

                const response = await fetch(`/api/admin/templates?${query.toString()}`)
                if (!response.ok) {
                    throw new Error('Failed to fetch templates')
                }
                const result = await response.json()

                setData(result.data)
                setPageCount(result.pageCount)
            } catch (error) {
                console.error('Error fetching templates:', error)
                setData([])
                setPageCount(0)
            } finally {
                setIsLoading(false)
            }
        }

        fetchTemplates()
    }, [serverConfig, configLoading, page, pageSize, sort, order, search, category])

    if (configLoading) {
        return <div className="flex justify-center p-8">Loading configuration...</div>
    }

    if (isLoading) {
        return <div className="flex justify-center p-8">Loading templates...</div>
    }

    return (
        <DataTable
            data={data}
            pageCount={pageCount}
            initialPage={Number(page)}
            searchValue={search || ''}
            categoryFilter={category || 'all'}
        />
    )
} 