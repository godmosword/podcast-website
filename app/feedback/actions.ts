"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  FEEDBACK_HONEYPOT_FIELD,
  FEEDBACK_MIN_FILL_MS,
  FEEDBACK_PARENT_FIELD,
  FEEDBACK_STARTED_AT_FIELD,
  isParentGuardianConfirmed,
  type FeedbackActionState,
} from "@/lib/feedback/feedback-action";
import {
  FEEDBACK_ERROR,
  FEEDBACK_PARENT_REQUIRED,
  FEEDBACK_RATE_LIMITED,
  FEEDBACK_SUCCESS,
  FEEDBACK_TOO_FAST,
  FEEDBACK_UNAVAILABLE,
  FEEDBACK_VALIDATION_ERROR,
} from "@/lib/feedback/feedback-copy";
import { isFeedbackDbConfigured } from "@/lib/feedback/feedback-db";
import { persistFeedbackSubmission } from "@/lib/feedback/feedback-submit";
import { feedbackBodySchema } from "@/lib/feedback/feedback-schema";
import { requestIpFromHeaders } from "@/lib/request-ip";

export async function submitFeedback(
  _prev: FeedbackActionState,
  formData: FormData,
): Promise<FeedbackActionState> {
  const honeypot = String(formData.get(FEEDBACK_HONEYPOT_FIELD) ?? "").trim();
  if (honeypot) {
    return { status: "success", message: FEEDBACK_SUCCESS };
  }

  if (!isParentGuardianConfirmed(formData.get(FEEDBACK_PARENT_FIELD))) {
    return { status: "error", message: FEEDBACK_PARENT_REQUIRED };
  }

  const rawStarted = String(formData.get(FEEDBACK_STARTED_AT_FIELD) ?? "").trim();
  if (rawStarted) {
    const started = Number(rawStarted);
    if (Number.isFinite(started) && started > 0) {
      const elapsed = Date.now() - started;
      if (elapsed >= 0 && elapsed < FEEDBACK_MIN_FILL_MS) {
        return { status: "error", message: FEEDBACK_TOO_FAST };
      }
    }
  }

  if (!isFeedbackDbConfigured()) {
    return { status: "unavailable", message: FEEDBACK_UNAVAILABLE };
  }

  const parsed = feedbackBodySchema.safeParse({
    nickname: formData.get("nickname"),
    email: formData.get("email"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return { status: "error", message: FEEDBACK_VALIDATION_ERROR };
  }

  const persisted = await persistFeedbackSubmission({
    nickname: parsed.data.nickname,
    email: parsed.data.email,
    message: parsed.data.message,
    ip: requestIpFromHeaders(await headers()),
  });

  if (!persisted.ok) {
    if (persisted.reason === "unavailable") {
      return { status: "unavailable", message: FEEDBACK_UNAVAILABLE };
    }
    if (persisted.reason === "rate_limited") {
      return { status: "error", message: FEEDBACK_RATE_LIMITED };
    }
    return { status: "error", message: FEEDBACK_ERROR };
  }

  revalidatePath("/feedback");
  return { status: "success", message: FEEDBACK_SUCCESS };
}
