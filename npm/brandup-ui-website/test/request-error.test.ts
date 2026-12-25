import { pageRequest, WebsiteRequestError } from "../source/request-error";
import type { AjaxResponse } from "@brandup/ui-ajax";

const signal = new AbortController().signal;
const response = (status: number) => Promise.resolve({ status, data: "private" } as AjaxResponse);

it.each([400, 429, 500])("keeps HTTP %i without copying the payload", async status => {
    const result = pageRequest(response(status), signal, true);
    await expect(result).rejects.toBeInstanceOf(WebsiteRequestError);
    await expect(result).rejects.toMatchObject({ kind: "http", status });
    await expect(result).rejects.not.toHaveProperty("data");
});

it("accepts created only for a submission", async () => {
    await expect(pageRequest(response(201), signal, true)).resolves.toHaveProperty("status", 201);
    await expect(pageRequest(response(201), signal)).rejects.toMatchObject({ kind: "http", status: 201 });
});

it("distinguishes timeout, failed fetch, malformed JSON, cancellation and application errors", async () => {
    const fail = (reason: unknown) => pageRequest(Promise.reject(reason), signal);
    await expect(fail(new TypeError("Failed to fetch"))).rejects.toMatchObject({ kind: "network" });
    await expect(fail(new TypeError("The Internet connection appears to be offline."))).rejects.toMatchObject({ kind: "network" });
    await expect(fail(new DOMException("expired", "TimeoutError"))).rejects.toMatchObject({ kind: "timeout" });
    await expect(fail(new SyntaxError())).rejects.toMatchObject({ kind: "response" });
    for (const reason of [new TypeError("code error"), new DOMException("cancelled", "AbortError")])
        await expect(fail(reason)).rejects.toBe(reason);
});
