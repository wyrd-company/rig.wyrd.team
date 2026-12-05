// The build the open tab came from. Every page's words carry it, and the
// navigator refuses words from another. One value per `astro build`, since
// the module is evaluated once per build; RIG_BUILD pins it.
export const BUILD: string =
  process.env.RIG_BUILD ?? `b${Date.now().toString(36)}`;
