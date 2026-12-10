# Blog deployment

The standalone blog lives in `blog-site/`. The main MOKRI navigation points to https://blog.mokri.ge/. The old /blog.html remains accessible as a fallback and declares the new canonical URL.

Create a **separate Cloudflare Pages project** from this repository (do not change the existing main site project):

- Project name: mokri-blog (or an available unique name)
- Production branch: main
- Framework preset: None
- Root directory: leave blank (repository root)
- Build command: leave blank
- Build output directory: blog-site

Deploy and verify the assigned pages.dev URL. In the new project, choose Custom domains → Set up a custom domain → blog.mokri.ge. Follow the DNS verification steps in the dashboard. Confirm HTTPS, menu links to mokri.ge, and language controls. Only after successful activation, configure a permanent redirect from mokri.ge/blog.html if desired.

The standalone project has local copies of the shared CSS, favicon, and guide script; when modifying shared design, update those copies too. The language preference is stored separately by each origin.
