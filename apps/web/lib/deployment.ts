export function validateDeployment(env: Record<string, string | undefined>) {
  for (const key of ["API_ORIGIN", "SITE_ORIGIN"]) {
    const url = URL.parse(env[key] ?? "");
    if (
      url?.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/i.test(url.hostname)
    ) {
      throw Error(
        `Set ${key} to a public HTTPS origin without a path or credentials.`,
      );
    }
  }
}
