export const SiteConfig = {
  title: "Medic",
  description: "Your personal AI-powered medical diagnostic assistant",
  prodUrl: "https://aidiagme.com",
  domain: "aidiagme.com",
  appIcon: "/images/icon.png",
  company: {
    name: "Medic",
    address: "37 Avenue Maréchal Foch 06000 Nice",
  },
  brand: {
    primary: "#10B981", // Emerald green - medical/health theme
  },
  features: {
    /**
     * If enable, you need to specify the logic of upload here : src/features/images/uploadImageAction.tsx
     * You can use Vercel Blob Storage : https://vercel.com/docs/storage/vercel-blob
     * Or you can use Cloudflare R2 : https://mlv.sh/cloudflare-r2-tutorial
     * Or you can use AWS S3 : https://mlv.sh/aws-s3-tutorial
     */
    enableImageUpload: false as boolean,
    /**
     * If enable, you need to go to src/lib/auth/auth.ts and uncomment the line with the emoji 🔑
     * This feature will authorize users to login with a password.
     */
    enablePasswordAuth: true as boolean,
    /**
     * If enable, the user will be redirected to `/orgs` when he visits the landing page at `/`
     * The logic is located in middleware.ts
     */
    enableLandingRedirection: false as boolean,
    /**
     * If enable, the user will be able to create only ONE organization and all his settings will be synced with it.
     * It's disable the `/settings` page from the organization and the `/orgs/new` page.
     */
    enableSingleMemberOrg: true as boolean,
  },
};
