import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { getPages, roles } from "@/config/nav";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("matches every configured role page to its content leaf", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const role of roles) {
      for (const page of getPages(role)) {
        expect(router.matchRoutes(page.path).at(-1)?.routeId).toBe(
          page.path.endsWith("/dashboard") ? "/_authenticated/$role/dashboard" : "/_authenticated/$role/$page",
        );
      }
    }
  });
  it("matches the static sign-in page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/login").at(-1)?.routeId).toBe("/login");
  });
});
