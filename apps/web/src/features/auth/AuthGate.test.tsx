// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthGate } from "./AuthGate.tsx";

const user = { id: "00000000-0000-4000-8000-000000000001", name: "Anna", email: "anna@example.com" };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const loggedOut = () => json(401, { error: "unauthorized" });

// Answers each request from the route table; an unknown route fails the test loudly.
function stubApi(routes: Record<string, () => Response>) {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    const route = routes[`${init?.method ?? "GET"} ${path}`];
    if (!route) throw new Error(`unexpected request ${path}`);
    return route();
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function renderGate() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AuthGate>
        <p>app content</p>
      </AuthGate>
    </QueryClientProvider>,
  );
  return client;
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.submit(screen.getByLabelText("E-mail").closest("form")!);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AuthGate", () => {
  it("shows an error when the first request fails", async () => {
    stubApi({ "GET /api/auth/me": () => json(502, {}) });
    renderGate();
    expect((await screen.findByRole("alert")).textContent).toBe("API svarer ikke");
  });

  it("keeps the app when a later refetch fails", async () => {
    let status = 200;
    stubApi({ "GET /api/auth/me": () => json(status, user) });
    const client = renderGate();
    await screen.findByText("app content");

    status = 502;
    await act(async () => {
      await client.refetchQueries({ queryKey: ["me"] });
      // TanStack Query tells components on the next tick; without this the screen is checked too early.
      await new Promise((resolve) => setTimeout(resolve));
    });

    expect(client.getQueryState(["me"])?.status).toBe("error");
    expect(screen.getByText("app content")).toBeTruthy();
    expect(screen.queryByText("API svarer ikke")).toBeNull();
  });

  it("returns to the form and drops cached data on logout", async () => {
    stubApi({
      "GET /api/auth/me": () => json(200, user),
      "POST /api/auth/logout": () => new Response(null, { status: 204 }),
    });
    const client = renderGate();
    await screen.findByText("app content");
    client.setQueryData(["private"], "someone's list");

    fireEvent.click(screen.getByRole("button", { name: "Log ud" }));

    await screen.findByRole("heading", { name: "Log ind" });
    expect(screen.queryByText("app content")).toBeNull();
    expect(client.getQueryData(["private"])).toBeUndefined();
  });
});

describe("AuthForm", () => {
  it("explains input the schema rejects without calling the API", async () => {
    const fetch = stubApi({ "GET /api/auth/me": loggedOut });
    renderGate();
    await screen.findByRole("heading", { name: "Log ind" });

    type("E-mail", "anna@example");
    type("Adgangskode", "correct horse");
    submit();

    expect((await screen.findByRole("alert")).textContent).toBe("Tjek felterne og prøv igen");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("signs up from the sign up form and shows the app", async () => {
    const fetch = stubApi({ "GET /api/auth/me": loggedOut, "POST /api/auth/signup": () => json(201, user) });
    renderGate();
    fireEvent.click(await screen.findByRole("button", { name: "Opret ny konto" }));

    type("Navn", "Anna");
    type("E-mail", "anna@example.com");
    type("Adgangskode", "correct horse");
    submit();

    await screen.findByText("app content");
    expect(fetch).toHaveBeenCalledWith("/api/auth/signup", expect.objectContaining({ method: "POST" }));
  });
});
