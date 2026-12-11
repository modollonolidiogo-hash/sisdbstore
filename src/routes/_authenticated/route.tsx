import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/store/AppShell";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { appsQuery, meQuery } from "@/lib/store";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // Runs on every change of screen, so it reads the saved session instead of asking the
    // network; the data itself is protected by RLS and meQuery validates the account once.
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => {
    // Warm the app list in the background: Apps, Pesquisa and Você all open from it.
    void context.queryClient.prefetchQuery(appsQuery);
    return context.queryClient.ensureQueryData(meQuery);
  },
  component: StoreLayout,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function StoreLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
