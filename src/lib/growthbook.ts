import { GrowthBook } from "@growthbook/growthbook";

const apiHost = import.meta.env.NEXT_PUBLIC_GROWTHBOOK_API_HOST;
const clientKey = import.meta.env.NEXT_PUBLIC_GROWTHBOOK_CLIENT_KEY;

export const growthbook = new GrowthBook({
  apiHost,
  clientKey,
  enableDevMode: import.meta.env.DEV,
  trackingCallback: (experiment, result) => {
    console.log("Experiment viewed", {
      experimentId: experiment.key,
      variationId: result.key,
    });

    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("event", "experiment_viewed", {
        experiment_id: experiment.key,
        variation_id: result.key,
      });
    }
  },
});

export function isGrowthBookConfigured(): boolean {
  return Boolean(apiHost && clientKey);
}
