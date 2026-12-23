import routes from "./routes.json";
const ids = new Map(Object.entries(routes).map(([id, route]) => [route, id]));
export function routeFor(id: string, locale: string) {
  if (locale === "fr") return id;
  if (!Object.hasOwn(routes, id)) throw Error("Unknown page " + id);
  return routes[id as keyof typeof routes];
}
export function idFor(route: string, locale: string) {
  if (locale === "fr") return route;
  const id = ids.get(route);
  if (id === undefined) throw Error("Unknown route " + route);
  return id;
}
