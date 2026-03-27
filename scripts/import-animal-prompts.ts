import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

// Map file names to language codes and proper prompt types
const FILE_MAPPING = [
  {
    file: 'en-animal-companion.md',
    language: 'en',
    type: 'animal',
    name: 'English Animal Companion',
  },
  {
    file: 'es-animal-compagnie.md',
    language: 'es',
    type: 'animal',
    name: 'Spanish Animal Companion',
  },
  {
    file: 'fr-animal-compagnie.md',
    language: 'fr',
    type: 'animal',
    name: 'French Animal Companion',
  },
  {
    file: 'it-animal-compagnie.md',
    language: 'it',
    type: 'animal',
    name: 'Italian Animal Companion',
  },
  {
    file: 'us-animal-companion.md',
    language: 'en-US',
    type: 'animal',
    name: 'US Animal Companion',
  },
];

async function getAdminUserId() {
  // Find an admin user to set as the creator
  const adminUser = await prisma.user.findFirst({
    where: {
      role: 'ADMIN',
    },
    select: {
      id: true,
    },
  });

  if (!adminUser) {
    throw new Error('No admin user found in the database');
  }

  return adminUser.id;
}

async function importPrompt(
  file: string,
  language: string,
  type: string,
  name: string,
  adminUserId: string
) {
  try {
    console.log(`Importing ${file} as ${type} for ${language}...`);

    // Read file content
    const filePath = path.join(process.cwd(), 'prompt', file);
    const content = fs.readFileSync(filePath, 'utf8');

    // Check if prompt already exists
    const existingPrompt = await prisma.prompt.findFirst({
      where: {
        language,
        type,
      },
    });

    if (existingPrompt) {
      console.log(
        `Prompt already exists for ${language} and type ${type}. Creating new version.`
      );

      // Deactivate current active version if exists
      await prisma.promptVersion.updateMany({
        where: {
          promptId: existingPrompt.id,
          isActive: true,
        },
        data: {
          isActive: false,
        },
      });

      // Create new version
      await prisma.promptVersion.create({
        data: {
          content,
          promptId: existingPrompt.id,
          createdBy: adminUserId,
          isActive: true,
        },
      });

      console.log(`New version created for ${language} ${type}`);
    } else {
      // Create new prompt and version
      await prisma.prompt.create({
        data: {
          name,
          language,
          type,
          versions: {
            create: {
              content,
              createdBy: adminUserId,
              isActive: true,
            },
          },
        },
      });

      console.log(`Created new prompt for ${language} ${type}`);
    }
  } catch (error) {
    console.error(`Error importing ${file}:`, error);
  }
}

async function main() {
  try {
    // Get an admin user ID for creating the prompts
    const adminUserId = await getAdminUserId();
    console.log(`Using admin user ID: ${adminUserId}`);

    for (const mapping of FILE_MAPPING) {
      await importPrompt(
        mapping.file,
        mapping.language,
        mapping.type,
        mapping.name,
        adminUserId
      );
    }
    console.log('Import completed successfully!');
  } catch (error) {
    console.error('Error during import:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
