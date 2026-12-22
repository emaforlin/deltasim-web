## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Product images

`src/assets/renders/` has renders of the Delta D0. Use them for any picture of the product, instead of drawing or looking for one. `npm run renders -- --skin <folder | .zip | .png>` makes the same shots with another skin on the screen.

Read [renders/README.md](renders/README.md) first: it lists the shots, how to place them in a page and what not to show. Look at each picture before you use it, and write its `alt` in Spanish.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
