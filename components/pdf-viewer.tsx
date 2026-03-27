"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { Dictionary } from '@/types/dictionary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Minus, Plus, ChevronLeft, ChevronRight } from 'lucide-react';

// Types for PDF.js
interface PDFDocumentProxy {
    numPages: number;
    getPage(pageNum: number): Promise<PDFPageProxy>;
}

interface PDFPageProxy {
    getViewport(options: { scale: number }): PDFPageViewport;
    render(renderContext: {
        canvasContext: CanvasRenderingContext2D;
        viewport: PDFPageViewport;
    }): { promise: Promise<void> };
}

interface PDFPageViewport {
    width: number;
    height: number;
}

interface PDFViewerProps {
    pdfUrl: string;
    dict: Dictionary;
}

export function PDFViewer({ pdfUrl, dict }: PDFViewerProps) {
    const canvasContainerRef = useRef<HTMLDivElement>(null);
    const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [scale, setScale] = useState(1.0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pageInput, setPageInput] = useState('1');
    const canvasRefs = useRef<HTMLCanvasElement[]>([]);
    const [pdfjsLib, setPdfjsLib] = useState<typeof import('pdfjs-dist') | null>(null);

    const docLang = dict.user_documents_page || {};

    // Dynamically load PDF.js on client side only
    useEffect(() => {
        const loadPDFJS = async () => {
            try {
                const pdfjs = await import('pdfjs-dist');
                // Use CDN worker as it's more reliable than local serving
                const workerUrl = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
                pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

                setPdfjsLib(pdfjs);
                loadPDF(pdfjs);
            } catch (error) {
                console.error('Failed to load PDF.js:', error);
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                setError(`${docLang.pdfViewerError || 'Error loading PDF viewer'}: ${errorMessage}`);
                setLoading(false);
            }
        };

        loadPDFJS();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pdfUrl]);

    const fetchPassword = async (): Promise<string> => {
        try {
            const response = await fetch(pdfUrl, { method: 'HEAD' });
            const password = response.headers.get('X-PDF-Password') || '';
            return password;
        } catch (error) {
            console.error('Failed to fetch password:', error);
            return '';
        }
    };

    const loadPDF = async (pdfjs?: typeof import('pdfjs-dist')) => {
        const lib = pdfjs || pdfjsLib;
        if (!lib) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const password = await fetchPassword();

            const loadingOptions: { url: string; password?: string } = {
                url: pdfUrl,
            };

            if (password) {
                loadingOptions.password = password;
            }

            const loadingTask = lib.getDocument(loadingOptions);
            const pdf = await loadingTask.promise;

            setPdfDoc(pdf);
            setTotalPages(pdf.numPages);
            setLoading(false);

            // Render all pages with a small delay to ensure DOM is ready
            setTimeout(() => {
                renderAllPages(pdf);
            }, 100);
        } catch (err: unknown) {
            console.error('Error loading PDF:', err);
            const errorMessage = err instanceof Error ? err.message : 'Unknown error';
            setError(`${docLang.pdfViewerError || 'Error loading PDF:'} ${errorMessage}`);
            setLoading(false);
        }
    };

    const renderAllPages = async (pdf: PDFDocumentProxy) => {
        // Wait for the ref to be available with retry mechanism
        let retries = 0;
        while (!canvasContainerRef.current && retries < 10) {
            await new Promise(resolve => setTimeout(resolve, 100));
            retries++;
        }

        if (!canvasContainerRef.current) {
            console.error('Canvas container ref is still null after retries!');
            setError('Canvas container not available');
            return;
        }

        canvasContainerRef.current.innerHTML = '';
        canvasRefs.current = [];

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            try {
                const page = await pdf.getPage(pageNum);
                const viewport = page.getViewport({ scale });

                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                if (!context) {
                    continue;
                }

                canvas.height = viewport.height;
                canvas.width = viewport.width;
                canvas.className = 'page-canvas';
                canvas.style.marginBottom = '20px';
                canvas.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3)';
                canvas.style.border = '1px solid #ccc';
                canvas.style.backgroundColor = 'white';
                canvas.style.display = 'block';
                canvas.style.maxWidth = '100%';
                canvas.style.height = 'auto';

                canvasRefs.current.push(canvas);
                canvasContainerRef.current.appendChild(canvas);

                await page.render({
                    canvasContext: context,
                    viewport: viewport
                }).promise;
            } catch (pageError) {
                console.error(`Error rendering page ${pageNum}:`, pageError);
            }
        }

        // Set up scroll listener after rendering
        setupScrollListener();
    };

    const setupScrollListener = useCallback(() => {
        if (!canvasContainerRef.current) return;

        const container = canvasContainerRef.current.parentElement;
        if (!container) return;

        let ticking = false;

        const updateCurrentPageOnScroll = () => {
            const canvases = canvasRefs.current;
            if (!container || canvases.length === 0) return;

            const containerRect = container.getBoundingClientRect();
            const containerCenter = containerRect.top + containerRect.height / 2;

            let closestPage = 1;
            let closestDistance = Infinity;

            canvases.forEach((canvas, index) => {
                const canvasRect = canvas.getBoundingClientRect();
                const canvasCenter = canvasRect.top + canvasRect.height / 2;
                const distance = Math.abs(canvasCenter - containerCenter);

                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestPage = index + 1;
                }
            });

            if (closestPage !== currentPage) {
                setCurrentPage(closestPage);
                setPageInput(closestPage.toString());
            }
            ticking = false;
        };

        const onScroll = () => {
            if (!ticking) {
                requestAnimationFrame(updateCurrentPageOnScroll);
                ticking = true;
            }
        };

        container.addEventListener('scroll', onScroll);
        return () => container.removeEventListener('scroll', onScroll);
    }, [currentPage]);

    const zoomIn = () => {
        const newScale = Math.min(scale + 0.2, 3.0);
        setScale(newScale);
        if (pdfDoc) {
            renderAllPages(pdfDoc);
        }
    };

    const zoomOut = () => {
        const newScale = Math.max(scale - 0.2, 0.4);
        setScale(newScale);
        if (pdfDoc) {
            renderAllPages(pdfDoc);
        }
    };

    const goToPage = (pageNum: number) => {
        if (pageNum >= 1 && pageNum <= totalPages && canvasRefs.current[pageNum - 1]) {
            canvasRefs.current[pageNum - 1].scrollIntoView({ behavior: 'smooth', block: 'start' });
            setCurrentPage(pageNum);
            setPageInput(pageNum.toString());
        }
    };

    const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPageInput(e.target.value);
    };

    const handlePageInputSubmit = () => {
        const pageNum = parseInt(pageInput);
        if (!isNaN(pageNum)) {
            goToPage(pageNum);
        } else {
            setPageInput(currentPage.toString());
        }
    };

    const nextPage = () => {
        if (currentPage < totalPages) {
            goToPage(currentPage + 1);
        }
    };

    const prevPage = () => {
        if (currentPage > 1) {
            goToPage(currentPage - 1);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full bg-muted text-foreground">
                <div className="text-center">
                    <div className="text-lg">{docLang.pdfViewerLoading || 'Loading PDF...'}</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-full bg-muted">
                <div className="text-center text-destructive bg-destructive/10 p-4 rounded-lg max-w-md border border-destructive/20">
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div className="relative w-full h-full bg-muted">
            {/* PDF Content */}
            <div className="w-full h-full overflow-auto flex flex-col items-center p-5 bg-muted">
                <div ref={canvasContainerRef} className="w-full flex flex-col items-center" />
            </div>

            {/* Controls */}
            <div className="fixed bottom-5 left-1/2 transform -translate-x-1/2 bg-background/95 backdrop-blur-sm border border-border px-3 py-2 rounded-md shadow-lg z-50">
                <div className="flex items-center gap-2 text-sm">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={zoomOut}
                        disabled={scale <= 0.4}
                    >
                        <Minus className="h-3 w-3" />
                    </Button>

                    <span className="min-w-10 text-center text-muted-foreground">
                        {Math.round(scale * 100)}%
                    </span>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={zoomIn}
                        disabled={scale >= 3.0}
                    >
                        <Plus className="h-3 w-3" />
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={prevPage}
                        disabled={currentPage <= 1}
                    >
                        <ChevronLeft className="h-3 w-3" />
                    </Button>

                    <Input
                        type="number"
                        value={pageInput}
                        onChange={handlePageInputChange}
                        onKeyPress={(e) => e.key === 'Enter' && handlePageInputSubmit()}
                        onBlur={handlePageInputSubmit}
                        className="w-12 h-8 text-center text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        min="1"
                        max={totalPages}
                    />

                    <span className="text-muted-foreground">
                        {docLang.pdfViewerOf || 'of'} {totalPages}
                    </span>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={nextPage}
                        disabled={currentPage >= totalPages}
                    >
                        <ChevronRight className="h-3 w-3" />
                    </Button>
                </div>
            </div>
        </div>
    );
} 