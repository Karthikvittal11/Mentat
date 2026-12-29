import type { Instrumentation } from "next";

export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    console.info(JSON.stringify({ event: "web_monitoring_ready" }));
  }
}

export const onRequestError: Instrumentation.onRequestError = (
  _error,
  _request,
  { routeType },
) => {
  // Send only the framework's route category to the application log.
  console.error(JSON.stringify({ event: "web_request_failed", routeType }));
};
