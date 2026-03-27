"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface OpenRouterModel {
    id: string;
    name: string;
    description?: string;
    context_length?: number;
    pricing?: {
        prompt: string;
        completion: string;
    };
}

interface OpenRouterModelAutocompleteProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

export function OpenRouterModelAutocomplete({
    value,
    onChange,
    placeholder = "Search for a model...",
    disabled = false,
    className,
}: OpenRouterModelAutocompleteProps) {
    const [models, setModels] = useState<OpenRouterModel[]>([]);
    const [filteredModels, setFilteredModels] = useState<OpenRouterModel[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fetch models on component mount
    useEffect(() => {
        const fetchModels = async () => {
            setIsLoading(true);
            try {
                const response = await fetch("/api/admin/openrouter-models");
                if (response.ok) {
                    const data = await response.json();
                    setModels(data.models);
                    setFilteredModels(data.models);
                }
            } catch (error) {
                console.error("Failed to fetch OpenRouter models:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchModels();
    }, []);

    // Update search term when value changes externally
    useEffect(() => {
        setSearchTerm(value);
    }, [value]);

    // Filter models based on search term
    useEffect(() => {
        if (!searchTerm) {
            setFilteredModels(models);
        } else {
            const filtered = models.filter(
                (model) =>
                    model.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    model.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredModels(filtered);
        }
    }, [searchTerm, models]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node) &&
                inputRef.current &&
                !inputRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setSearchTerm(newValue);
        onChange(newValue);
        setIsOpen(true);
    };

    const handleModelSelect = (model: OpenRouterModel) => {
        onChange(model.id);
        setSearchTerm(model.id);
        setIsOpen(false);
        inputRef.current?.blur();
    };

    const handleInputFocus = () => {
        setIsOpen(true);
    };

    const formatPrice = (price: string) => {
        const num = parseFloat(price);
        if (num === 0) return "Free";
        if (num < 0.001) return `$${(num * 1000000).toFixed(2)}/M`;
        if (num < 1) return `$${(num * 1000).toFixed(2)}/K`;
        return `$${num.toFixed(2)}`;
    };

    const getProviderColor = (modelId: string) => {
        const provider = modelId.split('/')[0];
        switch (provider) {
            case 'openai': return 'text-emerald-400';
            case 'anthropic': return 'text-orange-400';
            case 'google': return 'text-blue-400';
            case 'meta': return 'text-purple-400';
            case 'mistral': return 'text-red-400';
            case 'cohere': return 'text-cyan-400';
            default: return 'text-muted-foreground';
        }
    };

    return (
        <div className={cn("relative", className)}>
            <div className="relative">
                <Input
                    ref={inputRef}
                    value={searchTerm}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    placeholder={placeholder}
                    disabled={disabled || isLoading}
                    className="pr-8"
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-2"
                    onClick={() => setIsOpen(!isOpen)}
                    disabled={disabled || isLoading}
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
                    )}
                </Button>
            </div>

            {isOpen && !disabled && (
                <div
                    ref={dropdownRef}
                    className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-60 overflow-auto"
                >
                    {filteredModels.length === 0 ? (
                        <div className="p-3 text-sm text-muted-foreground">
                            {isLoading ? "Loading models..." : "No models found"}
                        </div>
                    ) : (
                        filteredModels.map((model) => (
                            <div
                                key={model.id}
                                className="flex items-center justify-between p-3 hover:bg-accent hover:text-accent-foreground cursor-pointer border-b border-border last:border-b-0"
                                onClick={() => handleModelSelect(model)}
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className={cn("text-xs font-medium", getProviderColor(model.id))}>
                                            {model.id.split('/')[0].toUpperCase()}
                                        </span>
                                        {value === model.id && <Check className="h-4 w-4 text-primary" />}
                                    </div>
                                    <div className="font-medium text-sm truncate text-foreground">{model.id}</div>
                                    <div className="text-xs text-muted-foreground truncate">{model.name}</div>
                                    {model.context_length && (
                                        <div className="text-xs text-muted-foreground">
                                            Context: {model.context_length.toLocaleString()} tokens
                                        </div>
                                    )}
                                </div>
                                {model.pricing && (
                                    <div className="text-xs text-muted-foreground text-right ml-2">
                                        <div>In: {formatPrice(model.pricing.prompt)}</div>
                                        <div>Out: {formatPrice(model.pricing.completion)}</div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
} 