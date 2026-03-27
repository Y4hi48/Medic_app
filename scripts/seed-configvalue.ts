import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting to seed ConfigValues...');

  const configValues = [
    {
      key: 'email_template_feedback',
      language: 'fr',
      value: 'd-d1e6ca200c6d4facb838f205a1a4ab6b',
      description: 'Template français pour feedback',
      createdAt: new Date(),
    },
    {
      key: 'email_template_feedback',
      language: 'en',
      value: 'd-d51d528669134d1d8254c0cd858f3e71',
      description: 'Template anglais pour feedback',
      createdAt: new Date(),
    },
    {
      key: 'email_template_feedback',
      language: 'us',
      value: 'd-d51d528669134d1d8254c0cd858f3e71',
      description: 'Template anglais pour feedback',
      createdAt: new Date(),
    },
    {
      key: 'email_template_feedback',
      language: 'it',
      value: 'd-1809b26c2483434eb41bb338b62ae6f1',
      description: 'Template italien pour feedback',
      createdAt: new Date(),
    },
    {
      key: 'email_template_feedback',
      language: 'es',
      value: 'd-5daee9b1f8584addb642e236360fad90',
      description: 'Template italien pour feedback',
      createdAt: new Date(),
    },
    {
      key: 'email_template_feedback',
      language: 'pt',
      value: 'd-6c090614239b4a04acdf700744aa9265',
      description: 'Template italien pour feedback',
      createdAt: new Date(),
    },
    {
      key: 'email_template_commande',
      language: 'fr',
      value: 'd-f5708f19a218439297a5a0a6e47a7b5d',
      description: 'Votre commande a bien été reçue',
      createdAt: new Date(),
    },
    {
      key: 'email_template_commande',
      language: 'en',
      value: 'd-957ccf98739f44b098de49d2fec10aff',
      description: 'Votre commande a bien été reçue',
      createdAt: new Date(),
    },
    {
      key: 'email_template_commande',
      language: 'us',
      value: 'd-957ccf98739f44b098de49d2fec10aff',
      description: 'Votre commande a bien été reçue',
      createdAt: new Date(),
    },
    {
      key: 'email_template_commande',
      language: 'it',
      value: 'd-5af5190cd3f74c25b4d56c65d0dba20d',
      description: 'Votre commande a bien été reçue',
      createdAt: new Date(),
    },
    {
      key: 'email_template_commande',
      language: 'es',
      value: 'd-c21c3f8261734328959048a40eeaf961',
      description: 'Votre commande a bien été reçue',
      createdAt: new Date(),
    },
    {
      key: 'email_template_commande',
      language: 'pt',
      value: 'd-34d0fa0bcb434e418821369cd79d5f0d',
      description: 'Votre commande a bien été reçue',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download',
      language: 'fr',
      value: 'd-0bbda94b74cf44ea852d6f069a04f61e',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download',
      language: 'en',
      value: 'd-eb9aa7f5e24c49b4af12df40e43efbee',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download',
      language: 'us',
      value: 'd-eb9aa7f5e24c49b4af12df40e43efbee',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download',
      language: 'it',
      value: 'd-f32db126655842c29598a10ae6db97fb',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download',
      language: 'es',
      value: 'd-3ebf86664d7740ddab2e72706db9bf38',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download',
      language: 'pt',
      value: 'd-2dff797a9a524faf8f7500747365ee5f',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download_create_account',
      language: 'fr',
      value: 'd-4476e177d6af4936beb5b3f28d75051f',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download_create_account',
      language: 'en',
      value: 'd-db61367247eb4a82a8b65a5213ccc403',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download_create_account',
      language: 'es',
      value: 'd-b242ee2a387d4f3d872a3ba6b858c44d',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download_create_account',
      language: 'it',
      value: 'd-7c2d7b67a9fa4a2196b84943c22dccdc',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_download_create_account',
      language: 'pt',
      value: 'd-43baee83eeb943b7a4738357004a330b',
      description: 'Votre rapport AI DiagMe est prêt.',
      createdAt: new Date(),
    },
    {
      key: 'email_template_reminder',
      language: 'fr',
      value: 'd-653e2d2e55f74d228fa0685b1969706f',
      description: 'FR-Reprendre pour paiement',
      createdAt: new Date(),
    },
    {
      key: 'email_template_reminder',
      language: 'en',
      value: 'd-9bb8b0831f7e488a8a6d075c8b0312c9',
      description: 'EN-Reprendre pour paiement',
      createdAt: new Date(),
    },
    {
      key: 'email_template_reminder',
      language: 'us',
      value: 'd-9bb8b0831f7e488a8a6d075c8b0312c9',
      description: 'EN-Reprendre pour paiement',
      createdAt: new Date(),
    },
    {
      key: 'email_template_reminder',
      language: 'it',
      value: 'd-1157eb008f254864a7021294ef2f07cd',
      description: 'IT-Reprendre pour paiement',
      createdAt: new Date(),
    },
    {
      key: 'email_template_reminder',
      language: 'es',
      value: 'd-91426535d4874299a161699024852699',
      description: 'ES-Reprendre pour paiement',
      createdAt: new Date(),
    },
    {
      key: 'email_template_reminder',
      language: 'pt',
      value: 'd-f10b84d82400415da6c6dd71605078f8',
      description: 'ES-Reprendre pour paiement',
      createdAt: new Date(),
    },
    {
      key: 'email_template_magic_link',
      language: 'fr',
      value: 'd-803b4b22c3bb41f990e84eb89c7004b3',
      description: 'FR-Lien magique pour se connecter',
      createdAt: new Date(),
    },
    {
      key: 'email_template_magic_link',
      language: 'en',
      value: 'd-fd304e82bc244872b85d5224edfb4b20',
      description: 'EN-Lien magique pour se connecter',
      createdAt: new Date(),
    },
  ];

  // 🔥 Insertion optimisée en batch
  await prisma.configValue.createMany({
    data: configValues,
    skipDuplicates: true, // ⚠️ Évite les erreurs en cas de duplication de clé unique
  });

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding ConfigValues:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
