import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  // Data stays fresh for a while, so going back to a screen shows it at once instead of waiting.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 5 * 60_000, gcTime: 20 * 60_000 } },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Start loading a screen as soon as a finger or the mouse touches its link.
    defaultPreload: "intent",
    defaultPreloadDelay: 0,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
