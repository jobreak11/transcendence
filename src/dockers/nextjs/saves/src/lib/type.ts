import z from 'zod'

export type FormState = | 
{
  error?: {
    errors: string[];
    properties?: {
      displayName?: {
        errors: string[];
      };
      email?: {
        errors: string[];
      };
      password?: {
        errors: string[];
      };
    };
  };
  message?: string;
  fields?: {
    displayName?: string;
    email?: string;
  };
} 
| undefined;

export const SignupFormSchema = z.object({
  displayName: z
    .string()
    .min(2, { error: "Name must be at least 2 Characters long." })
    .trim(),
  
  email: z.email({ error: "Enter a valid email."}).trim(),

  password: z
    .string()
    .min(8, { error: "Please use at least 8 characters for your password."})
    .regex(/[a-zA-Z]/, {error: "Contain at least one letter."})
    .regex(/[0-9]/, {error: 'Contain at least one number.'})
    .regex(/[^a-zA-Z0-9]/, {error: 'Contain at least one special Character.'})
    .trim(),
})

export const LoginFormSchema = z.object({
  email: z.email({ error: 'Enter your email' }).trim(),
  password: z
    .string()
    .min(1, {error: "can't be empty password"})
    // .trim()
})
