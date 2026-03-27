"use client"

import React from "react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from "recharts"
import { SurveyStatus } from "@prisma/client"
import { Dictionary } from "@/types/dictionary"

interface SurveysByStatusProps {
    data: {
        status: SurveyStatus
        _count: number
    }[]
    dict: Dictionary
}

// Define color mappings that match the recent-surveys.tsx component
const STATUS_COLORS = {
    'COMPLETED': "rgb(5, 122, 85)", // green-700
    'IN_TRAITMENT': "rgb(147, 51, 234)", // purple-700  
    'IN_PROGRESS': "rgb(29, 78, 216)", // blue-700
    'PENDING': "rgb(161, 98, 7)", // yellow-700
    'FAILED': "rgb(185, 28, 28)" // red-700
} as const

// Define the order we want to display the statuses
const STATUS_ORDER = ['COMPLETED', 'IN_TRAITMENT', 'IN_PROGRESS', 'PENDING', 'FAILED']

// Helper type for the chart data
interface ChartDataItem {
    name: string
    label: string
    total: number
    fill: string
}

export function SurveysByStatus({ data, dict }: SurveysByStatusProps) {
    // Create a map of the existing data
    const dataMap = data.reduce<Record<string, number>>((acc, item) => {
        acc[item.status] = item._count
        return acc
    }, {})

    // Generate chart data with all statuses, using 0 for missing ones
    const chartData = STATUS_ORDER.map(status => {
        let statusKey: keyof typeof dict.adminDashboard.charts.recentSurveys.table.status
        if (status.toLowerCase() === 'in_progress') {
            statusKey = 'in_progress'
        } else if (status.toLowerCase() === 'in_traitment') {
            statusKey = 'in_traitment'
        } else {
            statusKey = status.toLowerCase() as keyof typeof dict.adminDashboard.charts.recentSurveys.table.status
        }

        return {
            name: status,
            label: dict.adminDashboard.charts.recentSurveys.table.status[statusKey],
            total: dataMap[status] || 0,
            fill: STATUS_COLORS[status as keyof typeof STATUS_COLORS]
        }
    })

    return (
        <ResponsiveContainer width="100%" height={300} minHeight={300}>
            <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 70 }}
            >
                <CartesianGrid vertical={false} strokeOpacity={0.2} stroke="hsl(var(--muted-foreground))" />
                <XAxis
                    dataKey="label"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    tick={(props) => {
                        const { x, y, payload } = props;
                        return (
                            <g transform={`translate(${x},${y})`}>
                                <text
                                    x={0}
                                    y={0}
                                    dy={16}
                                    textAnchor="middle"
                                    fill="hsl(var(--muted-foreground))"
                                    fontSize={12}
                                >
                                    {payload.value}
                                </text>
                            </g>
                        );
                    }}
                    height={70}
                />
                <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tickFormatter={(value: number) => `${value}`}
                />
                <Tooltip
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "var(--radius)",
                        padding: "8px"
                    }}
                    wrapperStyle={{ outline: "none" }}
                    labelStyle={{
                        color: "hsl(var(--foreground))",
                        fontWeight: 500,
                        marginBottom: "4px"
                    }}
                    itemStyle={{
                        color: "hsl(var(--foreground))",
                        padding: "2px 0"
                    }}
                    formatter={(value: number, name: string, entry: { payload?: ChartDataItem }) => [value, entry.payload?.label ?? name]}
                />
                <Bar
                    dataKey="total"
                    radius={[4, 4, 0, 0]}
                >
                    {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    )
} 