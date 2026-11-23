import { z } from "zod";

/** Browser validation stays within the existing contact action's limits. */
export const landingContactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120, "Use 120 characters or fewer for your name."),
  email: z.string().trim().email("Enter a valid email address.").max(255, "Use 255 characters or fewer for your email."),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters).").max(2000, "Use 2,000 characters or fewer for your message."),
});

export type LandingContactInput = z.infer<typeof landingContactSchema>;
export type LandingContactSender = (input: LandingContactInput & { topic: "general" }) => Promise<unknown>;

export async function deliverLandingContact(input: LandingContactInput, send: LandingContactSender) {
  const data = landingContactSchema.parse(input);
  const result = await send({ ...data, topic: "general" });
  if (!result || typeof result !== "object" || !("ok" in result) || result.ok !== true) {
    throw new Error("Message receipt was not confirmed. Your message has not been cleared; please try again.");
  }
}