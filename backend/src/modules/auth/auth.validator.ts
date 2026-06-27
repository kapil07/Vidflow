import z from "zod";

export const registerUserSchema = z.object({
    body: z.object({
      email:  z.email({ message: "Please enter a valid email address." }).toLowerCase().trim(),
      password: z.string().min(8, 'Password must be at least 8 characters long'),
      displayName: z.string().min(2, 'Display name must be at least 2 characters long')
    })
})

export const loginUserSchema = z.object({
    body: z.object({
        email: z.email().toLowerCase().trim(),
        password: z.string()
    })
})

export const refreshTokenSchema = z.object({
    body: z.object({
        refreshToken: z.string().min(1, 'Refresh token is required')
    })
})

export type RegisterInput = z.infer<typeof registerUserSchema>['body'];
export type LoginInput    = z.infer<typeof loginUserSchema>['body'];
export type RefreshInput  = z.infer<typeof refreshTokenSchema>['body'];
