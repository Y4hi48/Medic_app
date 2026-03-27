"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Dictionary } from '@/types/dictionary';
import type { Marker } from '@/types/markers';

const STATUS_COLORS: Record<string, string> = {
    alert: 'bg-destructive',
    warning: 'bg-warning',
    normal: 'bg-success',
    excellent: 'bg-blue-500',
};

interface MarkersTabContentProps {
    surveyId: string;
    dict: Dictionary;
}

async function getMarkersFromAPI(surveyId: string): Promise<Marker[]> {
    const response = await fetch(`/api/analysis/${surveyId}/markers`);
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch markers');
    }
    return response.json();
}

export default function MarkersTabContent({ surveyId, dict }: MarkersTabContentProps) {
    const [markers, setMarkers] = useState<Marker[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<Marker | null>(null);
    const [selectedFilters, setSelectedFilters] = useState<Set<'all' | 'excellent' | 'normal' | 'warning' | 'alert'>>(new Set(['all']));
    const [loadedSurveyId, setLoadedSurveyId] = useState<string | null>(null);

    const markerGridDict = dict.analysis?.page?.survey?.markerGrid;

    const fetchMarkers = useCallback(async () => {
        if (loadedSurveyId === surveyId) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const fetchedMarkers = await getMarkersFromAPI(surveyId);
            setMarkers(fetchedMarkers);
            setLoadedSurveyId(surveyId);
        } catch (e) {
            console.error("Failed to fetch markers:", e);
            const errorMessage = e instanceof Error ? e.message : String(e);
            const dictError = markerGridDict?.error || "Failed to load markers.";
            setError(errorMessage || dictError);
        } finally {
            setIsLoading(false);
        }
    }, [surveyId, loadedSurveyId, markerGridDict]);

    useEffect(() => {
        fetchMarkers();
    }, [fetchMarkers]);

    const filteredMarkers = selectedFilters.has('all')
        ? markers
        : markers.filter(m => selectedFilters.has(m.interpretation.status as 'excellent' | 'normal' | 'warning' | 'alert'));

    // Calculate counts for each status
    const statusCounts = {
        all: markers.length,
        excellent: markers.filter(m => m.interpretation.status === 'excellent').length,
        normal: markers.filter(m => m.interpretation.status === 'normal').length,
        warning: markers.filter(m => m.interpretation.status === 'warning').length,
        alert: markers.filter(m => m.interpretation.status === 'alert').length,
    };

    // Define the order: All – Excellent – Normal – Warning – Alert
    const filterStatuses: ('all' | 'excellent' | 'normal' | 'warning' | 'alert')[] = ['all', 'excellent', 'normal', 'warning', 'alert'];

    const handleFilterToggle = (status: 'all' | 'excellent' | 'normal' | 'warning' | 'alert') => {
        setSelectedFilters(prev => {
            const newFilters = new Set(prev);

            if (status === 'all') {
                // If "all" is clicked, select only "all" and deselect others
                return new Set(['all']);
            } else {
                // If an individual filter is clicked
                newFilters.delete('all'); // Remove "all" if present

                if (newFilters.has(status)) {
                    newFilters.delete(status); // Toggle off if already selected
                } else {
                    newFilters.add(status); // Toggle on if not selected
                }

                // If no individual filters are selected, default back to "all"
                if (newFilters.size === 0) {
                    newFilters.add('all');
                }

                return newFilters;
            }
        });
    };

    if (isLoading) {
        return (
            <div className="p-6">
                <div className="flex gap-2 mb-6">
                    {filterStatuses.map((status) => (
                        <Skeleton key={status} className="h-10 w-32 bg-muted" />
                    ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {[...Array(8)].map((_, i) => (
                        <Card key={i} className="p-4">
                            <Skeleton className="h-4 w-3/4 mb-2 bg-muted" />
                            <Skeleton className="h-3 w-1/2 mb-1 bg-muted" />
                            <Skeleton className="h-3 w-1/3 bg-muted" />
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return <div className="p-6 text-destructive">{error}</div>;
    }

    const noDataMessage = dict.analysis?.page?.survey?.markerGrid?.noData || "No marker data available";
    if (!markers || markers.length === 0) {
        return <div className="p-6">{noDataMessage}</div>;
    }

    return (
        <div className="p-6">
            <div className="flex gap-2 mb-6">
                {filterStatuses.map((status) => {
                    const filterText = dict.analysis?.page?.survey?.markerGrid?.filter?.[status] || status.charAt(0).toUpperCase() + status.slice(1);
                    const count = statusCounts[status];
                    const isSelected = selectedFilters.has(status);
                    return (
                        <Button
                            key={status}
                            variant={isSelected ? 'default' : 'outline'}
                            className={isSelected ? '' : 'text-muted-foreground'}
                            onClick={() => handleFilterToggle(status)}
                        >
                            {filterText} ({count})
                        </Button>
                    );
                })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredMarkers.map((marker) => (
                    <Card
                        key={marker.marker}
                        className="cursor-pointer shadow hover:shadow-lg transition relative p-4"
                        onClick={() => {
                            setSelected(marker);
                            setOpen(true);
                        }}
                    >
                        <div className="grid grid-cols-[auto_1fr] mb-2 gap-2">
                            <span className={`w-3 h-3 mt-2 rounded-full ${STATUS_COLORS[marker.interpretation.status]}`}></span>
                            <span className="font-semibold text-lg">{marker.marker}</span>
                        </div>
                        <div className="text-sm text-secondary mb-1">{marker.result}</div>
                        <div className="text-xs text-muted-foreground">{marker.reference_values}</div>
                    </Card>
                ))}
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl">
                    {selected && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{selected.marker}</DialogTitle>
                            </DialogHeader>
                            <div className="mt-2">
                                <div className="mb-2 text-sm">
                                    <span className="font-semibold">{dict.analysis.page.survey.markerGrid.result}:</span> {selected.result}
                                </div>
                                <div className="mb-2 text-sm text-muted-foreground">
                                    <span className="font-semibold">{dict.analysis.page.survey.markerGrid.reference}:</span> {selected.reference_values}
                                </div>
                                <div className="mb-2 text-sm text-muted-foreground">
                                    <span className="font-semibold">{dict.analysis.page.survey.markerGrid.definition}:</span> {selected.definition}
                                </div>
                                <div className="mb-2 text-sm">
                                    <span className="font-semibold">{dict.analysis.page.survey.markerGrid.status}:</span> <span className={`inline-block w-3 h-3 rounded-full mr-1 align-middle ${STATUS_COLORS[selected.interpretation.status]}`}></span> {selected.interpretation.status}
                                </div>
                                <div className="mb-2 text-sm text-muted-foreground">
                                    <span className="font-semibold">{dict.analysis.page.survey.markerGrid.interpretation}:</span>
                                    <div className="mt-1 text-muted-foreground whitespace-pre-line">{selected.interpretation.explanation}</div>
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}


