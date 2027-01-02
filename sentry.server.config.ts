import * as Sentry from "@sentry/nextjs";
import { createServerSentryOptions } from "./lib/sentry/sentry-options";

Sentry.init(createServerSentryOptions());
