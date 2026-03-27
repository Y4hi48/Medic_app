import { NextResponse } from 'next/server';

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

interface OpenRouterApiModel {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
}

export async function GET() {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        'Content-Type': 'application/json',
      },
      // Cache for 1 hour to avoid hitting OpenRouter API too frequently
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();

    // Filter and format models for easier consumption
    const models: OpenRouterModel[] = data.data.map(
      (model: OpenRouterApiModel) => ({
        id: model.id,
        name: model.name,
        description: model.description,
        context_length: model.context_length,
        pricing: model.pricing
          ? {
              prompt: model.pricing.prompt,
              completion: model.pricing.completion,
            }
          : undefined,
      })
    );

    // Sort models by provider and name for better UX
    models.sort((a, b) => {
      const providerA = a.id.split('/')[0];
      const providerB = b.id.split('/')[0];

      if (providerA !== providerB) {
        return providerA.localeCompare(providerB);
      }

      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({ models });
  } catch (error) {
    console.error('Error fetching OpenRouter models:', error);
    return NextResponse.json(
      { error: 'Failed to fetch OpenRouter models' },
      { status: 500 }
    );
  }
}
