const SHARE_TOKEN_STORAGE_KEY = "chatforge-share-token";
const SHARE_TOKEN_SEARCH_PARAM = "share";

export function readClientShareToken() {
  if (typeof window === "undefined") return "";

  const url = new URL(window.location.href);
  const tokenFromUrl = url.searchParams.get(SHARE_TOKEN_SEARCH_PARAM)?.trim() || "";
  if (tokenFromUrl) {
    window.localStorage.setItem(SHARE_TOKEN_STORAGE_KEY, tokenFromUrl);
    url.searchParams.delete(SHARE_TOKEN_SEARCH_PARAM);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    return tokenFromUrl;
  }

  return window.localStorage.getItem(SHARE_TOKEN_STORAGE_KEY)?.trim() || "";
}
