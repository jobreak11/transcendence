import z from 'zod'

export type FormState =
  | {
      error?: ReturnType<typeof z.treeifyError<z.infer<typeof SignupFormSchema>>>;
      fields?: {
        displayName?: string;
        email?: string;
      };
      message?: string;
    }
  | undefined;



export const LoginFormSchema = z.object({
  email: z.email({ error: 'Enter your email' }).trim(),
  password: z
    .string()
    .min(1, {error: "can't be empty password"})
    // .trim()
})

export const SignupFormSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, { error: "Name must be at least 2 Characters long." }),

    email: z.email({ error: "Enter a valid email." }).trim(),

    password: z
      .string()
      .min(8, { error: "Password must be at least 8 characters long" })
      .max(200, { error: "Password must not exceed 200 characters" })
      .regex(/[A-Z]/, { error: "Password must contain at least one uppercase letter (A-Z)" })
      .regex(/[a-z]/, { error: "Password must contain at least one lowercase letter (a-z)" })
      .regex(/[0-9]/, { error: "Password must contain at least one number (0-9)" })
      .regex(/[^a-zA-Z0-9]/, { error: "Contain at least one special Character." })
      .trim(),

    confirmPassword: z.string().trim(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

