import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/store/AppShell";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/store";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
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
