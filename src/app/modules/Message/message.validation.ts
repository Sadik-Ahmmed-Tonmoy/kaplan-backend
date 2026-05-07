import { z } from "zod";

const create = z.object({
  body: z.object({
    fullName: z
      .string({
        required_error: "Full name is required",
      })
      .min(1, "Full name is required"),
    email: z
      .string({
        required_error: "Email is required",
      })
      .email(),
    phone: z.string({
      required_error: "Phone number is required",
    }),
    subject: z
      .string({
        required_error: "Subject is required",
      })
      .min(1, "Subject is required"),
    message: z
      .string({
        required_error: "Message is required",
      })
      .min(1, "Message is required"),
  }),
});

const statusUpdate = z.object({
  body: z.object({
    status: z.enum(["READ", "UNREAD", "RESOLVED"], {
      required_error: "Status is required",
    }),
  }),
});

const reply = z.object({
  body: z.object({
    reply: z
      .string({
        required_error: "Reply is required",
      })
      .min(1, "Reply is required"),
  }),
});

export const messageValidationSchemas = {
  create,
  statusUpdate,
  reply,
};
