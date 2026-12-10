import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { toast } from "sonner";

import type { Locale } from "@/lib/i18n/locales";
import { appUpdatedMessage, connectionErrorMessage } from "./messages";

/**
 * Runs a server action from a form. When the request itself fails, shows an error toast (in
 * `locale`, the page's language) and returns `failedState`, so the form stays as it is. Errors
 * the server reports are normal results and pass through. A redirect reaches the client as a
 * rejected action (for example an expired session), so Next.js control-flow errors are
 * rethrown first.
 */
export async function runSaveAction<S>(
  call: () => Promise<S>,
  failedState: S,
  locale: Locale,
): Promise<S> {
  try {
    return await call();
  } catch (error) {
    unstable_rethrow(error);
    if (unstable_isUnrecognizedActionError(error)) {
      // This tab is from an older deployment.
      toast.error(appUpdatedMessage(locale));
    } else {
      console.error("Save request failed", error);
      toast.error(connectionErrorMessage(locale));
    }
    return failedState;
  }
}
