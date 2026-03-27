"use client"

import React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

interface OverviewProps {
    data: {
        date_creation: Date
        _count: number
    }[]
}

// Helper functions for date operations
function getLastNDays(n: number): Date[] {
    const dates: Date[] = [];
    const today = new Date();

    for (let i = n - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        dates.push(date);
    }
    return dates;
}

function formatDate(date: Date): string {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDisplayDate(date: string): string {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const chartConfig = {
    total: {
        label: "Total",
        color: "hsl(var(--chart-1))",
    },
} satisfies ChartConfig

export function Overview({ data }: OverviewProps) {
    // Get the last 30 days
    const last30Days = getLastNDays(30);

    // Create a map of existing data
    const dataMap = data.reduce<Record<string, number>>((acc, curr) => {
        const date = formatDate(curr.date_creation);
        acc[date] = (acc[date] || 0) + curr._count;
        return acc;
    }, {});

    // Generate chart data with all days, filling in zeros for missing days
    const chartData = last30Days.map(date => {
        const dateStr = formatDate(date);
        return {
            name: dateStr,
            displayDate: formatDisplayDate(dateStr),
            total: dataMap[dateStr] || 0
        };
    });

    return (
        <ChartContainer config={chartConfig}>
            <ResponsiveContainer width="100%" height={250} minHeight={250}>
                <AreaChart
                    accessibilityLayer
                    data={chartData}
                    margin={{
                        left: 0,
                        right: 0,
                        top: 5,
                        bottom: 5,
                    }}
                >
                    <CartesianGrid vertical={false} strokeOpacity={0.2} stroke="hsl(var(--muted-foreground))" />
                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickMargin={4}
                        domain={[0, 'auto']}
                        allowDecimals={false}
                        stroke="hsl(var(--foreground))"
                        fontSize={12}
                        width={30}
                    />
                    <XAxis
                        dataKey="displayDate"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={4}
                        interval="preserveEnd"
                        stroke="hsl(var(--foreground))"
                        fontSize={12}
                        tick={{ transform: 'translate(0, 6)' }}
                        tickFormatter={(value) => {
                            const parts = value.split(' ');
                            return window?.innerWidth < 500 ? parts[1] : value;
                        }}
                    />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="line" />}
                    />
                    <Area
                        dataKey="total"
                        type="monotone"
                        fill="hsl(var(--chart-1))"
                        fillOpacity={0.2}
                        stroke="hsl(var(--chart-1))"
                        strokeWidth={2}
                        baseValue={0}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
} 