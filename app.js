Warning: truncated output (original token count: 43420)
Total output lines: 1906

(() => {
  const catalog = window.ICEMAN_CATALOG;
  const projectBase = /^\/ICEMAN\.com(?:\/|$)/.test(window.location.pathname) ? "/ICEMAN.com" : "";
  const withBase = (path) => `${projectBase}${path.startsWith("/") ? path : `/${path}`}` || "/";
  const withoutBase = (path) => projectBase && (path === projectBase || path.startsWith(`${projectBase}/`)) ? path.slice(projectBase.length) || "/" : path;
  const products = catalog.products;
  const editorial = window.ICEMAN_EDITORIAL;
  function orderedRecipes() { return editorial.recipes; }
  function recipeVisual(recipe) {
    return { image:recipe.heroImage || recipe.image, alt:recipe.heroAlt || recipe.title, treatment:"dish" };
  }
  const cleanRecipeImages = {
    "brochetas-carne-papas-rejilla-chimichurri": "editorial/recipe-brochetas-generated.png",
    "carne-plancha-papas-onduladas-salsa-ajo": "editorial/home-recipe-steak-fries-v2.webp?plate=20261127",
    "waffles-iceman-franui-frutos-rojos": "editorial/recipe-waffles-franui-clean.webp",
    "pollo-hierbas-aros-cebolla-ensalada-repollo": "editorial/recipe-onion-chicken-plate.webp",
    "bowl-salmon-teriyaki-edamame-mayonesa-picante": "editorial/recipe-salmon-edamame-clean.png"
  };
  const recipeDishImage = (recipe) => cleanRecipeImages[recipe.slug] || recipeVisual(recipe).image;
  const categories = catalog.categories;
  const waNumber = "593999152518";
  const root = document.getElementById("app");
  const categoryBySlug = Object.fromEntries(categories.map((item) => [item.slug, item]));
  const stockists = [
      { name:"Supermaxi", logo:"supermaxi.png" },
      { name:"Megamaxi", logo:"megamaxi.png" },
      { name:"Mi Comisariato", logo:"mi-comisariato.png" },
      { name:"Akí", logo:"aki-white.png" },
      { name:"Gran Akí", logo:"gran-aki-white.png" },
      { name:"Tía", logo:"tia.png" },
      { name:"Mega Santa María", logo:"mega-santa-maria.png" },
      { name:"Coral Hipermercados", logo:"coral.png" },
      { name:"Del Portal Supermercados", logo:"del-portal.png" },
      { name:"Fybeca", logo:"fybeca.png" },
      { name:"Pedidos Ya", logo:"pedidos-ya-white.png" },
      { name:"Tipti", logo:"tipti.png" },
      { name:"Datu Deli", logo:"datu-deli-white.png" },
      { name:"Casa Deli", logo:"casa-deli-white.png" },
      { name:"Conorque", logo:"conorque-horizontal.png" }
    ];

  let experienceCleanup = null;
  let refreshComparisons = () => {};
  let activeFilter = "todos";
  let searchValue = "";
  let searchOpened = false;
  let menuOpened = false;
  let formStarted = false;
  let scrollSpyCleanup = null;
  let motionObserver = null;
  let stockistsCleanup = null;
  let showcaseCleanup = null;
  let recipeImageObserver = null;
  const comparisonSilhouettes = new Map();

  const track = (eventName, params = {}) => {
    if (typeof window.gtag === "function") window.gtag("event", eventName, params);
    window.dispatchEvent(new CustomEvent("iceman:analytics", { detail: { event: eventName, ...params } }));
  };
  function trackConfirmedLead() {
    // Reuse the existing Google tag, and respect the current analytics choice.
    try {
      if (!JSON.parse(localStorage.getItem("iceman-consent") || "null")?.analytics) return;
      const params = { form_id: "lead-form", form_name: "b2b_request", form_path: "/empresas", destination: "backend" };
      if (new URLSearchParams(window.location.search).get("ga4_debug") === "1") params.debug_mode = true;
      track("generate_lead", params);
    } catch { return; }
  }
  const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const webpSupported = (() => {
    try { return document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp"); }
    catch { return false; }
  })();
  const optimizedImage = (path = "") => {
    const webpPath = webpSupported ? path.replace(/\.png(?=([?#]|$))/i, ".webp") : path;
    if (!/\.webp(?:[?#]|$)/i.test(webpPath) || /[?&]v=/.test(webpPath)) return webpPath;
    const version = webpPath.includes("/catalog/prepared/papas-rejilla.webp") ? "served-rejilla-20261127" : webpPath.includes("prepared-cutout-croqueta-de-yuca") ? "served-yuca-20261127" : webpPath.includes("/prepared-cutout/") ? "comparison-20261127" : "images-20261030";
    return `${webpPath}${webpPath.includes("?") ? "&" : "?"}v=${version}`;
  };
  const asset = (name) => optimizedImage(`${projectBase}/assets/catalog/${encodeURIComponent(name)}.webp`);
  const responsiveImageAttrs = (path, sizes = "(max-width: 640px) 88vw, 480px") => {
    if (!/\/assets\/catalog\//.test(path) || !/\.webp(?:[?#]|$)/i.test(path)) return "";
    const [source, query = ""] = path.split(/(?=[?#])/, 2);
    const base = source.replace(`${projectBase}/assets/catalog/`, "");
    const key = base.replace(/\//g, "-").replace(/\.webp$/i, "");
    const suffix = query || "";
    return ` srcset="${[320,640,960].map((width) => `${projectBase}/assets/catalog/responsive/${encodeURIComponent(key)}-${width}.webp${suffix} ${width}w`).join(", ")}" sizes="${sizes}"`;
  };
  const responsiveEditorialImageAttrs = (path, sizes = "(max-width: 600px) calc(100vw - 40px), 680px") => {
    if (!/\/assets\/editorial\//.test(path) || !/\.webp(?:[?#]|$)/i.test(path)) return "";
    const [source, query = ""] = path.split(/(?=[?#])/, 2);
    const key = source.replace(`${projectBase}/assets/editorial/`, "").replace(/\.webp$/i, "");
    return ` srcset="${[480,768,960].map((width) => `${projectBase}/assets/editorial/responsive/${encodeURIComponent(key)}-${width}.webp${query} ${width}w`).join(", ")}" sizes="${sizes}"`;
  };
  const responsivePackImages = new Set(["papas-rejilla", "papas-ondulado-premium", "aros-cebolla", "waffle", "edamame-grano"]);
  const responsivePackSrcset = (name) => `${projectBase}/assets/catalog/responsive/${encodeURIComponent(name)}-180.webp 180w, ${projectBase}/assets/catalog/responsive/${encodeURIComponent(name)}-360.webp 360w, ${projectBase}/assets/catalog/responsive/${encodeURIComponent(name)}-540.webp 540w`;
  const intactSmoothiePacks = new Set(["smoothie-green", "smoothie-orange", "smoothie-red"]);
  // CI produces transparent WebP equivalents; local previews retain source PNGs.
  const productionImage = (path = "") => document.documentElement.dataset.icemanOptimized === "true"
    ? path.replace(/\.png(?=([?#]|$))/i, ".webp")
    : path;
  const cleanCutoutAssets = {
    "mix-jardinera-450": productionImage(`${projectBase}/assets/catalog/cutout/mix-jardinera-450-clean.png`),
    "papas-rejilla": productionImage(`${projectBase}/assets/catalog/cutout/papas-rejilla-clean.png`)
  };
  const cutoutAsset = (name) => cleanCutoutAssets[name] || (intactSmoothiePacks.has(name)
    ? asset(name)
    : optimizedImage(`${projectBase}/assets/catalog/cutout/${encodeURIComponent(name)}.png`));
  const editorialImage = (name) => {
    if (!/^(editorial|catalog|category)\//.test(name || "")) return asset(name);
    const imagePath = `${projectBase}/assets/${name}`;
    return /\.png(?:[?#]|$)/i.test(imagePath) ? productionImage(imagePath) : optimizedImage(imagePath);
  };

  const waLink = (message) => `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  const contactMessage = "Hola, equipo de IceMan. Me gustaría recibir información sobre sus productos.";
  const businessMessage = "Hola, equipo de IceMan. Me interesa conocer sus opciones de distribución y abastecimiento para empresas.";
  const categoryLabel = (slug) => categoryBySlug[slug]?.name || "Productos";
  const productPath = (product) => `/productos/${product.category}/${product.slug}`;
  const currentPath = () => `${window.location.pathname.replace(/\/$/, "") || "/"}${window.location.search}`;
  const publicUrl = (path) => `${window.location.origin}${withBase(withoutBase(path))}`;

  function iconArrow(direction = "right") {
    const paths = direction === "left"
      ? '<path d="M20 12H4m6-6-6 6 6 6"/>'
      : direction === "up-right"
      ? '<path d="M5 19 19 5M9 5h10v10"/>'
      : direction === "down"
      ? '<path d="M12 4v16m-6-6 6 6 6-6"/>'
      : '<path d="M4 12h16m-6-6 6 6-6 6"/>';
    return `<svg class="thin-arrow thin-arrow-${direction}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
  }

  function iconClose() {
    return '<svg class="ui-icon ui-icon-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  }

  function iconSpark() {
    return '<svg class="ui-icon ui-icon-spark" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/></svg>';
  }

  function iconWhatsApp() {
    return '<svg class="whatsapp-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 11.6a8 8 0 0 1-11.8 7L4 19.8l1.2-4A8 8 0 1 1 20 11.6Z"/><path d="M8.6 7.7c.2-.4.4-.4.7-.4h.4c.2 0 .4.1.5.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.1.4 0 .6.7 1.3 1.7 2.2 3 2.8.2.1.4.1.6-.1l.8-1c.2-.2.4-.3.7-.1l1.8.8c.3.1.4.3.4.6 0 .4-.2 1.3-.8 1.8-.6.5-1.4.7-2.3.5-1.4-.3-3.2-1.1-4.9-2.7-1.3-1.2-2.3-2.8-2.7-4.1-.4-1-.1-1.8.3-2.3.4-.4.9-.6 1.4-.6Z"/></svg>';
  }

  function setupMotion(scope = root) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("motion-enabled");
    if (!motionObserver) {
      motionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          motionObserver?.unobserve(entry.target);
        });
      }, { threshold:0.08, rootMargin:"0px 0px -7% 0px" });
    }
    const selectors = [
      ".hero-copy > *", ".hero-visual", ".trust-item", ".section-head", ".category-card",
      ".product-card", ".benefit", ".business-copy > *", ".business-art", ".brand-word",
      ".cta-band > *", ".page-heading > *", ".detail-image", ".detail-copy > *",
      ".business-lede > *", ".form-section", ".contact-card", ".about-copy > *", ".about-visual"
    ];
    [...scope.querySelectorAll(selectors.join(","))].filter((element) => !element.classList.contains("reveal")).forEach((element, index) => {
      element.classList.add("reveal");
      element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 45}ms`);
      motionObserver.observe(element);
    });
  }

  function productCard(product, prioritizeImage = false, eagerImage = false) {
    const cardImageSizes = "(max-width: 560px) 46vw, (max-width: 820px) 44vw, (max-width: 1100px) 29vw, 380px";
    return `<article class="product-card">${productScene(product, prioritizeImage === true, eagerImage === true, cardImageSizes)}<a class="product-card-link" href="${productPath(product)}" data-link data-product-link="${escapeHTML(product.slug)}"><div class="product-info"><div class="product-brand">${escapeHTML(categoryLabel(product.category))}</div><h3 class="product-title">${escapeHTML(product.name)}</h3><div class="product-meta">${escapeHTML(product.presentation)}</div><div class="product-more"><span>Conoce el producto</span>${iconArrow()}</div></div></a></article>`;
  }

  function header(path) {
    const parts = path.split("/").filter(Boolean);
    const activeNav = path.startsWith("/productos")
      ? "products"
      : path.startsWith("/empresas") ? "business"
      : path.startsWith("/nosotros") ? "about"
      : path.startsWith("/donde-encontrarnos") ? "stockists"
      : path.startsWith("/contacto") ? "contact"
      : path.startsWith("/recetas") ? "editorial"
      : "home";
    const links = [
      ["/", "Inicio", "home"], ["/productos", "Productos", "products"],
      ["/recetas", "Recetas y ocasiones", "editorial"], ["/nosotros", "Nosotros", "about"],
      ["/donde-encontrarnos", "Dónde encontrarnos", "stockists"]
    ];
    const navLink = ([href, label, key]) => `<a href="${href}" data-link data-nav="${key}" ${activeNav === key ? 'aria-current="page"' : ""}>${label}</a>`;
    return `<header class="site-header"><div class="wrap header-inner header-inner-centered">
      <nav class="desktop-nav desktop-nav-left" aria-label="Navegación principal, primera parte">${links.slice(0,2).map(navLink).join("")}</nav>
      <a href="/" data-link class="brand brand-centered" aria-label="IceMan Ecuador, inicio"><img class="brand-official-logo" src="${projectBase}/assets/iceman-logo-cliente-420.webp" alt="IceMan, alimentos congelados" width="420" height="287" fetchpriority="low" decoding="async"></a>
      <div class="header-right"><nav class="desktop-nav desktop-nav-right" aria-label="Navegación principal, segunda parte">${links.slice(2).map(navLink).join("")}</nav>
      <div class="header-actions"><button class="icon-btn" type="button" data-action="search" aria-label="Buscar productos" aria-controls="site-search-panel" aria-expanded="${searchOpened}"><span class="search-glyph" aria-hidden="true"></span></button><button class="menu-toggle" type="button" data-action="menu" aria-label="${menuOpened ? "Cerrar menú" : "Abrir menú"}" aria-expanded="${menuOpened}" aria-controls="mobile-menu"><span class="menu-lines ${menuOpened ? "is-open" : ""}" aria-hidden="true"><span></span><span></span></span></button></div></div>
      </div>
      <div class="search-bar" id="site-search-panel" ${searchOpened ? "" : "hidden"}><form class="wrap search-inner" data-form="search"><span class="search-glyph" aria-hidden="true"></span><label class="sr-only" for="site-search">Buscar productos</label><input id="site-search" type="search" name="q" placeholder="Buscar papas, vegetales, smoothies…" value="${escapeHTML(searchValue)}" autocomplete="off"><button class="search-close" type="button" data-action="close-search" aria-label="Cerrar búsqueda">${iconClose()}</button></form></div>
      <nav id="mobile-menu" class="mobile-panel ${menuOpened ? "open" : ""}" aria-label="Menú móvil" ${menuOpened ? "" : "inert"}>${links.map(([href, label, key]) => `<a href="${href}" data-link data-nav="${key}" ${activeNav === key ? 'aria-current="page"' : ""}>${label}</a>`).join("")}<a class="mobile-sub mobile-whatsapp" href="${waLink(contactMessage)}" data-wa target="_blank" rel="noopener">${iconWhatsApp()} Hablar por WhatsApp</a><a class="mobile-sub" href="/empresas" data-link>Para tu negocio ${iconArrow()}</a></nav>
    </header>`;
  }

  function setActiveNav(key) {
    root.querySelectorAll("[data-nav]").forEach((link) => {
      const isActive = link.dataset.nav === key;
      if (isActive) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function setupScrollSpy() {
    scrollSpyCleanup?.();
    scrollSpyCleanup = null;
    const sections = [...root.querySelectorAll("[data-nav-section]")];
    if (sections.length < 2) return;
    let frame = 0;
    let activeKey = null;
    const update = () => {
      frame = 0;
      const headerHeight = root.querySelector(".site-header")?.getBoundingClientRect().height || 0;
      const activationLine = headerHeight + 24;
      let current = sections[0].dataset.navSection;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= activationLine) current = section.dataset.navSection;
        else break;
      }
      if (current !== activeKey) { setActiveNav(current); activeKey = current; }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive:true });
    window.addEventListener("resize", onScroll);
    update();
    scrollSpyCleanup = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }

  function scrollToHash(hash, behavior = "smooth") {
    if (!hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) requestAnimationFrame(() => {
      const headerHeight = root.querySelector(".site-header")?.getBoundingClientRect().height || 0;
      const top = window.scrollY + target.getBoundingClientRect().top - headerHeight;
      window.scrollTo({ top:Math.max(0, top), behavior });
    });
  }

  function footer() {
    return `<footer class="site-footer"><div class="wrap"><div class="footer-grid">
      <div class="footer-brand-block"><a href="/" data-link class="brand footer-brand" aria-label="IceMan, inicio"><img class="brand-official-logo footer-official-logo" src="${projectBase}/assets/iceman-logo-cliente-420.webp" alt="IceMan, alimentos congelados" width="420" height="287" loading="lazy" decoding="async" /><span class="footer-mobile-lockup" aria-hidden="true"><img class="footer-mobile-symbol" src="${projectBase}/assets/iceman-symbol-white.webp" alt=""><img class="footer-mobile-wordmark" src="${projectBase}/assets/iceman-wordmark-white.webp" alt=""></span></a><p>Alimentos congelados, prácticos y listos para disfrutar. Una selección para cada día y para cada negocio.</p></div>
      <div class="footer-col"><h3>Productos</h3><a href="/productos/papas" data-link>Papas</a><a href="/productos/vegetales" data-link>Vegetales</a><a href="/productos/especialidades" data-link>Especialidades</a><a href="/productos/helados" data-link>Helados</a><a href="/productos" data-link>Ver catálogo completo</a></div>
      <div class="footer-col"><h3>IceMan</h3><a href="/nosotros" data-link>Nosotros</a><a href="/donde-encontrarnos" data-link>Dónde encontrarnos</a><a href="/recetas" data-link>Recetas y ocasiones</a><a href="/empresas" data-link>Para tu negocio</a><a href="/contacto" data-link>Contacto</a></div>
      <div class="footer-col"><h3>Contacto</h3><a href="${waLink(contactMessage)}" data-wa target="_blank" rel="noopener">WhatsApp · 099 915 2518</a><a href="tel:+593999152518" data-contact>Información · 099 915 2518</a></div>
    </div><div class="footer-bottom"><span>© IceMan ${new Date().getFullYear()}. Todos los derechos reservados.</span><span>Productos congelados · Ecuador</span><div class="footer-legal"><a href="/privacidad" data-link>Privacidad</a><a href="/terminos" data-link>Términos</a><button type="button" data-action="cookie-settings">Cookies</button></div></div></div></footer>`;
  }

  function pageShell(content, path) {
    experienceCleanup?.();
    experienceCleanup = null;
    window.ICEMAN_MOTION?.unmount();
    showcaseCleanup?.();
    showcaseCleanup = null;
    stockistsCleanup?.();
    stockistsCleanup = null;
    motionObserver?.disconnect();
    motionObserver = null;
    recipeImageObserver?.disconnect();
    recipeImageObserver = null;
    const floatingWhatsAppClass = path === "/empresas" ? "whatsapp-float whatsapp-float-form" : "whatsapp-float";
    const pageContent = path === "/" ? content.replace("Alimentos congelados IceMan", "Alimentos congelados IceMan") : content;
    document.querySelectorAll('script[data-schema="page"]').forEach(node=>node.remove());
    root.innerHTML = `${header(path)}<main id="main" class="fade-in">${pageContent}</main>${footer()}<a class="${floatingWhatsAppClass}" href="${waLink(contactMessage)}" data-wa target="_blank" rel="noopener" aria-label="Escribir a IceMan por WhatsApp">${iconWhatsApp()}</a>`;
    root.querySelectorAll('a[href^="#"]').forEach(link=>link.setAttribute("href",`${withBase(path)}${link.getAttribute("href")}`));
    document.querySelector(".skip-link")?.setAttribute("href",`${withBase(path)}#main`);
    setupExperience();
    setupEditorialDrag();
    setupRecipeTransforms();
    root.querySelectorAll("a[data-link]").forEach((link) => { link.href = withBase(withoutBase(link.getAttribute("href"))); });
    if (projectBase) root.querySelectorAll('img[src^="/assets/"]').forEach((image) => { image.src = `${projectBase}${image.getAttribute("src")}`; });
    updateHead(path);
    if (searchOpened) setTimeout(() => document.getElementById("site-search")?.focus(), 0);
    requestAnimationFrame(() => setupMotion());
    requestAnimationFrame(() => window.ICEMAN_MOTION?.mount(root));
    if (path === "/") requestAnimationFrame(() => { setupHomeProducts(); setupStockistsMarquee(); setupHomeRecipeIntro(); });
  }

  function updateHead(path, title, description) {
    document.title = title ? `${title} | IceMan Ecuador` : "IceMan Ecuador — Congelados para todos los días";
    const meta = document.querySelector('meta[name="description"]');
    const pageDescription = description || "Descubre el catálogo de alimentos congelados IceMan: papas, vegetales, helados, smoothies y más. Información comercial para hogares y negocios en Ecuador.";
    if (meta) meta.content = pageDescription;
    const ogTitle = document.querySelector('meta[property="og:title"]'); if (ogTitle) ogTitle.content = document.title;
    const ogDescription = document.querySelector('meta[property="og:description"]'); if (ogDescription) ogDescription.content = pageDescription;
    const twitterTitle = document.querySelector('meta[name="twitter:title"]'); if (twitterTitle) twitterTitle.content = document.title;
    const twitterDescription = document.querySelector('meta[name="twitter:description"]'); if (twitterDescription) twitterDescription.content = pageDescription;
    const robots = document.querySelector('meta[name="robots"]');
    if (robots) {
      const isSearchResults = new URLSearchParams(window.location.search).has("q");
      robots.content = title === "Página no encontrada" || isSearchResults ? "noindex,follow" : "index,follow";
    }
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.append(canonical); }
    canonical.href = `${window.location.origin}${withBase(withoutBase(window.location.pathname))}`;
    const ogUrl = document.querySelector('meta[property="og:url"]'); if (ogUrl) ogUrl.content = canonical.href;
  }

  function hero() {
    return `<section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><div class="eyebrow">Alimentos congelados</div><h1>Lo práctico también puede ser <em>extraordinario.</em></h1><p>Descubre productos listos para acompañar cada día: fáciles de preparar, versátiles y siempre a la mano.</p><div class="hero-actions"><a class="btn btn-primary" href="/productos" data-link>Explorar productos ${iconArrow()}</a><a class="btn btn-outline" href="/empresas" data-link>Cotizar para mi negocio</a></div><div class="hero-note"><span class="snow-mark" aria-hidden="true">${iconSpark()}</span><span>Conserva congelado · Prepara en minutos</span></div></div><div class="hero-visual"><img class="hero-product hero-brand-image" src="${projectBase}/assets/iceman-hero-brand.jpg" alt="Productos IceMan sanos y naturales: mix jardinera, maíz dulce, arvejas y ensalada rusa" fetchpriority="high"></div></div></section>`;
  }

  const homeShowcase = [
    { slug:"papas-air-fryer", tone:"#EFB54A" },
    { slug:"mix-jardinera-450", tone:"#86BD69" },
    { slug:"aros-de-cebolla", tone:"#65BED0" },
    { slug:"helado-paila-mora", tone:"#83AED8" }
  ].map((item) => ({ ...item, product:products.find((product) => product.slug === item.slug) })).filter((item) => item.product);

  function home() {
    const categoryPacks = {
      papas:["papas-spices","air-fryer"],
      vegetales:["mix-jardinera-450","edamame-vaina"],
      especialidades:["aros-cebolla","croqueta-yuca"],
      smoothies:["smoothie-green","smoothie-red"],
      helados:["helado-mora","helado-naranjilla"],
      waffles:["waffle"]
    };
    const categoryCards = categories.map((category) => {
      const packs = categoryPacks[category.slug] || [category.image];
      return `<a class="reference-category reference-category-${category.slug}" href="/productos/${category.slug}" data-link data-category-link="${category.slug}" aria-label="Ver categoría ${escapeHTML(category.name)}"><span class="reference-category-products" aria-hidden="true">${packs.map((pack, packIndex) => { const src = cutoutAsset(pack); const responsive = responsiveImageAttrs(src,"auto, (max-width: 560px) 42vw, (max-width: 900px) 40vw, 320px"); return `<img class="reference-category-pack reference-category-pack-${packIndex + 1}" src="${src}"${responsive} alt="" loading="lazy" fetchpriority="low" decoding="async">`; }).join("")}</span><strong>${escapeHTML(category.name)} <span class="reference-category-arrow" aria-hidden="true">→</span></strong></a>`;
    }).join("");
    const showcasePanels = homeShowcase.map(({ product, tone }) => `<article class="discovery-card" style="--panel-tone:${tone}"><a class="discovery-link" href="${productPath(product)}" data-link data-product-link="${escapeHTML(product.slug)}" aria-label="${escapeHTML(product.name)}. Pasa el cursor para conocerlo; selecciona para ver el producto." aria-expanded="false"><img class="discovery-pack discovery-pack-${escapeHTML(product.slug)}" src="${asset(product.image)}"${responsiveImageAttrs(asset(product.image),"(max-width: 640px) 25vw, 25vw")} alt="Empaque IceMan de ${escapeHTML(product.name)}" loading="lazy" decoding="async" width="480" height="480"><span class="discovery-copy"><h3>${escapeHTML(product.name)}</h3><p>${escapeHTML(product.description || "Descubre este producto IceMan, práctico y fácil de preparar.")}</p><span class="discovery-cta">Ver producto ${iconArrow()}</span></span></a></article>`).join("");
    const recipeIntroItems = [
      { slug:"brochetas-carne-papas-rejilla-chimichurri", image:"editorial/recipe-table-brochetas-fries.jpg", product:"papas-rejilla", packageImage:"papas-rejilla-completo", packageWidth:456, packageHeight:520, alt:"Mesa para compartir con brochetas, papas corte rejilla y chimichurri" },
      { slug:"pollo-hierbas-aros-cebolla-ensalada-repollo", image:"editorial/home-recipe-onion-chicken-v2.webp", product:"aros-de-cebolla", packageImage:"aros-cebolla", packageWidth:333, packageHeight:480, alt:"Pollo a las hierbas con aros de cebolla crujientes y ensalada fresca" },
      { slug:"carne-plancha-papas-onduladas-salsa-ajo", image:"editorial/home-recipe-steak-fries-v2.webp?plate=20261127", product:"corte-ondulado-900-premium", packageImage:"papas-ondulado-premium", packageWidth:480, packageHeight:347, alt:"Carne a la plancha acompañada de papas onduladas y salsa de ajo" }
    ];
    const recipeIntroCards = recipeIntroItems.map((item,index) => {
      const product = products.find((entry) => entry.slug === item.product);
      if (!product || !editorialItem(item.slug)) return "";
      const packageImage = `${projectBase}/assets/editorial/home-recipe-packs/${item.packageImage}.webp`;
      return `<figure class="recipe-intro-scene recipe-intro-scene-${index+1}"><img class="recipe-intro-dish" src="${editorialImage(item.image)}" alt="${escapeHTML(item.alt)}" loading="lazy" decoding="async" width="1200" height="800"><img class="recipe-intro-package" src="${packageImage}" alt="Empaque oficial IceMan de ${escapeHTML(product.name)}" loading="lazy" decoding="async" width="${item.packageWidth}" height="${item.packageHeight}"></figure>`;
    }).join("");
    const stockistItems = stockists.map(({ name, logo }) => `<div class="stockist-logo stockist-logo-${logo.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]/gi, "-")}" role="listitem"><img src="${optimizedImage(`${projectBase}/assets/stockists/${logo}`)}" alt="${escapeHTML(name)}" loading="lazy" decoding="async"></div>`).join("");
    const leadArticles = editorial.articles.slice(0, 3);
    return `<div class="home-hero-journey" data-hero-journey><section class="home-hero" id="inicio" data-nav-section="home"><div class="home-hero-image" data-parallax="0.16"><img src="${projectBase}/assets/editorial/golden-fries-alpine-1672.webp" srcset="${projectBase}/assets/editorial/golden-fries-alpine-480.webp 480w, ${projectBase}/assets/editorial/golden-fries-alpine-768.webp 768w, ${projectBase}/assets/editorial/golden-fries-alpine-960.webp 960w, ${projectBase}/assets/editorial/golden-fries-alpine-1200.webp 1200w, ${projectBase}/assets/editorial/golden-fries-alpine-1672.webp 1672w" sizes="100vw" alt="Papas doradas flotando sobre un paisaje alpino congelado" fetchpriority="high" decoding="async" width="1672" height="941"></div><div class="home-hero-shade"></div><div class="hero-orbit hero-orbit-one" data-pointer-depth="12" aria-hidden="true"></div><div class="hero-orbit hero-orbit-two" data-pointer-depth="-8" aria-hidden="true"></div><div class="wrap home-hero-inner"><div class="home-hero-copy"><span class="home-kicker hero-sequence">Alimentos congelados IceMan</span><h1><span class="hero-line"><span>Mucho más</span></span><span class="hero-line"><em>que congelados.</em></span></h1><p class="hero-sequence">Lo hacemos fácil. Tú lo haces especial.</p><div class="home-hero-actions hero-sequence"><a class="btn btn-primary magnetic" href="/productos" data-link>Explorar productos ${iconArrow()}</a><a class="home-hero-link" href="/donde-encontrarnos" data-link>Encuéntranos ${iconArrow()}</a></div></div><div class="hero-scroll-story" aria-hidden="true"><span>IceMan · Congelados</span><strong>Facilitamos tus días,<br>disfrutamos tus momentos.</strong><small>Productos prácticos para cada día</small></div><div class="hero-pack-wrap" data-pointer-depth="-16"><span class="hero-pack-halo" aria-hidden="true"></span><img class="hero-pack" src="${asset(homeShowcase[0].product.image)}"${responsiveImageAttrs(asset(homeShowcase[0].product.image),"(max-width: 640px) 38vw, 230px")} alt="Empaque oficial de ${escapeHTML(homeShowcase[0].product.name)} IceMan" fetchpriority="high" decoding="async"></div><div class="hero-journey-progress" aria-hidden="true"><span>01</span><i><b></b></i><span>02</span></div><span class="hero-side-note" aria-hidden="true">Del congelador a tu mesa · IceMan Ecuador</span><a class="hero-scroll" href="#productos-destacados" aria-label="Explorar productos destacados">${iconArrow("down")} Desliza para descubrir</a></div></section></div>
    <section class="reference-categories" id="productos-destacados" aria-labelledby="showcase-title" data-nav-section="products"><div class="reference-categories-intro"><span>PRODUCTOS QUE SE MUEVEN CONTIGO</span><h2 id="showcase-title">Elige, descubre, disfruta.</h2><p>Toca para descubrir, toca de nuevo para ver el producto.</p></div><div class="discovery-grid" aria-label="Productos destacados de IceMan">${showcasePanels}</div><div class="reference-categories-inner"><div class="reference-categories-heading"><h2 id="categories-title">Elige tu próximo favorito.</h2></div><div class="reference-category-grid" aria-label="Categorías de productos IceMan">${categoryCards}</div></div></section>
    <section class="home-stockists" id="donde-encontrarnos" aria-labelledby="stockists-title" data-nav-section="stockists"><div class="wrap home-stockists-head"><span class="home-kicker">02 / CERCA DE TI</span><h2 id="stockists-title">Siempre<br><em>cerca de ti.</em></h2><p>Encuentra productos IceMan en establecimientos y plataformas de Ecuador.</p></div><p class="stockists-drag-hint">Arrastra o desliza para explorar <span aria-hidden="true">↔</span></p><div class="stockists-track" id="stockists-track" role="list" tabindex="0" aria-label="Establecimientos donde encuentras productos IceMan. Usa las flechas izquierda y derecha para recorrerlos"><div class="stockists-set">${stockistItems}</div><div class="stockists-set" aria-hidden="true" inert>${stockistItems}</div></div><div class="wrap stockists-note"><a class="home-inline-link" href="/donde-encontrarnos" data-link>Ver establecimientos ${iconArrow()}</a><span>La disponibilidad y el surtido pueden variar según el establecimiento y el local.</span></div></section>
    <section class="home-recipes home-recipes-intro" id="ideas" aria-labelledby="recipes-title" data-nav-section="editorial"><span class="recipe-intro-watermark" aria-hidden="true">RECETAS</span><div class="wrap recipe-intro-layout"><div class="recipe-intro-copy"><span class="recipe-intro-kicker">INSPÍRATE CON ICEMAN</span><h2 id="recipes-title">¿Qué cocinamos hoy?</h2><p class="recipe-intro-highlight">Las buenas ideas empiezan en tu cocina.</p><p class="recipe-intro-description">Descubre nuevas formas de disfrutar tus productos favoritos.</p><a class="recipe-intro-cta" href="/recetas" data-link>Explorar recetas <span aria-hidden="true">→</span></a></div><div class="recipe-intro-gallery" aria-label="Ideas gastronómicas con productos IceMan">${recipeIntroCards}</div></div></section>
    <section class="home-business" id="para-empresas" aria-labelledby="business-title" data-nav-section="business"><div class="wrap business-editorial"><div class="home-business-image"><img src="${projectBase}/assets/editorial/business-choose-restaurant.webp" alt="Equipo de restaurante evaluando opciones para su operación" loading="eager" fetchpriority="high" decoding="async" width="1200" height="800"></div><div class="home-business-copy"><span class="home-kicker">05 / ICEMAN PARA EMPRESAS</span><h2 id="business-title">Tu cocina<br>no se detiene.</h2><p>Opciones para restaurantes, cafeterías, hoteles y comercios. Conversemos sobre los productos y presentaciones que necesita tu operación.</p><a class="btn btn-primary" href="/empresas" data-link>Contactar a Televentas ${iconArrow()}</a><a class="home-inline-link" href="${waLink(businessMessage)}" data-wa target="_blank" rel="noopener">WhatsApp · +593 99 915 2518 ${iconArrow()}</a></div></div></section>
    <section class="home-closing" aria-labelledby="closing-title"><div class="closing-image"><img src="${productionImage(`${projectBase}/assets/editorial/sharing-table.png`)}" alt="Mesa con preparaciones IceMan para compartir" loading="lazy" decoding="async" width="1600" height="1000"></div><div class="closing-shade"></div><div class="wrap closing-copy"><span class="home-kicker">IceMan está en tus mejores momentos</span><h2 id="closing-title">Elige.<br>Descubre.<br><em>Disfruta.</em></h2><p>Encuentra el próximo sabor para tu mesa.</p><a class="btn btn-primary" href="/productos" data-link>Descubrir productos ${iconArrow()}</a></div></section>`;
  }

  function setupHomeRecipeIntro() {
    const section = root.querySelector(".home-recipes-intro");
    if (!section) return;
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        section.classList.add("is-visible");
        observer.disconnect();
      }, { threshold:0.14 });
      observer.observe(section);
    } else section.classList.add("is-visible");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    section.addEventListener("pointermove", (event) => {
      const box = section.getBoundingClientRect();
      pointerX = (event.clientX - box.left) / box.width - 0.5;
      pointerY = (event.clientY - box.top) / box.height - 0.5;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        section.querySelectorAll(".recipe-intro-scene").forEach((scene, index) => {
          const depth = index - 1;
          scene.style.setProperty("--scene-pointer-x", `${(pointerX * 7 * depth).toFixed(1)}px`);
          scene.style.setProperty("--scene-pointer-y", `${(pointerY * 5 * depth).toFixed(1)}px`);
        });
        frame = 0;
      });
    }, { passive:true });
    section.addEventListener("pointerleave", () => section.querySelectorAll(".recipe-intro-scene").forEach((scene) => {
      scene.style.setProperty("--scene-pointer-x", "0px");
      scene.style.setProperty("--scene-pointer-y", "0px");
    }), { passive:true });
  }

  function setupHomeProducts() {
    const grid = root.querySelector(".discovery-grid");
    if (!grid) return;
    const products = [...grid.querySelectorAll(".discovery-pack")];
    const controller = new AbortController();
    const { signal } = controller;
    if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let frame = 0;
      let pointerX = 0;
      let pointerY = 0;
      grid.addEventListener("pointermove", (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          products.forEach((image) => {
            const bounds = image.getBoundingClientRect();
            const dx = bounds.left + bounds.width / 2 - pointerX;
            const dy = bounds.top + bounds.height / 2 - pointerY;
            const distance = Math.hypot(dx, dy);
            const force = Math.max(0, 1 - distance / 250);
            image.style.setProperty("--repel-x", `${(dx / (distance || 1) * force * 38).toFixed(1)}px`);
            image.style.setProperty("--repel-y", `${(dy / (distance || 1) * force * 38).toFixed(1)}px`);
          });
          frame = 0;
        });
      }, { passive:true, signal });
      grid.addEventListener("pointerleave", () => products.forEach((image) => {
        image.style.setProperty("--repel-x", "0px");
        image.style.setProperty("--repel-y", "0px");
      }), { signal });
      signal.addEventListener("abort", () => { if (frame) cancelAnimationFrame(frame); }, { once:true });
    }
    showcaseCleanup = () => controller.abort();
  }

  function setupStockistsMarquee() {
    const track = root.querySelector("#stockists-track");
    if (!track) return;
    const set = track.querySelector(".stockists-set");
    let frame = 0;
    let previous = 0;
    let paused = false;
    let visible = false;
    let setWidth = set.getBoundingClientRect().width;
    const pixelsPerMillisecond = .028 * 1.15;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    track.scrollLeft = setWidth;
    const tick = (now) => {
      frame = 0;
      if (!visible || paused || reduced.matches) return;
      if (!paused) {
        const elapsed = previous ? Math.min(now - previous, 50) : 16;
        track.scrollLeft -= elapsed * pixelsPerMillisecond;
        if (track.scrollLeft <= 0) track.scrollLeft += setWidth;
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    };
    const pause = () => { paused = true; if (frame) cancelAnimationFrame(frame); frame = 0; };
    const resume = () => { paused = false; previous = 0; if (visible && !frame && !reduced.matches) frame = requestAnimationFrame(tick); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
      previous = 0;
      if (visible && !frame && !reduced.matches) frame = requestAnimationFrame(tick);
      if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    observer.observe(track);
    const onVisibility = () => { visible = !document.hidden && track.getBoundingClientRect().bottom > 0 && track.getBoundingClientRect().top < innerHeight; if (visible && !frame && !reduced.matches) frame = requestAnimationFrame(tick); else if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; } };
    const onResize = () => { setWidth = set.getBoundingClientRect().width; };
    const onMotion = () => { if (reduced.matches && frame) { cancelAnimationFrame(frame); frame = 0; } else if (visible && !frame) frame = requestAnimationFrame(tick); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", onResize);
    reduced.addEventListener("change", onMotion);
    track.addEventListener("mouseenter", pause);
    track.addEventListener("mouseleave", resume);
    track.addEventListener("focusin", pause);
    track.addEventListener("focusout", resume);
    track.addEventListener("touchstart", pause, { passive:true });
    track.addEventListener("touchend", resume, { passive:true });
    track.addEventListener("touchcancel", resume, { passive:true });
    stockistsCleanup = () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("resize", onResize); reduced.removeEventListener("change", onMotion); track.removeEventListener("mouseenter", pause); track.removeEventListener("mouseleave", resume); track.removeEventListener("focusin", pause); track.removeEventListener("focusout", resume); track.removeEventListener("touchstart", pause); track.removeEventListener("touchend", resume); track.removeEventListener("touchcancel", resume); };
  }

  function breadcrumbs(parts) {
    return `<nav class="breadcrumb" aria-label="Ruta de navegación">${parts.map((part, index) => `${index ? '<span aria-hidden="true">/</span>' : ""}${part.href ? `<a href="${part.href}" data-link>${escapeHTML(part.name)}</a>` : `<span aria-current="page">${escapeHTML(part.name)}</span>`}`).join("")}</nav>`;
  }

  const editorialAll = [...editorial.recipes.map((item) => ({ ...item, kind:"recipe" })), ...editorial.articles.map((item) => ({ ...item, kind:"article" })), ...editorial.business.map((item) => ({ ...item, kind:"business" }))];
  const editorialItem = (slug) => editorialAll.find((item) => item.slug === slug);
  const productBySlug = (slug) => products.find((item) => item.slug === slug);
  const editorialPath = (item) => `/recetas/${item.slug}`;
  const articleHref = (item) => item.kind === "recipe" ? editorialPath(item) : editorialPath(item);
  function editorialCard(item, featured = false, prioritizeImage = false) {
    const imageLoading = prioritizeImage ? "eager" : "lazy";
    const imagePriority = prioritizeImage ? ' fetchpriority="high"' : "";
    const visual = item.kind === "recipe" ? recipeVisual(item) : null;
    if (visual) item = {...item, image:visual.image};
    const product = productBySlug(item.products?.[0]);
    const eyebrow = item.kind === "recipe" ? `Receta · ${item.time}` : item.category;
    if (item.kind === "recipe" && product && visual.treatment !== "pack") {
      const productAlt = `Empaque de ${product.name} IceMan, presentación ${product.presentation}`;
      const dishAlt = visual.alt;
      const dishSrc = editorialImage(item.image);
      return `<article class="editorial-card editorial-recipe-card ${featured ? "editorial-card-featured" : ""}" data-editorial-card data-category="recetas" data-search="${escapeHTML([item.title,item.description,item.category,...(item.tags || []),...(item.ingredients || []),...(item.occasions || []),product.name].join(" ").toLocaleLowerCase("es"))}">
        <button class="editorial-card-image editorial-recipe-media recipe-visual-${visual.treatment}" type="button" data-recipe-transform aria-pressed="false" aria-label="Mostrar el plato preparado de ${escapeHTML(item.title)}. Producto actual: ${escapeHTML(product.name)} IceMan.">
          <img class="editorial-recipe-product" src="${asset(product.image)}"${responsiveImageAttrs(asset(product.image),"(max-width: 600px) calc(100vw - 36px), (max-width: 900px) calc(50vw - 30px), 420px")} alt="${escapeHTML(productAlt)}" loading="${imageLoading}"${imagePriority} decoding="async">
          <img class="editorial-recipe-dish" data-src="${dishSrc}"${responsiveEditorialImageAttrs(dishSrc,"(max-width: 600px) calc(100vw - 36px), 520px")} alt="${escapeHTML(dishAlt)}" decoding="async">
          <span class="editorial-recipe-status" aria-hidden="true"><span>Producto IceMan</span><span>Listo para disfrutar</span></span>
          <span class="editorial-recipe-cue" aria-hidden="true">Toca para transformar</span>        </button>        <div class="editorial-card-copy"><div class="editorial-kicker">De nuestro producto a tu mesa</div><h3><a href="${articleHref(item)}" data-link>${escapeHTML(item.title)}</a></h3><p>${escapeHTML(item.description)}</p><div class="editorial-recipe-facts" aria-label="Detalles de la receta"><span><small>Tiempo</small><b>${escapeHTML(item.time)}</b></span…21420 tokens truncated…educed.matches){renderStory(scene,index/Math.max(1,scene.images.length-1));return;}
        const start=scene.section.getBoundingClientRect().top+window.scrollY-scene.header-(scene.flowing?window.innerHeight*.25:0);
        window.scrollTo({top:start+scene.travel*index/Math.max(1,scene.images.length-1),behavior:"smooth"});
      },{signal}));
    });
    if(scenes.length){
      window.addEventListener("scroll",scheduleScrollStories,{signal,passive:true});
      window.addEventListener("resize",measureScrollStories,{signal,passive:true});
      reduced.addEventListener("change",measureScrollStories,{signal});
      const sceneResize=new ResizeObserver(measureScrollStories);
      scenes.forEach(scene=>sceneResize.observe(scene.wrap));
      signal.addEventListener("abort",()=>{sceneResize.disconnect();if(storyFrame)cancelAnimationFrame(storyFrame);},{once:true});
      measureScrollStories();
      document.fonts?.ready.then(()=>{if(!signal.aborted)measureScrollStories();});
    }
    }
    // Sticky story scenes on desktop and mobile, with direct selection controls.
    const scenes = [...root.querySelectorAll("[data-story-selector]")].map(section => {
      const slides = [...section.querySelectorAll(".story-panel-slide")];
      return {
        section, slides,
        photos: slides.map(slide => slide.querySelector("img")),
        wrap: section.querySelector(".wrap"),
        buttons: [...section.querySelectorAll("[data-story-option]")],
        caption: section.querySelector("figcaption p"),
        items: section.dataset.storySelector === "concepts" ? storyConcepts : storyValues,
        active: 0, selection: null, travel: 0, flowing: false, stepScrolling: false
      };
    });
    if (scenes.length) {
      const compactStory = matchMedia("(max-width: 820px)");
      const limit = value => Math.min(1, Math.max(0, value));
      let storyFrame = 0;
      const renderStory = (scene, position) => {
        const { slides, photos, buttons, caption, items } = scene;
        const lower = Math.floor(position);
        const next = Math.min(lower + 1, slides.length - 1);
        const mix = limit((position - lower - .3) / .4);
        const blend = mix * mix * (3 - 2 * mix);
        const ready = index => photos[index].complete && photos[index].naturalWidth > 0;
        const requested = Math.round(position);
        const active = ready(requested) ? requested : scene.active;
        const canBlend = !reduced.matches && ready(lower) && ready(next);

        slides.forEach((slide, index) => {
          slide.style.opacity = String(canBlend
            ? (index === lower ? 1 : index === next ? blend : 0)
            : Number(index === active));
          slide.style.zIndex = String(canBlend && index === next ? 2 : 1);
        });
        if (active === scene.active) return;
        slides[scene.active].setAttribute("aria-hidden", "true");
        slides[active].setAttribute("aria-hidden", "false");
        buttons[scene.active].setAttribute("aria-pressed", "false");
        buttons[active].setAttribute("aria-pressed", "true");
        caption.textContent = items[active].text;
        scene.active = active;
      };
      const updateStories = () => {
        storyFrame = 0;
        if (signal.aborted) return;
        const bounds = scenes.map(scene => scene.section.getBoundingClientRect());
        scenes.forEach((scene, index) => {
          if (scene.selection !== null) {
            renderStory(scene, scene.selection);
            if ((scene.manual && !scene.flowing) || scene.active !== scene.selection) return;
            if (!scene.flowing) {
              const target = scene.travel * scene.selection / (scene.slides.length - 1);
              if (Math.abs(scene.header - bounds[index].top - target) <= 2) scene.selection = null;
            }
            return;
          }
          if ((scene.manual && !scene.flowing) || (!scene.stepScrolling && (bounds[index].bottom < 0 || bounds[index].top > window.innerHeight))) return;
          let progress;
          if (scene.flowing) {
            const panel = scene.section.querySelector('.story-panel-image');
            const panelBounds = typeof panel?.getBoundingClientRect === "function" ? panel.getBoundingClientRect() : null;
            progress = panelBounds
              ? limit((window.innerHeight - panelBounds.top) / Math.max(1, window.innerHeight + panelBounds.height))
              : limit((scene.header - bounds[index].top) / scene.travel);
          } else {
            progress = limit((scene.header - bounds[index].top) / scene.travel);
          }
          renderStory(scene, progress * (scene.slides.length - 1));
        });
      };
      const scheduleStories = () => {
        if (!storyFrame) storyFrame = requestAnimationFrame(updateStories);
      };
      const measureStories = () => {
        const header = root.querySelector(".site-header")?.offsetHeight || 76;
        const heights = scenes.map(scene => scene.wrap.offsetHeight);
        scenes.forEach((scene, index) => {
          // svh stays stable while Safari expands or hides its browser bars.
          const viewport = scene.section.querySelector(".story-viewport-size")?.offsetHeight || window.innerHeight;
          const stepDistance = Math.max(260, viewport * .5);
          const available = viewport - header;
          const canStep = !reduced.matches && scene.slides.length > 1;
          const manual = reduced.matches || (!canStep && heights[index] > available + 2);
          if (manual !== scene.manual) scene.selection = null;
          // Taller compositions enter naturally before pinning at their bottom.
          // Keep the photos at their approved dimensions on short phones too.
          // Pin at the real header edge so the entire mobile composition is
          // caught as it enters the viewport, instead of sliding past the
          // heading while trying to fit a taller wrapper.
          scene.header = header;
          scene.manual = manual;
          scene.stepScrolling = canStep;
          scene.flowing = manual && !reduced.matches;
          scene.caption.setAttribute("aria-live", manual || canStep ? "polite" : "off");
          scene.travel = canStep
            ? stepDistance * Math.max(1, scene.slides.length - 1)
            : compactStory.matches ? heights[index] * 1.1 : Math.min(340, heights[index] * .63);
          scene.section.classList.toggle("is-flowing", manual);
          scene.section.classList.toggle("is-step-scrolling", canStep);
          scene.section.style.setProperty("--story-header", `${scene.header}px`);
          scene.section.querySelectorAll(".story-step-marker").forEach((marker, markerIndex) => {
            marker.hidden = !canStep;
            if (canStep) marker.style.top = `${markerIndex * stepDistance}px`;
          });
          const sceneHeight = heights[index] + (canStep
            ? scene.travel
            : manual ? 0 : scene.travel);
          scene.section.style.setProperty("--story-scene-height", manual && !canStep ? "auto" : `${sceneHeight}px`);
        });
        scheduleStories();
      };
      const cancelStorySelection = () => {
        scenes.forEach(scene => {
          if (!reduced.matches) scene.selection = null;
        });
        scheduleStories();
      };
      // One gesture advances one word; the first/last word releases the page.
      // Keep the existing image layout and use its measured sticky bounds.
      let stepAnimation = 0;
      let wheelIdle = 0;
      let wheelCaptured = false;
      let touchGesture = null;
      const stopStepAnimation = () => {
        if (stepAnimation) cancelAnimationFrame(stepAnimation);
        stepAnimation = 0;
      };
      const stepState = scene => {
        const start = scene.section.getBoundingClientRect().top + window.scrollY - scene.header;
        const total = scene.slides.length - 1;
        return {start, end: start + scene.travel, total, distance: scene.travel / total};
      };
      const stepTarget = direction => {
        if (reduced.matches) return null;
        const y = window.scrollY;
        const approach = Math.min(240, window.innerHeight * .3);
        for (const scene of scenes) {
          if (!scene.stepScrolling) continue;
          const state = stepState(scene);
          if (y < state.start - approach || y > state.end + approach) continue;
          // Outside the timeline, only capture input heading into the scene.
          if (direction > 0 && y >= state.end - 2) continue;
          if (direction < 0 && y <= state.start + 2) continue;
          const position = (y - state.start) / state.distance;
          const index = direction > 0
            ? Math.min(state.total, Math.floor(position + .02) + 1)
            : Math.max(0, Math.ceil(position - .02) - 1);
          return {scene, index: Math.max(0, Math.min(state.total, index))};
        }
        return null;
      };
      const advanceStep = target => {
        stopStepAnimation();
        cancelStorySelection();
        const from = window.scrollY;
        let started;
        const animate = time => {
          if (signal.aborted) return;
          if (started === undefined) started = time;
          const progress = limit((time - started) / 420);
          const ease = progress * progress * (3 - 2 * progress);
          const state = stepState(target.scene);
          const to = state.start + target.index * state.distance;
          window.scrollTo({top: from + (to - from) * ease, behavior: "instant"});
          scheduleStories();
          stepAnimation = progress < 1 ? requestAnimationFrame(animate) : 0;
        };
        stepAnimation = requestAnimationFrame(animate);
      };
      const skipStepInput = event => event.ctrlKey || event.metaKey || event.altKey
        || event.target?.closest?.("input,textarea,select,[contenteditable='true'],[role='dialog'],.mobile-menu");
      const handleStoryWheel = event => {
        if (skipStepInput(event) || Math.abs(event.deltaY) < 1 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        const target = stepTarget(event.deltaY > 0 ? 1 : -1);
        if (!wheelCaptured && !stepAnimation && !target) { cancelStorySelection(); return; }
        event.preventDefault();
        if (!wheelCaptured && !stepAnimation) advanceStep(target);
        wheelCaptured = true;
        clearTimeout(wheelIdle);
        // Momentum from the same trackpad gesture cannot skip the next word.
        wheelIdle = setTimeout(() => { wheelCaptured = false; wheelIdle = 0; }, 180);
      };
      const handleStoryTouchStart = event => {
        touchGesture = null;
        if (skipStepInput(event) || event.touches.length !== 1) return;
        const touch = event.touches[0];
        touchGesture = {x: touch.clientX, y: touch.clientY, target: null, captured: false};
        cancelStorySelection();
      };
      const handleStoryTouchMove = event => {
        if (!touchGesture || event.touches.length !== 1) { touchGesture = null; return; }
        const touch = event.touches[0];
        const dx = touch.clientX - touchGesture.x;
        const dy = touchGesture.y - touch.clientY;
        if (!touchGesture.captured && Math.abs(dx) > Math.abs(dy)) { touchGesture = null; return; }
        const target = stepTarget(dy > 0 ? 1 : -1);
        if (!touchGesture.captured && !stepAnimation && !target) { touchGesture = null; return; }
        // Cancel the first vertical movement before Safari begins native momentum.
        event.preventDefault();
        touchGesture.captured = true;
        touchGesture.target = Math.abs(dy) >= 28 && !stepAnimation ? target : null;
      };
      const handleStoryTouchEnd = () => {
        const target = touchGesture?.target;
        touchGesture = null;
        if (target && !stepAnimation) advanceStep(target);
      };
      const handleStoryKey = event => {
        if (skipStepInput(event) || event.target?.closest?.("a,button")) return;
        const direction = ["ArrowDown", "PageDown"].includes(event.key) ? 1
          : ["ArrowUp", "PageUp"].includes(event.key) ? -1
          : event.key === " " ? (event.shiftKey ? -1 : 1) : 0;
        if (!direction) { stopStepAnimation(); cancelStorySelection(); return; }
        const target = stepTarget(direction);
        if (!stepAnimation && !target) { cancelStorySelection(); return; }
        event.preventDefault();
        if (!stepAnimation && !event.repeat) advanceStep(target);
      };
      scenes.forEach(scene => {
        scene.photos.forEach(photo => photo.addEventListener("load", scheduleStories, {signal}));
        scene.buttons.forEach((button, index) => button.addEventListener("click", () => {
          stopStepAnimation();
          scene.selection = index;
          renderStory(scene, index);
          if (scene.manual) return;
          const start = scene.section.getBoundingClientRect().top + window.scrollY - scene.header;
          window.scrollTo({top: start + scene.travel * index / (scene.slides.length - 1), behavior: "smooth"});
        }, {signal}));
      });
      window.addEventListener("scroll", scheduleStories, {signal, passive: true});
      window.addEventListener("resize", measureStories, {signal, passive: true});
      window.addEventListener("wheel", handleStoryWheel, {signal, passive: false});
      window.addEventListener("touchstart", handleStoryTouchStart, {signal, passive: true});
      window.addEventListener("touchmove", handleStoryTouchMove, {signal, passive: false});
      window.addEventListener("touchend", handleStoryTouchEnd, {signal, passive: true});
      window.addEventListener("touchcancel", () => { touchGesture = null; }, {signal, passive: true});
      window.addEventListener("pointerdown", () => { stopStepAnimation(); cancelStorySelection(); }, {signal, passive: true});
      window.addEventListener("keydown", handleStoryKey, {signal});
      reduced.addEventListener("change", measureStories, {signal});
      const sceneResize = new ResizeObserver(measureStories);
      scenes.forEach(scene => sceneResize.observe(scene.wrap));
      signal.addEventListener("abort", () => {
        sceneResize.disconnect();
        stopStepAnimation();
        clearTimeout(wheelIdle);
        if (storyFrame) cancelAnimationFrame(storyFrame);
      }, {once: true});
      measureStories();
    }
    const hero=root.querySelector("[data-reveal-hero]");
    if(hero){
      const update=e=>{ if (e.target.closest("a,button")) return; const rect=hero.getBoundingClientRect(); hero.style.setProperty("--reveal-x",`${e.clientX-rect.left}px`);hero.style.setProperty("--reveal-y",`${e.clientY-rect.top}px`);hero.classList.add("is-revealing");};
      hero.addEventListener("pointermove",update,{signal,passive:true});
      hero.addEventListener("pointerdown",update,{signal,passive:true});
      hero.addEventListener("pointerleave",()=>hero.classList.remove("is-revealing"),{signal});
      hero.addEventListener("pointercancel",()=>hero.classList.remove("is-revealing"),{signal});
      hero.querySelector("[data-reveal-toggle]").addEventListener("click",e=>{ const active=hero.classList.toggle("is-photo-visible");e.currentTarget.setAttribute("aria-pressed",String(active));e.currentTarget.innerHTML=active?`Volver a los empaques ${iconArrow("up-right")}`:`Descubre nuestra mesa ${iconArrow("up-right")}`;},{signal});
    }
    const marquee=root.querySelector(".recipe-marquee");
    if(marquee){
      const observer=new IntersectionObserver(([entry])=>marquee.classList.toggle("is-offscreen",!entry.isIntersecting));observer.observe(marquee);
      signal.addEventListener("abort",()=>observer.disconnect(),{once:true});
      marquee.querySelector("button").addEventListener("click",e=>{const paused=marquee.classList.toggle("is-paused");e.currentTarget.setAttribute("aria-pressed",String(paused));e.currentTarget.textContent=paused?"Reanudar títulos ▶":"Pausar títulos Ⅱ";},{signal});
    }
    const recipeCards=[...root.querySelectorAll(".recipe-library-list .recipe-cover")];
    if(recipeCards.length && "IntersectionObserver" in window){
      const cardObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        entry.target.classList.remove("is-entering");
        entry.target.classList.add("is-entered");
        cardObserver.unobserve(entry.target);
      }),{threshold:.08,rootMargin:"0px 0px -4% 0px"});
      recipeCards.forEach(card=>{card.classList.add("is-entering");cardObserver.observe(card);});
      signal.addEventListener("abort",()=>cardObserver.disconnect(),{once:true});
    }
    experienceCleanup=()=>{controller.abort();};
  }
  function notFound(path) {
    pageShell(`<section class="not-found"><div><div class="eyebrow" style="justify-content:center">Página no encontrada</div><h1>Sigamos explorando.</h1><p>El enlace puede haber cambiado.</p><a class="btn btn-primary" href="/productos" data-link>Ver productos ${iconArrow()}</a></div></section>`, path);
    updateHead(path, "Página no encontrada", "El enlace solicitado no se encontró. Explora el catálogo de productos IceMan.");
  }

  function legalPage(path, kind) {
    const privacy = kind === "privacy";
    const title = privacy ? "Política de privacidad" : "Términos y condiciones";
    const copy = privacy
      ? `<p><strong>Responsable:</strong> IceMan Ecuador.</p><h2>Datos y finalidad</h2><p>El formulario para empresas solicita nombre, empresa, ciudad, teléfono, correo y tipo de negocio, además de campos opcionales. Se envían a Formspree para recibir y gestionar tu solicitud comercial y permitir que IceMan te contacte. Los enlaces de WhatsApp permiten contactar al equipo por ese servicio.</p><h2>Cookies y analítica</h2><p>El sitio usa almacenamiento local para recordar preferencias. Google Analytics 4 (ID G-EP2322YPPC) solo se carga si la persona acepta analítica; Google puede usar cookies y recibir datos de uso. La elección se cambia desde «Cookies» en el pie.</p><h2>Servicios externos</h2><p>Al abrir WhatsApp, Instagram o Google Maps se accede a servicios sujetos a sus propias políticas. El sitio no controla su tratamiento de datos.</p><h2>Contacto y derechos</h2><p>Para consultas de privacidad o ejercer tus derechos, visita la página de <a href="/contacto" data-link>Contacto</a>.</p>`
      : `<p>Al navegar el sitio, la persona visitante acepta usarlo conforme a la ley y no interferir con su funcionamiento.</p><h2>Contenido y propiedad intelectual</h2><p>Los textos, marcas, fotografías y demás materiales se muestran con fines informativos y pertenecen a sus respectivos titulares. No se autoriza su reproducción comercial sin permiso.</p><h2>Productos y solicitudes</h2><p>El catálogo es informativo. Presentaciones, disponibilidad y características pueden cambiar; confirma la información con el equipo comercial. Una solicitud no constituye oferta ni confirma una compra.</p><h2>Servicios externos</h2><p>Los enlaces a WhatsApp, Instagram, Google Maps y otros servicios se rigen por las condiciones de sus proveedores.</p><h2>Responsabilidad y contacto</h2><p>Para consultas, visita la página de <a href="/contacto" data-link>Contacto</a>.</p>`;
    pageShell(`<section class="page-intro"><div class="wrap">${breadcrumbs([{name:"Inicio",href:"/"},{name:title}])}<div class="page-heading"><div class="eyebrow">IceMan Ecuador</div><h1>${title}</h1><p>${privacy ? "Información sobre datos y preferencias de analítica." : "Condiciones generales para navegar este sitio web."}</p></div></div></section><section class="section legal-page"><div class="wrap legal-copy">${copy}</div></section>`,path);
    updateHead(path,title,privacy ? "Información sobre datos tratados por el sitio IceMan Ecuador, el formulario y las preferencias de analítica." : "Condiciones generales de uso del sitio y catálogo IceMan Ecuador.");
  }

  function consentUI(force = false) {
    const host=document.getElementById("consent-root"); if (!host) return;
    if (localStorage.getItem("iceman-consent") && !force) { host.innerHTML=""; return; }
    host.innerHTML=`<section class="cookie-banner" role="dialog" aria-label="Preferencias de analítica" aria-describedby="cookie-description"><div><strong>Tu privacidad importa</strong><p id="cookie-description">Google Analytics solo se carga si aceptas analítica.</p></div><div class="cookie-actions"><button type="button" data-consent="reject">Rechazar analítica</button><button type="button" data-consent="accept">Aceptar analítica</button></div></section>`;
  }

  function saveConsent(analytics) {
    localStorage.setItem("iceman-consent",JSON.stringify({essential:true,analytics,updatedAt:new Date().toISOString()}));
    if (analytics) {
      window.dataLayer=window.dataLayer||[]; window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
      window.gtag("js",new Date()); window.gtag("config","G-EP2322YPPC",{anonymize_ip:true});
      if (!document.querySelector("script[data-iceman-analytics]")) { const script=document.createElement("script"); script.async=true; script.src="https://www.googletagmanager.com/gtag/js?id=G-EP2322YPPC"; script.dataset.icemanAnalytics="true"; document.head.append(script); }
    } else if (typeof window.gtag === "function") window.gtag("consent","update",{analytics_storage:"denied"});
    consentUI();
  }

  function render() {
    scrollSpyCleanup?.();
    scrollSpyCleanup = null;
    const path = withoutBase(window.location.pathname).replace(/\/$/, "") || "/";
    const parts = path.split("/").filter(Boolean);
    if (path === "/") { activeFilter = "todos"; pageShell(home(), path); setupScrollSpy(); addSchema({ "@context":"https://schema.org", "@type":"Organization", name:"IceMan Ecuador", url:publicUrl("/"), telephone:"+593 99 915 2518", contactPoint:{ "@type":"ContactPoint", telephone:"+593 99 915 2518", contactType:"sales", areaServed:"EC" } }); }
    else if (path === "/productos") catalogPage(path);
    else if (path === "/productos/air-fryer") { history.replaceState({}, "", withBase("/productos/papas")); catalogPage("/productos/papas", "papas"); }
    else if (parts[0] === "productos" && parts.length === 2 && categoryBySlug[parts[1]]) catalogPage(path, parts[1]);
    else if (parts[0] === "productos" && parts.length >= 3) {
      const slug = parts[parts.length - 1]; const product = products.find((item) => item.slug === slug);
      product ? productPage(product, path) : notFound(path);
    }
    else if (path === "/recetas") editorialPage(path);
    else if (parts[0] === "recetas" && parts.length === 2) { const item = editorialItem(parts[1]); item ? editorialDetail(item,path) : notFound(path); }
    else if (path === "/empresas") businessPage(path);
    else if (path === "/contacto") contactPage(path);
    else if (path === "/donde-encontrarnos") stockistsPage(path);
    else if (path === "/nosotros") aboutPage(path);
    else if (path === "/privacidad") legalPage(path,"privacy");
    else if (path === "/terminos") legalPage(path,"terms");
    else notFound(path);
    document.body.classList.toggle("menu-open", menuOpened);
  }

  function navigate(href, { replace = false, sharedImage = null } = {}) {
    const url = new URL(href, window.location.origin);
    const target = `${withBase(withoutBase(url.pathname))}${url.search}${url.hash}`;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    searchOpened = false; menuOpened = false; searchValue = "";
    const commit = () => {
      if (replace) history.replaceState({}, "", target); else history.pushState({}, "", target);
      render();
      const main = root.querySelector("main"); main?.setAttribute("tabindex","-1"); main?.focus({preventScroll:true});
      if (url.hash) scrollToHash(url.hash, reducedMotion ? "auto" : "smooth");
      else window.scrollTo({ top:0, behavior:"auto" });
    };
    if (sharedImage && !reducedMotion && document.startViewTransition) {
      sharedImage.style.viewTransitionName = "iceman-editorial-image";
      const transition = document.startViewTransition(() => {
        commit();
        const targetImage = root.querySelector(".editorial-detail-image img");
        if (targetImage) targetImage.style.viewTransitionName = "iceman-editorial-image";
      });
      transition.finished.finally(() => { root.querySelector(".editorial-detail-image img")?.style.removeProperty("view-transition-name"); });
    } else commit();
  }

  root.addEventListener("click", (event) => {
    const discoveryLink = event.target.closest(".discovery-link");
    if (discoveryLink && !matchMedia("(hover: hover) and (pointer: fine)").matches && !discoveryLink.closest(".discovery-card").classList.contains("is-revealed")) {
      event.preventDefault();
      const card = discoveryLink.closest(".discovery-card");
      root.querySelectorAll(".discovery-card.is-revealed").forEach((openCard) => {
        if (openCard !== card) { openCard.classList.remove("is-revealed"); openCard.querySelector(".discovery-link")?.setAttribute("aria-expanded", "false"); }
      });
      card.classList.add("is-revealed");
      discoveryLink.setAttribute("aria-expanded", "true");
      return;
    }
    const recipeTransform = event.target.closest("[data-recipe-transform]");
    if (recipeTransform) {
      if (event.detail > 0 && matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      setRecipeTransform(recipeTransform, recipeTransform.getAttribute("aria-pressed") !== "true");
      return;
    }
    const anchor = event.target.closest("a");
    if (anchor?.dataset.productLink && anchor.closest(".related-track,.editorial-rail")) track("related_product_click", { product_slug: anchor.dataset.productLink });
    if (anchor?.hasAttribute("data-link") && withoutBase(new URL(anchor.href, window.location.origin).pathname) === "/contacto") track("contact_click", { target:"contact_page" });
    const isPlainInternalClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (anchor?.hasAttribute("data-link") && isPlainInternalClick && !anchor.hasAttribute("download") && (!anchor.target || anchor.target === "_self")) { event.preventDefault(); navigate(anchor.getAttribute("href"), { sharedImage:anchor.closest(".editorial-recipe-card")?.querySelector(".editorial-recipe-dish") || anchor.closest(".home-recipe,.editorial-card")?.querySelector("img") || null }); return; }
    if (anchor?.hasAttribute("data-wa")) track("whatsapp_click", { placement: anchor.classList.contains("whatsapp-float") ? "floating" : "link" });
    if (anchor?.hasAttribute("data-contact")) track("contact_click", { target: anchor.getAttribute("href") });
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (event.target.closest("[data-load-map]")) {
      const frame=document.createElement("iframe"); frame.className="contact-map"; frame.title="Mapa de IceMan, matriz en Carcelén Industrial, Quito"; frame.loading="lazy"; frame.referrerPolicy="no-referrer-when-downgrade"; frame.allowFullscreen=true; frame.src="https://maps.google.com/maps?q=Antonio%20Castillo%20OE1-464%20y%20Av.%20Juan%20de%20Selis%2C%20Carcel%C3%A9n%20Industrial%2C%20Quito%2C%20Ecuador&output=embed"; event.target.closest(".contact-map-placeholder").replaceWith(frame); return;
    }
    if (action === "cookie-settings") { event.preventDefault(); consentUI(true); document.querySelector('[data-consent="reject"]')?.focus(); }
    if (action === "search" || action === "close-search" || action === "menu") {
      menuOpened = action === "menu" ? !menuOpened : false;
      searchOpened = action === "search" ? !searchOpened : false;
      document.body.classList.toggle("menu-open", menuOpened);
      const menu = root.querySelector(".mobile-panel");
      menu.classList.toggle("open", menuOpened);
      menu.inert = !menuOpened;
      const toggle = root.querySelector('[data-action="menu"]');
      toggle.setAttribute("aria-expanded", String(menuOpened));
      toggle.setAttribute("aria-label", menuOpened ? "Cerrar menú" : "Abrir menú");
      toggle.querySelector(".menu-lines").classList.toggle("is-open", menuOpened);
      root.querySelector(".search-bar").hidden = !searchOpened;
      root.querySelector('[data-action="search"]').setAttribute("aria-expanded", String(searchOpened));
      if (menuOpened) menu.querySelector("a")?.focus({ preventScroll:true });
      else if (searchOpened) root.querySelector("#site-search")?.focus({ preventScroll:true });
      else root.querySelector(`[data-action="${action === "menu" ? "menu" : "search"}"]`)?.focus({ preventScroll:true });
    }
    if (action === "clear-search") { searchValue = ""; navigate("/productos"); }
    const filter = event.target.closest("[data-filter]")?.dataset.filter;
    if (filter) {
      navigate(filter === "todos" ? "/productos" : `/productos/${filter}`);
    }
    const scroll = event.target.closest("[data-scroll]");
    if (scroll) document.getElementById(`${scroll.dataset.scroll}-track`)?.scrollBy({ left:Number(scroll.dataset.direction) * 300, behavior:"smooth" });
    const editorialScroll = event.target.closest("[data-scroll-editorial]");
    if (editorialScroll) document.getElementById(editorialScroll.dataset.scrollEditorial)?.scrollBy({ left:Number(editorialScroll.dataset.direction) * 300, behavior:"smooth" });
    const editorialFilter = event.target.closest("[data-editorial-filter]");
    if (editorialFilter) {
      root.querySelectorAll("[data-editorial-filter]").forEach((button) => { const active = button === editorialFilter; button.classList.toggle("is-active",active); button.setAttribute("aria-pressed",String(active)); });
      const updateResults = () => applyEditorialSearch(root.querySelector("#editorial-search")?.value || "", editorialFilter.dataset.editorialFilter);
      if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(updateResults);
      else updateResults();
    }
    const choice = event.target.closest("[data-choice]");
    if (choice) { root.querySelectorAll(`[data-choice="${choice.dataset.choice}"]`).forEach((button) => { const active = button === choice; button.classList.toggle("is-selected",active); button.setAttribute("aria-pressed",String(active)); }); updatePlanner(); }
    const audience = event.target.closest("[data-business-audience]");
    if (audience) {
      root.querySelectorAll("[data-business-audience]").forEach((button) => button.setAttribute("aria-pressed", String(button === audience)));
      const type = root.querySelector("#lead-business-type");
      if (type) { type.value = audience.dataset.businessAudience; type.closest(".field")?.classList.remove("has-error"); type.setAttribute("aria-invalid", "false"); }
      const status = root.querySelector("#business-audience-status");
      if (status) status.textContent = `${audience.textContent.trim()} seleccionado. Completa los productos de interés en el formulario.`;
    }
    if (event.target.closest('[data-action="copy-link"]')) {
      const status = root.querySelector("#copy-status");
      navigator.clipboard?.writeText(window.location.href).then(() => { if (status) status.textContent = "Enlace copiado"; }).catch(() => { if (status) status.textContent = "Copia la dirección desde tu navegador"; });
    }
    const occasionLink = event.target.closest("[data-occasion-link]");
    if (occasionLink) {
      event.preventDefault();
      root.querySelectorAll("[data-editorial-filter]").forEach((button) => {
        const active = button.dataset.editorialFilter === "recetas";
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      const slug = occasionLink.dataset.occasionLink;
      const occasion = editorial.occasions.find((item) => item.slug === slug);
      const relatedRecipes = editorial.recipes.filter((recipe) =>
        (recipe.occasions || []).includes(slug)
        || (recipe.products || []).some((product) => occasion?.products.includes(product))
      );
      const relatedSlugs = new Set(relatedRecipes.map((recipe) => recipe.slug));
      const search = root.querySelector("#editorial-search");
      if (search) search.value = "";
      root.querySelectorAll("[data-editorial-card][data-category='recetas']").forEach((card) => {
        card.hidden = !relatedSlugs.has(card.dataset.recipeSlug);
      });
      root.querySelectorAll("[data-editorial-card]").forEach((card) => {
        if (card.dataset.category !== "recetas") card.hidden = true;
      });
      const empty = root.querySelector("#editorial-empty");
      if (empty) empty.hidden = relatedSlugs.size > 0;
      const status = root.querySelector("#editorial-search-status");
      if (status) status.textContent = `${relatedSlugs.size} ${relatedSlugs.size === 1 ? "idea" : "ideas"} para ${occasion?.title || "esta ocasión"}`;
      root.querySelector("#editorial-card-grid")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }
  });

  function applyEditorialSearch(query, filter = root.querySelector("[data-editorial-filter].is-active")?.dataset.editorialFilter || "todos") {
    const normalized = query.trim().toLocaleLowerCase("es");
    const cards = [...root.querySelectorAll("[data-editorial-card]")];
    let shown = 0;
    cards.forEach((card) => {
      const matchesFilter = filter === "todos" || card.dataset.category === filter;
      const matchesQuery = !normalized || card.dataset.search.includes(normalized.normalize("NFD").replace(/[\u0300-\u036f]/g,""));
      card.hidden = !(matchesFilter && matchesQuery); if (!card.hidden) shown++;
    });
    const occasionSection = root.querySelector('[data-editorial-section="ocasiones"]');
    if (occasionSection) occasionSection.hidden = !(filter === "todos" || filter === "ocasiones") || Boolean(normalized);
    const productSection = root.querySelector('[data-editorial-section="recetas"]');
    if (productSection) productSection.hidden = !(filter === "todos" || filter === "recetas") || Boolean(normalized);
    const businessSection = root.querySelector('[data-editorial-section="negocios"]');
    if (businessSection) businessSection.hidden = !(filter === "todos" || filter === "negocios") || Boolean(normalized);
    const empty = root.querySelector("#editorial-empty"); if (empty) empty.hidden = shown > 0;
    const status = root.querySelector("#editorial-search-status"); if (status) status.textContent = normalized ? `${shown} ${shown === 1 ? "resultado" : "resultados"}` : "";
    const productResults = root.querySelector("#editorial-product-results");
    let matchedProducts = [];
    if (productResults && normalized && filter !== "nutricion" && filter !== "negocios" && filter !== "ocasiones") matchedProducts = products.filter((product) => [product.name,product.brand,product.presentation,categoryLabel(product.category),product.description,...product.prep].join(" ").toLocaleLowerCase("es").includes(normalized));
    if (productResults) productResults.innerHTML = matchedProducts.length ? `<div class="editorial-product-results-head"><span>PRODUCTOS</span><a href="/productos?q=${encodeURIComponent(query)}" data-link>Ver catálogo ${iconArrow()}</a></div><div class="product-grid editorial-search-products">${matchedProducts.slice(0,6).map((product,index)=>productCard(product,index<4,index<2)).join("")}</div>` : "";
    if (status && normalized) status.textContent = `${shown + matchedProducts.length} ${(shown + matchedProducts.length) === 1 ? "resultado" : "resultados"}`;
    if (empty) { empty.hidden = shown > 0 || matchedProducts.length > 0 || filter === "ocasiones"; empty.textContent = "No encontramos ideas con esa búsqueda. Prueba con “papas”, “reunión” o “congelado”."; }
  }
  root.addEventListener("input", (event) => { if (event.target.id === "editorial-search") applyEditorialSearch(event.target.value); });

  root.addEventListener("submit", async (event) => {
    const form = event.target;
    if (form.matches('[data-form="search"]')) {
      event.preventDefault(); const value = new FormData(form).get("q")?.toString().trim() || "";
      searchValue = value; track("search"); searchOpened = false; navigate(value ? `/productos?q=${encodeURIComponent(value)}` : "/productos"); return;
    }
    if (form.id !== "lead-form") return;
    event.preventDefault();
    const errorBox = document.getElementById("form-error"); const successBox = document.getElementById("form-success"); errorBox.classList.remove("show"); successBox.classList.remove("show");
    const controls = [...form.querySelectorAll("input[required], select[required]")]; let firstInvalid = null;
    controls.forEach((field) => {
      const wrapper = field.closest(".field"); const value = field.type === "checkbox" ? field.checked : field.value.trim(); let invalid = !value;
      if (field.name === "email" && value) invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      if (field.name === "phone" && value) invalid = value.replace(/\D/g, "").length < 7;
      if (wrapper) { wrapper.classList.toggle("has-error", invalid); field.setAttribute("aria-invalid", String(invalid)); }
      if (invalid && !firstInvalid) firstInvalid = field;
    });
    const consent = form.elements.consent;
    form.querySelector(".consent-error").style.display = consent.checked ? "none" : "block";
    if (!consent.checked && !firstInvalid) firstInvalid = consent;
    if (firstInvalid) { firstInvalid.focus(); errorBox.textContent = "Revisa los campos marcados para continuar."; errorBox.classList.add("show"); return; }
    if (form.dataset.submitting === "true") return;
    if (form.elements.website.value.trim()) return;
    form.dataset.submitting = "true";
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) { submitButton.disabled = true; submitButton.setAttribute("aria-busy","true"); }
    const values = new FormData(form);
    const chosen = values.getAll("interests");
    const message = [
      "Hola, equipo de IceMan. Me interesa conocer sus opciones de distribución y abastecimiento para empresas.",
      `Nombre: ${values.get("name")}`,
      `Empresa: ${values.get("company")}`,
      values.get("role") ? `Cargo: ${values.get("role")}` : "",
      `Ciudad: ${values.get("city")}`,
      `Teléfono / WhatsApp: ${values.get("phone")}`,
      `Correo: ${values.get("email")}`,
      `Tipo de negocio: ${values.get("business_type")}`,
      chosen.length ? `Productos de interés: ${chosen.join(", ")}` : "",
      values.get("volume") ? `Volumen o necesidad: ${values.get("volume")}` : "",
      values.get("message") ? `Mensaje: ${values.get("message")}` : ""
    ].filter(Boolean).join("\n");
    const endpoint = document.querySelector('meta[name="iceman-lead-endpoint"]')?.content?.trim();
    // Open during the submit gesture, before awaiting the backend response,
    // so browsers can open WhatsApp without treating it as a delayed popup.
    const preparedWhatsAppLink = waLink(message);
    const opened = window.open(preparedWhatsAppLink, "_blank", "noopener,noreferrer");
    const whatsAppAction = `<a href="${preparedWhatsAppLink}" data-wa target="_blank" rel="noopener">Abrir WhatsApp con mis datos</a>`;
    if (endpoint) {
      try {
        if (new URL(endpoint,window.location.href).protocol !== "https:") throw new Error("El formulario requiere un endpoint seguro HTTPS.");
        const payload = Object.fromEntries(values); payload.interests = values.getAll("interests");
        const response = await fetch(endpoint, { method:"POST", headers:{ "Content-Type":"application/json", "Accept":"application/json" }, body:JSON.stringify(payload) });
        if (!response.ok) throw new Error("No se pudo enviar la solicitud.");
        // A successful HTTP response is the endpoint's receipt contract. Never
        // count validation, errors, or opening a prepared WhatsApp message.
        trackConfirmedLead();
        successBox.innerHTML = `Gracias. Recibimos tu solicitud y el equipo IceMan se pondrá en contacto contigo. También puedes revisar y enviar tu consulta por WhatsApp. ${whatsAppAction}.`; successBox.classList.add("show"); form.reset(); track("b2b_form_submit", { destination:"backend" });
      } catch { errorBox.innerHTML = `No pudimos registrar tu solicitud en este momento. Puedes enviarla por WhatsApp. ${whatsAppAction}.`; errorBox.classList.add("show"); }
      finally { delete form.dataset.submitting; if (submitButton) { submitButton.disabled = false; submitButton.removeAttribute("aria-busy"); } }
      return;
    }
    track("b2b_form_submit", { destination:"whatsapp" });
    if (opened) successBox.textContent = "WhatsApp se abrió con los datos de tu consulta. Revísalos y envíalos para contactar al equipo IceMan.";
    else successBox.innerHTML = `Tu consulta está lista. <a href="${preparedWhatsAppLink}" data-wa target="_blank" rel="noopener">Abrir WhatsApp con mis datos</a>.`;
    successBox.classList.add("show");
    delete form.dataset.submitting;
    if (submitButton) { submitButton.disabled = false; submitButton.removeAttribute("aria-busy"); }
  });

  const clearFieldError = (event) => {
    const field = event.target.closest(".field input, .field select");
    if (field) { field.closest(".field")?.classList.remove("has-error"); field.removeAttribute("aria-invalid"); }
  };
  root.addEventListener("input", clearFieldError);
  root.addEventListener("change", (event) => {
    clearFieldError(event);
    if (event.target.name === "consent" && event.target.checked) { const err = root.querySelector(".consent-error"); if (err) err.style.display = "none"; }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && menuOpened) {
      const controls = [root.querySelector('[data-action="menu"]'), ...root.querySelectorAll('.mobile-panel a')];
      const current = controls.indexOf(document.activeElement);
      if (event.shiftKey && current <= 0) { event.preventDefault(); controls.at(-1)?.focus(); }
      else if (!event.shiftKey && (current < 0 || current === controls.length - 1)) { event.preventDefault(); controls[0]?.focus(); }
    }
    if (event.key === "Escape") { if (menuOpened || searchOpened) { menuOpened = false; searchOpened = false; document.body.classList.remove("menu-open");
      root.querySelector(".mobile-panel")?.classList.remove("open");
      root.querySelector(".mobile-panel").inert = true;
      root.querySelector(".search-bar").hidden = true;
      root.querySelectorAll('[data-action="menu"],[data-action="search"]').forEach(button => button.setAttribute("aria-expanded", "false"));
      root.querySelector(".menu-lines")?.classList.remove("is-open");
      root.querySelector('[data-action="menu"]').setAttribute("aria-label", "Abrir menú");
      root.querySelector('[data-action="menu"]')?.focus({ preventScroll:true }); } } });
  window.addEventListener("popstate", () => { render(); scrollToHash(window.location.hash, "auto"); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("no-motion");
  const restoredRoute = new URLSearchParams(window.location.search).get("__route");
  if (restoredRoute) {
    const restoredUrl = new URL(restoredRoute, window.location.origin);
    history.replaceState({}, "", `${withBase(withoutBase(restoredUrl.pathname))}${restoredUrl.search}${restoredUrl.hash}`);
  }
  document.getElementById("consent-root")?.addEventListener("click", (event) => {
    const button=event.target.closest("[data-consent]");
    if (button) saveConsent(button.dataset.consent === "accept");
  });
  render();
  try { const consent=JSON.parse(localStorage.getItem("iceman-consent")||"null"); if (consent?.analytics) saveConsent(true); else consentUI(); }
  catch { consentUI(); }
  scrollToHash(window.location.hash, "auto");
})();
