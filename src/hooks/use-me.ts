import { useSuspenseQuery } from "@tanstack/react-query";

import { meQuery } from "@/lib/store";

/** The signed-in person. Only for components under the signed-in layout, which preloads it. */
export function useMe() {
  return useSuspenseQuery(meQuery).data;
}
