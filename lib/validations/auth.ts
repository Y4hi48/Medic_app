import { z } from "zod"

export const LoginCredentialsFormScheme = z.object({
    email: z.string().email(),
    password: z.string().min(8),
})

export const SignUpCredentialsFormScheme = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    verifyPassword: z.string().min(8),
}).refine((data) => data.password === data.verifyPassword, {
    message: "Passwords don't match",
    path: ["verifyPassword"],
})

export type LoginCredentialsForm = z.infer<typeof LoginCredentialsFormScheme>
export type SignUpCredentialsForm = z.infer<typeof SignUpCredentialsFormScheme> 