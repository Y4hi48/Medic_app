import { Suspense } from "react";
import { getDictionary } from "@/lib/lang/getDictionary";
import { DataTable } from "./data-table";
import { OpenRouterConfigTable } from "./openrouter-config-table";
import { getLegacyLocaleMap, ValidLocale, locales } from "@/lib/lang/i18n";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

interface PageProps {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{
        page?: string;
        search?: string;
    }>;
}

async function getAIConfigs(page: number, search: string) {
    const limit = 10;
    const skip = (page - 1) * limit;

    // Build where clause for search
    const where = search
        ? {
            OR: [
                { providerName: { contains: search, mode: 'insensitive' as const } },
                { modelName: { contains: search, mode: 'insensitive' as const } },
                { description: { contains: search, mode: 'insensitive' as const } },
            ],
        }
        : {};

    // Get total count for pagination
    const totalItems = await prisma.aIProviderConfig.count({ where });

    // Get configs with pagination
    const configs = await prisma.aIProviderConfig.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            providerName: true,
            modelName: true,
            apiKeyEncrypted: true,
            description: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
        },
    });

    const pageCount = Math.ceil(totalItems / limit);

    return {
        configs: configs.map(config => ({
            ...config,
            createdAt: config.createdAt.toISOString(),
            updatedAt: config.updatedAt.toISOString(),
        })),
        pageCount,
        totalItems,
        currentPage: page,
    };
}

async function getOpenRouterConfigs() {
    const configs = await prisma.openRouterConfig.findMany({
        include: {
            modelRankings: {
                where: { isActive: true },
                orderBy: { rank: 'asc' },
            },
        },
        orderBy: { createdAt: 'desc' },
    });

    // Don't return the encrypted API key and convert dates to strings
    return configs.map((config) => ({
        id: config.id,
        description: config.description,
        isEnabled: config.isEnabled,
        createdAt: config.createdAt.toISOString(),
        updatedAt: config.updatedAt.toISOString(),
        modelRankings: config.modelRankings.map(ranking => ({
            id: ranking.id,
            modelName: ranking.modelName,
            rank: ranking.rank,
            isActive: ranking.isActive,
        })),
    }));
}

export default async function AdminAIConfigsPage({
    params,
    searchParams,
}: PageProps) {
    // Check authentication first
    const session = await auth();
    if (!session || session.user.role !== 'ADMIN') {
        redirect('/signin');
    }

    const resolvedParams = await params;
    const resolvedSearchParams = await searchParams;

    // Convert lang to ValidLocale
    const legacyMap = getLegacyLocaleMap();
    const locale: ValidLocale = locales.includes(resolvedParams.lang as ValidLocale)
        ? (resolvedParams.lang as ValidLocale)
        : legacyMap[resolvedParams.lang] || 'en-us';

    const dict = await getDictionary(locale);
    const page = parseInt(resolvedSearchParams.page || "1");
    const search = resolvedSearchParams.search || "";

    const [aiConfigsData, openRouterConfigs] = await Promise.all([
        getAIConfigs(page, search),
        getOpenRouterConfigs()
    ]);

    // Convert string dates back to Date objects for DataTable component
    const configsWithDateObjects = aiConfigsData.configs.map(config => ({
        ...config,
        createdAt: new Date(config.createdAt),
        updatedAt: new Date(config.updatedAt),
    }));

    return (
        <div className="container mx-auto py-6">
            <div className="mb-6">
                <h1 className="text-3xl font-bold tracking-tight">
                    {dict.adminAIConfigs.page.title}
                </h1>
                <p className="text-muted-foreground">
                    {dict.adminAIConfigs.page.description}
                </p>
            </div>

            {/* OpenRouter Configuration Section */}
            <div className="mb-8">
                <div className="mb-4">
                    <h2 className="text-lg font-semibold tracking-tight">
                        {dict.adminOpenRouterConfigs.page.title}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {dict.adminOpenRouterConfigs.page.description}
                    </p>
                </div>
                <Suspense fallback={<div>Loading OpenRouter configurations...</div>}>
                    <OpenRouterConfigTable
                        data={openRouterConfigs}
                        dict={dict}
                    />
                </Suspense>
            </div>

            {/* AI Providers Configuration Section */}
            <div>
                <div className="mb-4">
                    <h2 className="text-lg font-semibold tracking-tight">
                        {dict.adminOpenRouterConfigs.tabs.aiProviders}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {dict.adminOpenRouterConfigs.sections.aiProvidersSubtitle}
                    </p>
                </div>
                <Suspense fallback={<div>Loading AI configurations...</div>}>
                    <DataTable
                        data={configsWithDateObjects}
                        pageCount={aiConfigsData.pageCount}
                        initialPage={page}
                        searchValue={search}
                        dict={dict}
                        totalItems={aiConfigsData.totalItems}
                    />
                </Suspense>
            </div>
        </div>
    );
} 