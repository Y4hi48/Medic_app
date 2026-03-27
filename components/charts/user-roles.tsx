"use client"

import React from "react"
import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { UserRole } from "@prisma/client"

interface ChartData {
    name: UserRole
    value: number
    fill: string
}

interface UserRolesProps {
    data: {
        role: UserRole
        _count: number
    }[]
}

const ROLE_COLORS = {
    ADMIN: "hsl(var(--chart-1))",
    USER: "hsl(var(--chart-2))"
}

export function UserRoles({ data }: UserRolesProps) {
    const chartData: ChartData[] = data.map(item => ({
        name: item.role,
        value: item._count,
        fill: ROLE_COLORS[item.role]
    }))

    return (
        <ResponsiveContainer width="100%" height={350}>
            <PieChart>
                <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ percent }: { percent: number }) => `${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    dataKey="value"
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "var(--radius)",
                        padding: "8px"
                    }}
                    wrapperStyle={{ outline: "none" }}
                    labelStyle={{
                        color: "hsl(var(--card-foreground))",
                        fontWeight: 500,
                        marginBottom: "4px"
                    }}
                    itemStyle={{
                        color: "hsl(var(--card-foreground))",
                        padding: "2px 0"
                    }}
                />
            </PieChart>
        </ResponsiveContainer>
    )
} 