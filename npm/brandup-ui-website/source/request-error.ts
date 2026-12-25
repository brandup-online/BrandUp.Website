import type { AjaxResponse } from "@brandup/ui-ajax";

/** Request failure without the request URL, form values or response body. */
export class WebsiteRequestError extends Error {
    override readonly name = "WebsiteRequestError";

    constructor(readonly kind: "http" | "network" | "timeout" | "response", readonly status?: number) {
        super(status === undefined ? "Website request failed: " + kind : "Website request failed: HTTP " + status);
    }
}

/** Keep cancellation and non-transport exceptions intact for the navigation pipeline. */
export async function pageRequest(request: Promise<AjaxResponse>, signal: AbortSignal, created = false): Promise<AjaxResponse> {
    let response: AjaxResponse;
    try {
        response = await request;
    }
    catch (reason) {
        if (signal.aborted)
            throw reason;
        if (reason instanceof Error && reason.name === "TimeoutError")
            throw new WebsiteRequestError("timeout");
        if (reason instanceof TypeError && /^(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.?|network error|The network connection was lost\.|The Internet connection appears to be offline\.)$/i.test(reason.message))
            throw new WebsiteRequestError("network");
        if (reason instanceof SyntaxError)
            throw new WebsiteRequestError("response");
        throw reason;
    }
    if (response.status !== 200 && !(created && response.status === 201))
        throw new WebsiteRequestError("http", response.status);
    return response;
}
