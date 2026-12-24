/** The document without the previews of the examples, which start and end their own controllers. */
export function withoutLivePreviews<T extends Document | HTMLElement>(root: T): T {
  return new Proxy(root, {
    get(target, key) {
      if (key === "querySelectorAll")
        return (selector: string) =>
          [...target.querySelectorAll(selector)].filter((element) => !element.closest("[data-live-preview]"));
      const value: unknown = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
