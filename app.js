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
          <span class="editorial-recipe-cue" aria-hidden="true">Toca para transformar</span>        </button>        <div class="editorial-card-copy"><div class="editorial-kicker">De nuestro producto a tu mesa</div><h3><a href="${articleHref(item)}" data-link>${escapeHTML(item.title)}</a></h3><p>${escapeHTML(item.description)}</p><div class="editorial-recipe-facts" aria-label="Detalles de la receta"><span><small>Tiempo</small><b>${escapeHTML(item.time)}</b></span><span><small>Dificultad</small><b>${escapeHTML(item.difficulty)}</b></span></div><div class="editorial-card-foot"><a class="editorial-product-chip" href="${productPath(product)}" data-link aria-label="Ver producto ${escapeHTML(product.name)}">${escapeHTML(product.name)} · ${escapeHTML(product.presentation)}</a><a class="editorial-read editorial-recipe-link" href="${articleHref(item)}" data-link>Ver receta ${iconArrow()}</a></div></div>      </article>`;
    }
    return `<article class="editorial-card ${item.image.startsWith("editorial/") ? "editorial-card-poster" : ""} ${item.imageLayout === "landscape" ? "editorial-card-landscape" : ""} ${featured ? "editorial-card-featured" : ""}" data-editorial-card data-category="${item.kind === "business" ? "negocios" : item.kind === "recipe" ? "recetas" : "nutricion"}" data-search="${escapeHTML([item.title,item.description,item.category,...(item.tags || []),...(item.ingredients || []),...(item.occasions || []),product?.name || ""].join(" ").toLocaleLowerCase("es"))}">
      <a class="editorial-card-image" href="${articleHref(item)}" data-link aria-label="Leer ${escapeHTML(item.title)}"><img src="${editorialImage(item.image)}"${responsiveEditorialImageAttrs(editorialImage(item.image),"(max-width: 600px) calc(100vw - 36px), (max-width: 900px) calc(50vw - 30px), 420px")} alt="${escapeHTML(item.image.startsWith("editorial/") ? item.title : item.kind === "recipe" ? `Producto IceMan para ${item.title}` : item.title)}" loading="${imageLoading}"${imagePriority} decoding="async">${item.image.startsWith("editorial/") ? "" : `<span class="editorial-image-label">${escapeHTML(item.kind === "recipe" ? "IceMan EN LA MESA" : item.category.toUpperCase())}</span>`}</a>
      <div class="editorial-card-copy"><div class="editorial-kicker">${escapeHTML(eyebrow)}</div><h3><a href="${articleHref(item)}" data-link>${escapeHTML(item.title)}</a></h3><p>${escapeHTML(item.description)}</p><div class="editorial-card-foot">${product ? `<a class="editorial-product-chip" href="${productPath(product)}" data-link>${escapeHTML(product.name)} · ${escapeHTML(product.presentation)}</a>` : `<span>${item.kind === "business" ? "Ideas para tu operación" : "Lectura breve"}</span>`}<a class="editorial-read" href="${articleHref(item)}" data-link> ${item.kind === "recipe" ? "Ver receta" : "Leer artículo"} ${iconArrow()}</a></div></div>
    </article>`;
  }
  function editorialProducts(slugs) {
    return slugs.map(productBySlug).filter(Boolean);
  }
  function productRail(items, id = "editorial-products") {
    return `<div class="editorial-rail-wrap"><div class="editorial-rail" id="${id}" tabindex="0" aria-label="Productos IceMan relacionados">${items.map((product) => { const src=asset(product.image); return `<article class="editorial-product"><a href="${withBase(productPath(product))}" data-product-link="${product.slug}"><span class="editorial-product-image"><img src="${src}"${responsiveImageAttrs(src,"160px")} alt="Empaque de ${escapeHTML(product.name)}, ${escapeHTML(product.presentation)}" loading="lazy" decoding="async"></span><span class="editorial-product-category">${escapeHTML(categoryLabel(product.category))}</span><strong>${escapeHTML(product.name)}</strong><small>${escapeHTML(product.presentation)}</small><span class="editorial-read">Ver producto ${iconArrow()}</span></a></article>`; }).join("")}</div><div class="editorial-rail-controls"><button type="button" data-scroll-editorial="${id}" data-direction="-1" aria-label="Productos anteriores">${iconArrow("left")}</button><span class="rail-hint">Desliza para explorar</span><button type="button" data-scroll-editorial="${id}" data-direction="1" aria-label="Más productos">${iconArrow()}</button></div></div>`;
  }
  function setupEditorialDrag(scope = root) {
    scope.querySelectorAll(".editorial-rail:not([data-drag-ready])").forEach((rail) => {
      rail.dataset.dragReady = "true";
      let startX = 0; let startScroll = 0; let moved = false; let pointerDown = false;
      rail.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        startX = event.clientX; startScroll = rail.scrollLeft; moved = false; pointerDown = true;
      });
      rail.addEventListener("pointermove", (event) => {
        if (!pointerDown) return;
        const delta = event.clientX - startX;
        if (!moved && Math.abs(delta) <= 8) return;
        if (!moved) { moved = true; rail.classList.add("is-dragging"); rail.setPointerCapture(event.pointerId); }
        rail.scrollLeft = startScroll - delta; event.preventDefault();
      });
      const stop = () => { pointerDown = false; rail.classList.remove("is-dragging"); if (moved) { rail.dataset.dragged = "true"; setTimeout(() => delete rail.dataset.dragged, 350); } };
      rail.addEventListener("pointerup", stop); rail.addEventListener("pointercancel", stop);
      rail.addEventListener("click", (event) => { if (rail.dataset.dragged === "true") { event.preventDefault(); event.stopPropagation(); delete rail.dataset.dragged; } }, true);
    });
  }

  function loadRecipeDish(control) {
    const dish = control?.querySelector(".editorial-recipe-dish[data-src]");
    if (!dish) return;
    const markReady = () => control.classList.add("is-dish-ready");
    dish.addEventListener("load", markReady, { once:true });
    dish.src = dish.dataset.src;
    delete dish.dataset.src;
    if (dish.complete) markReady();
  }

  function setRecipeTransform(control, active) {
    if (!control) return;
    loadRecipeDish(control);
    control.classList.toggle("is-transformed", active);
    control.setAttribute("aria-pressed", String(active));
    const cardTitle = control.closest(".editorial-recipe-card")?.querySelector("h3")?.textContent?.trim() || "la receta";
    const productName = control.closest(".editorial-recipe-card")?.querySelector(".editorial-product-chip")?.textContent?.split(" · ")[0]?.trim() || "IceMan";
    control.setAttribute("aria-label", active ? `Mostrar el producto ${productName} usado en ${cardTitle}.` : `Mostrar el plato preparado de ${cardTitle}. Producto actual: ${productName} IceMan.`);
  }

  function setupRecipeTransforms(scope = root) {
    const controls = [...scope.querySelectorAll("[data-recipe-transform]")];
    if (!controls.length) return;
    if ("IntersectionObserver" in window) {
      recipeImageObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          loadRecipeDish(entry.target);
          recipeImageObserver?.unobserve(entry.target);
        });
      }, { rootMargin:"500px 0px", threshold:0.01 });
    }
    controls.forEach((control, index) => {
      if (index < 3 || !recipeImageObserver) loadRecipeDish(control);
      else recipeImageObserver.observe(control);
      control.addEventListener("pointerenter", () => loadRecipeDish(control), { once:true });
      control.addEventListener("focus", () => loadRecipeDish(control), { once:true });
    });
  }
  function recipeCover(recipe, index) {
    const product = productBySlug(recipe.products[0]);
    const visual = recipeVisual(recipe);
    // Built cards pair every dish with its official package at a consistent scale.
    // Keep the approved waffle photograph, which already includes its black carton.
    const isComposite = document.documentElement.dataset.icemanOptimized === "true";
    const isWaffleBox = recipe.slug === "waffles-iceman-franui-frutos-rojos";
    const image = isWaffleBox
      ? cleanRecipeImages[recipe.slug]
      : isComposite ? `editorial/recipe-card-${recipe.slug}.webp` : recipeDishImage(recipe);
    const imageSrc = editorialImage(image);
    const responsive = isComposite
      ? responsiveEditorialImageAttrs(imageSrc, "(max-width: 600px) calc(100vw - 65px), (max-width: 1100px) 90vw, 560px")
      : "";
    const packSrc = product ? productionImage(cutoutAsset(product.image)) : "";
    const packageMarkup = packSrc && !isComposite && !isWaffleBox ? `<span aria-hidden="true" class="recipe-cover-package-frame recipe-cover-package-frame--${index % 3}" style="position:absolute;z-index:2;left:4%;bottom:4%;width:${isWaffleBox ? "38%" : "35%"};height:32%;display:flex;align-items:center;justify-content:center;padding:4px;pointer-events:none"><img class="recipe-cover-official-pack" src="${packSrc}" alt="" loading="lazy" decoding="async" style="display:block;position:static;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center"></span>` : "";
    const search = [recipe.title, recipe.description, ...recipe.tags, ...recipe.occasions]
      .join(" ").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const imageLoading = index === 0 ? 'eager' : 'lazy';
    const imagePriority = index === 0 ? ' fetchpriority="high"' : '';
    const artworkClass = isComposite ? "recipe-cover-art--composite" : "recipe-cover-art--clean";
    return `<article class="recipe-cover" data-editorial-card data-recipe-slug="${escapeHTML(recipe.slug)}" data-category="recetas" data-search="${escapeHTML(search)}">
      <a class="recipe-cover-art ${artworkClass} recipe-visual-${visual.treatment}" href="${editorialPath(recipe)}" data-link aria-label="Abrir ${escapeHTML(recipe.title)}">
        <img class="recipe-cover-dish" src="${imageSrc}"${responsive} alt="${escapeHTML(visual.alt)}" loading="${imageLoading}" decoding="async"${imagePriority} width="1200" height="720">
        <span class="recipe-cover-index">${String(index + 1).padStart(2, "0")} / LA MESA IceMan</span>
        ${packageMarkup}
        <span class="recipe-cover-open" aria-hidden="true">${iconArrow("up-right")}</span>
      </a>
      <div class="recipe-cover-copy">
        <span class="story-kicker">${escapeHTML([recipe.time, recipe.servings].filter(Boolean).join(" · "))}</span>
        <h3><a href="${editorialPath(recipe)}" data-link>${escapeHTML(recipe.title)}</a></h3>
        <p>${escapeHTML(recipe.description)}</p>
        <a href="${editorialPath(recipe)}" data-link class="recipe-link">Ver receta ${iconArrow()}</a>
      </div>
    </article>`;
  }
  function recipeProductChoices() {
    return orderedRecipes().map((recipe, index) => {
      const product = productBySlug(recipe.products[0]);
      if (!product) return "";
      const labels = ["Rejilla", "Onduladas", "Aros", "Waffles", "Edamame"];
      const src = asset(product.image);
      return `<button class="recipe-pack-choice ${index === 0 ? "is-selected" : ""}" type="button" data-recipe-select="${escapeHTML(recipe.slug)}" aria-pressed="${index === 0}" aria-controls="recipe-feature-panel"><span class="recipe-pack-image"><img src="${src}" srcset="${responsivePackSrcset(product.image)}" sizes="84px" alt="" loading="${index < 2 ? "eager" : "lazy"}" fetchpriority="low" decoding="async" width="84" height="84"></span><span class="recipe-pack-name">${escapeHTML(labels[index] || product.name)}</span></button>`;
    }).join("");
  }
  const recipeSceneThemes = [
    { label:"PARA COMPARTIR", title:"Brochetas con papas rejilla", color:"blue" },
    { label:"PARA DISFRUTAR", title:"Steak con papas onduladas", color:"violet" },
    { label:"CRUJIENTE Y FRESCO", title:"Pollo con aros de cebolla", color:"purple" },
    { label:"UN TOQUE DULCE", title:"Waffles con frutos rojos", color:"berry" },
    { label:"ALGO DIFERENTE", title:"Poke de salmón y edamame", color:"ocean" }
  ];
  function recipeScene(recipe) {
    const index = Math.max(0, orderedRecipes().findIndex(item => item.slug === recipe.slug));
    const theme = recipeSceneThemes[index] || recipeSceneThemes[0];
    const product = productBySlug(recipe.products[0]);
    const image = editorialImage(recipeDishImage(recipe));
    const scenePack = product ? productionImage(cutoutAsset(product.image)) : "";
    const suppliedPhoto = recipe.slug === "waffles-iceman-franui-frutos-rojos" ? "waffles" : recipe.slug === "bowl-salmon-teriyaki-edamame-mayonesa-picante" ? "edamame" : "";
    const packageIsInPhoto = suppliedPhoto === "waffles";
    // Keep the supplied photo fixed; resize only its isolated package layer.
    const packageBackdrop = suppliedPhoto ? editorialImage(suppliedPhoto === "waffles"
      ? "editorial/recipe-waffles-franui-clean.png"
      : "editorial/recipe-salmon-edamame-clean.png") : "";
    const sceneDish = suppliedPhoto ? packageBackdrop : image;
    const packageAdjustment = "";
    return `<article class="recipe-scene recipe-scene--${theme.color}" data-recipe-content><div class="recipe-scene-photo${suppliedPhoto ? ` recipe-scene-photo--supplied recipe-scene-photo--${suppliedPhoto}` : ""}"><img class="recipe-scene-dish" src="${sceneDish}"${responsiveEditorialImageAttrs(sceneDish,"(max-width: 700px) 90vw, 570px")} alt="${escapeHTML(recipe.heroAlt || recipe.title)}" fetchpriority="high" decoding="async">${packageAdjustment}<span class="recipe-scene-badge">${escapeHTML(theme.label)}</span>${product && !packageIsInPhoto ? `<img class="recipe-scene-pack" src="${scenePack}"${responsiveImageAttrs(scenePack,"(max-width: 700px) 65vw, 400px")} alt="Empaque de ${escapeHTML(product.name)} IceMan" decoding="async">` : ""}</div><div class="recipe-scene-copy"><span class="recipe-scene-kicker">${escapeHTML(theme.label)}</span><h2>${escapeHTML(theme.title)}</h2><p>${escapeHTML(recipe.description)}</p>${product ? `<div class="recipe-scene-product"><span>PRODUCTO PROTAGONISTA</span><strong>${escapeHTML(product.name)} IceMan</strong></div>` : ""}<a href="${editorialPath(recipe)}" data-link class="recipe-scene-cta">Ver receta ${iconArrow()}</a></div></article>`;
  }
  function recipeFeaturePanel(recipe) {
    const ingredients = recipe.ingredients.reduce((groups, ingredient) => {
      if (/^Para (el|la|los|las) /i.test(ingredient)) groups.push({ title:ingredient, items:[] });
      else (groups[groups.length - 1] || groups[0]).items.push(ingredient);
      return groups;
    }, [{ title:"Ingredientes", items:[] }]);
    const product = productBySlug(recipe.products[0]);
    const visual = recipeVisual(recipe);
    const dishImage = typeof recipeDishImage === "function" ? recipeDishImage(recipe) : visual.image;
    const isWaffleRecipe = recipe.slug === "waffles-iceman-franui-frutos-rojos";
    const packageMarkup = isWaffleRecipe && product ? `<span aria-hidden="true" class="recipe-feature-package-frame" style="position:absolute;z-index:2;left:4%;bottom:4%;width:25%;height:34%;display:flex;align-items:center;justify-content:center;padding:4px;border:1px solid rgba(255,255,255,.88);border-radius:10px;background:#cceefa;box-shadow:0 7px 18px rgba(28,37,85,.19);pointer-events:none"><img src="${productionImage(cutoutAsset(product.image))}" alt="" loading="lazy" decoding="async" style="display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center;filter:drop-shadow(0 3px 4px rgba(26,39,77,.16))"></span>` : "";
    return `<div class="recipe-feature-content" data-recipe-content><div class="recipe-feature-image"><img src="${editorialImage(dishImage)}"${responsiveEditorialImageAttrs(editorialImage(dishImage),"(max-width: 600px) calc(100vw - 36px), 680px")} alt="${escapeHTML(visual.alt)}" fetchpriority="high" decoding="async">${packageMarkup}<span>${escapeHTML(product?.name || "IceMan")}</span></div><div class="recipe-feature-copy"><div class="recipe-feature-heading"><div><span class="story-kicker">${escapeHTML([recipe.time,recipe.servings].filter(Boolean).join(" · "))}</span><h2>${escapeHTML(recipe.title)}</h2></div><button class="recipe-back-to-packs" type="button" data-recipe-back>Elegir otro producto</button></div><p class="recipe-feature-description">${escapeHTML(recipe.description)}</p><div class="recipe-full-details"><section><h3>Ingredientes</h3>${ingredients.filter(group=>group.items.length).map(group=>`<div class="recipe-ingredient-group">${group.title!=="Ingredientes"?`<h4>${escapeHTML(group.title)}</h4>`:""}<ul>${group.items.map(item=>`<li>${escapeHTML(item)}</li>`).join("")}</ul></div>`).join("")}</section><section><h3>Preparación</h3><ol>${recipe.steps.map((step,index)=>`<li><span>${String(index+1).padStart(2,"0")}</span><p>${escapeHTML(step)}</p></li>`).join("")}</ol></section></div><a class="recipe-detail-link" href="${editorialPath(recipe)}" data-link>Ver receta completa ${iconArrow()}</a></div></div>`;
  }
  function recipeOccasions(recipes) {
    const cards = editorial.occasions.map((occasion) => {
      const taggedRecipes = recipes.filter((recipe) => recipe.occasions.includes(occasion.slug));
      const usesOccasionProduct = (recipe) => recipe.products.some((slug) => occasion.products.includes(slug));
      const recipe = recipes.find((item) => item.slug === occasion.recipeSlug)
        || taggedRecipes.find(usesOccasionProduct)
        || taggedRecipes[0]
        || recipes.find(usesOccasionProduct);
      if (!recipe) return "";
      const image = editorialImage(occasion.image);
      const packageOverlay = "";
      return `<a class="occasion-card" href="${editorialPath(recipe)}" data-link>
        <img src="${image}"${responsiveEditorialImageAttrs(image, "(max-width: 600px) calc(100vw - 36px), (max-width: 900px) 50vw, 420px")} alt="" loading="lazy" decoding="async">
        <span class="occasion-overlay">
          <strong>${escapeHTML(occasion.title)}</strong>
          <span>${escapeHTML(occasion.text)}</span>
          <b aria-hidden="true">${iconArrow()}</b>
        </span>
      </a>`;
    }).join("");
    return `<section class="recipe-occasions" id="ocasiones" aria-labelledby="recipe-occasions-title">
      <div class="wrap">
        <div class="recipe-library-heading">
          <div>
            <span class="story-kicker">CUALQUIER DÍA PUEDE SER ESPECIAL</span>
            <h2 id="recipe-occasions-title">Momentos para disfrutar,<br><em>recetas para compartir.</em></h2>
          </div>
        </div>
        <div class="occasion-grid">${cards}</div>
      </div>
    </section>`;
  }
  function editorialPage(path) {
    const marqueeRecipes=orderedRecipes().map(recipe=>`<a href="${editorialPath(recipe)}" data-link>${escapeHTML(recipe.title)}</a>`).join('');
    const content=`<div class="recipe-experience"><section class="recipe-discovery" id="elige-tu-idea" data-recipe-explorer><span class="recipe-discovery-watermark" aria-hidden="true">RECETAS</span><div class="wrap"><div class="recipe-discovery-heading"><h1>Encuentra tu favorita,<br><em>hazla tuya.</em></h1><p>Una idea puede cambiar todo el momento. Elige la que se te antoje hoy.</p></div><div class="recipe-marquee" aria-label="Recetas IceMan"><div class="recipe-marquee-window"><div class="recipe-marquee-track"><div>${marqueeRecipes}</div><div aria-hidden="true">${marqueeRecipes.replaceAll('data-link>','data-link tabindex="-1">')}</div></div></div><button type="button" aria-pressed="false" aria-label="Pausar recetas">Pausar Ⅱ</button></div><div class="recipe-showcase"><div id="recipe-feature-panel" class="recipe-feature-panel" aria-live="polite">${recipeScene(orderedRecipes()[0])}</div><div class="recipe-scene-picker"><span>ELIGE UNA RECETA</span><div class="recipe-pack-shelf" role="group" aria-label="Elegir receta destacada">${recipeProductChoices()}</div></div></div></div></section>${recipeOccasions(orderedRecipes())}</div>`;
    pageShell(content,path);updateHead(path,"Recetas — IceMan","Encuentra recetas con productos IceMan para cocinar, disfrutar y compartir.");
  }
  function editorialDetail(item, path) {
    const isRecipe = item.kind === "recipe";
    const isBusiness = item.kind === "business";
    const visual=isRecipe ? recipeVisual(item) : null;
    if(visual) {
      const dishImage = recipeDishImage(item);
      
      item = {
        ...item,
        image:dishImage,
        heroImage:dishImage,
        heroAlt:visual.alt
      };
    }
    const relatedProducts = editorialProducts(item.products || []);
    const recipeFacts = isRecipe ? [item.time ? `<span><small>TIEMPO</small><b>${escapeHTML(item.time)}</b></span>` : "", item.servings ? `<span><small>RINDE</small><b>${escapeHTML(item.servings)}</b></span>` : ""].filter(Boolean).join("") : "";
    const related = (isRecipe ? orderedRecipes().map(recipe=>({...recipe,kind:"recipe"})) : editorialAll).filter((other) => other.slug !== item.slug && other.kind === item.kind).slice(0,3);
    const productNames = relatedProducts.map((product) => product.name).join(", ");
    const body = isRecipe ? `<div class="recipe-method"><h2>Ingredientes</h2><ul class="recipe-ingredients">${item.ingredients.map((ingredient) => `<li>${escapeHTML(ingredient)}</li>`).join("")}</ul><h2>Preparación</h2><ol class="recipe-steps">${item.steps.map((step,index) => `<li><span>${String(index+1).padStart(2,"0")}</span><p>${escapeHTML(step)}</p></li>`).join("")}</ol><p class="recipe-note">Los tiempos son orientativos. Sigue las indicaciones del empaque y las instrucciones de tu electrodoméstico.</p><div class="recipe-share"><strong>Comparte esta receta</strong><a href="${waLink(`Mira esta receta de IceMan: ${item.title} ${publicUrl(path)}`)}" data-wa target="_blank" rel="noopener">WhatsApp ${iconArrow()}</a><button type="button" data-action="copy-link">Copiar enlace</button><span id="copy-status" aria-live="polite"></span></div></div>` : `<div class="article-body">${item.body.map((paragraph,index) => `<${index ? "h2" : "p"}>${escapeHTML(paragraph)}</${index ? "h2" : "p"}>`).join("")}${isBusiness ? `<div class="article-business-cta"><h2>¿Buscas productos para tu negocio?</h2><p>Cuéntanos qué necesitas y un asesor IceMan puede ayudarte con productos, presentaciones y opciones para tu operación.</p><a class="btn btn-primary" href="${waLink(businessMessage)}" data-wa target="_blank" rel="noopener">Hablar por WhatsApp ${iconArrow()}</a><a class="editorial-text-link" href="/empresas" data-link>Solicitar información</a></div>` : ""}</div>`;
    const editorialPoster = String(item.heroImage || item.image).startsWith("editorial/");
    const editorialLandscape = item.imageLayout === "landscape";
    const detailImageSrc = editorialImage(item.heroImage || item.image);
    const content = `<section class="editorial-detail ${isRecipe ? "recipe-detail" : ""}"><div class="wrap"><div class="editorial-detail-breadcrumb">${breadcrumbs([{name:"Inicio",href:"/"},{name:"Recetas y ocasiones",href:"/recetas"},{name:isRecipe?"Recetas":item.category,href:"/recetas"},{name:item.title}])}</div><div class="editorial-detail-hero"><div class="editorial-detail-copy"><div class="eyebrow">${isRecipe ? "RECETA IceMan" : escapeHTML(item.category)}</div><h1>${escapeHTML(item.title)}</h1><p>${escapeHTML(item.description)}</p>${isRecipe ? `<p class="editorial-guidance">Sigue las indicaciones del empaque para obtener el mejor resultado.</p>` : ""}${isRecipe ? `<div class="recipe-facts">${recipeFacts}</div>` : `<span class="article-reading-time">Ideas claras para llevar a tu mesa.</span>`}<div class="editorial-detail-actions"><a class="editorial-text-link" href="#contenido">${isRecipe?"Ir a la receta":"Leer artículo"} ${iconArrow("down")}</a></div></div><div class="editorial-detail-image ${visual ? `recipe-visual-${visual.treatment}` : ""} ${editorialPoster ? "editorial-detail-poster" : ""} ${editorialLandscape ? "editorial-detail-landscape" : ""}"><img src="${detailImageSrc}"${responsiveEditorialImageAttrs(detailImageSrc,"(max-width: 820px) calc(100vw - 36px), 680px")} alt="${escapeHTML(item.heroAlt || (isRecipe ? `Plato preparado: ${item.title}` : item.title))}" fetchpriority="high" decoding="async">${String(item.heroImage || item.image).startsWith("editorial/") ? "" : `<span>${isRecipe ? "PRODUCTOS IceMan" : "RECETAS & CONSEJOS"}</span>`}</div></div><div class="editorial-detail-layout" id="contenido"><article>${body}</article><aside class="editorial-detail-aside"><small>${relatedProducts.length ? (isRecipe ? "EN ESTA IDEA" : "PRODUCTOS MENCIONADOS") : "SIGUE EXPLORANDO"}</small><strong>${relatedProducts.length ? escapeHTML(productNames) : escapeHTML(item.category)}</strong><a href="/productos" data-link>Explorar productos ${iconArrow()}</a></aside></div>${relatedProducts.length ? `<section class="editorial-section detail-products"><div class="section-head"><div><div class="eyebrow">Del contenido al catálogo</div><h2>${isRecipe ? "Productos IceMan para esta receta" : "Productos IceMan relacionados"}</h2></div></div>${productRail(relatedProducts,"detail-products-rail")}</section>` : ""}<section class="editorial-section detail-related"><div class="section-head"><div><div class="eyebrow">Sigue explorando</div><h2>Más ideas para disfrutar</h2></div></div><div class="editorial-card-grid">${related.map((entry,index) => editorialCard(entry,false,index===0)).join("")}</div></section></div></section>`;
    pageShell(content,path);
    updateHead(path,item.title,`${item.description}${isRecipe && item.time ? ` Tiempo: ${item.time}.` : ""}`);
    const imageMeta = document.querySelector('meta[property="og:image"]'); if (imageMeta) imageMeta.content = `${window.location.origin}${editorialImage(item.heroImage || item.image)}`;
    const twitterImage = document.querySelector('meta[name="twitter:image"]'); if (twitterImage && imageMeta) twitterImage.content = imageMeta.content;
    if (isRecipe) {
      const recipeSchema = {"@context":"https://schema.org","@type":"Recipe",name:item.title,description:item.description,image:`${window.location.origin}${editorialImage(item.heroImage || item.image)}`,recipeYield:item.servings,...(item.time?{prepTime:`PT${(item.time.match(/\d+/)||[])[0]}M`}:{}),recipeIngredient:item.ingredients,recipeInstructions:item.steps.map((text)=>({"@type":"HowToStep",text})),author:{"@type":"Organization",name:"IceMan Ecuador"}};
      addSchema({"@context":"https://schema.org","@graph":[recipeSchema,breadcrumbSchema([{name:"Inicio",href:"/"},{name:"Recetas y ocasiones",href:"/recetas"},{name:item.title,href:path}])]});
    } else addSchema({"@context":"https://schema.org","@graph":[{"@type":"Article",headline:item.title,description:item.description,image:`${window.location.origin}${editorialImage(item.heroImage || item.image)}`,author:{"@type":"Organization",name:"IceMan Ecuador"},publisher:{"@type":"Organization",name:"IceMan Ecuador"}},breadcrumbSchema([{name:"Inicio",href:"/"},{name:"Recetas y ocasiones",href:"/recetas"},{name:item.title,href:path}])]});
  }

  function catalogPage(path, categorySlug = null) {
    const category = categorySlug ? categoryBySlug[categorySlug] : null;
    const query = new URLSearchParams(window.location.search).get("q") || "";
    searchValue = query;
    activeFilter = categorySlug || "todos";
    const headerText = category ? category.name : query ? `Resultados para “${query}”` : "Del empaque a tu mesa.";
    const intro = `<section class="page-intro" id="productos" data-nav-section="products"><div class="wrap">${breadcrumbs([{ name:"Inicio", href:"/" },{ name:"Productos", href:"/productos" },...(category ? [{ name:category.name }] : [])])}<div class="page-heading"><div class="eyebrow">Catálogo IceMan</div><h1>${escapeHTML(headerText)}</h1><p>${category ? escapeHTML(category.note)+". Descubre cómo llevarlos a tu mesa." : "Elige tus favoritos. Desliza los comparadores para descubrir otra forma de disfrutarlos."}</p></div></div></section>
      <div class="catalog-toolbar" id="categorias" data-nav-section="categories"><div class="wrap toolbar-inner"><div class="category-chips" role="group" aria-label="Filtrar por categoría"><button class="chip ${activeFilter === "todos" ? "active" : ""}" data-filter="todos" aria-pressed="${activeFilter === "todos"}">Todos</button>${categories.map((item) => `<button class="chip ${activeFilter === item.slug ? "active" : ""}" data-filter="${item.slug}" aria-pressed="${activeFilter === item.slug}">${escapeHTML(item.name)}</button>`).join("")}</div><span class="toolbar-count" id="catalog-count" aria-live="polite"></span></div></div>
      <section class="catalog-results"><div class="wrap"><div id="catalog-content"></div></div></section>`;
    pageShell(intro, path);
    renderCatalogResults(categorySlug || "todos", query);

    updateHead(path, category ? `Productos ${category.name}` : query ? `Resultados de búsqueda para ${query}` : "Catálogo de productos", category ? `${category.note}. Consulta presentaciones y preparación en el catálogo IceMan.` : "Explora el catálogo de productos congelados IceMan: papas, vegetales, helados, smoothies, especialidades y más.");
    track("category_view", { category: categorySlug || "all" });
    if (category) addSchema(breadcrumbSchema([{ name:"Inicio", href:"/" },{ name:"Productos", href:"/productos" },{ name:category.name, href:`/productos/${category.slug}` }]));
  }

  function renderCatalogResults(filter, query = "") {
    activeFilter = filter;
    // Phones have limited bandwidth and should decode only the first visible
    // comparison immediately. Desktop keeps the existing four-card preload.
    const eagerCardLimit = window.matchMedia("(max-width: 820px)").matches ? 1 : 4;
    const normal = query.trim().toLocaleLowerCase("es");
    let shown = products.filter((product) => (filter === "todos" || product.category === filter) && (!normal || [product.name, product.brand, product.presentation, product.sap || "", categoryLabel(product.category)].join(" ").toLocaleLowerCase("es").includes(normal)));
    const content = document.getElementById("catalog-content");
    const count = document.getElementById("catalog-count");
    if (!content || !count) return;
    count.textContent = `${shown.length} ${shown.length === 1 ? "producto" : "productos"}`;
    if (!shown.length) {
      content.innerHTML = `<div class="catalog-empty"><strong>No encontramos productos con esa búsqueda.</strong><p>Prueba otro nombre o selecciona una categoría.</p><button class="btn btn-outline btn-small" type="button" data-action="clear-search">Ver todo el catálogo</button></div>`;
      setupMotion(content);
      return;
    }
    if (filter !== "todos") {
      content.innerHTML = `<div class="product-grid">${shown.map((product, index) => productCard(product, index === 0, index < eagerCardLimit)).join("")}</div>`;
      refreshComparisons();
      setupMotion(content);
      return;
    }
    const grouped = categories.map((category) => ({ category, items: shown.filter((product) => product.category === category.slug) })).filter((group) => group.items.length);
    content.innerHTML = grouped.map(({ category, items }, groupIndex) => `<section class="category-section"><h2>${escapeHTML(category.name)}</h2><div class="product-grid">${items.map((product, index) => productCard(product, groupIndex === 0 && index === 0, groupIndex === 0 && index < eagerCardLimit)).join("")}</div></section>`).join("");
    refreshComparisons();
    setupMotion(content);
  }

  function productPage(product, path) {
    track("product_view", { product_name: product.name, product_category: product.category, item_id: product.sap || product.slug });
    const category = categoryBySlug[product.category];
    const similar = products.filter((item) => item.slug !== product.slug && item.family === product.family).sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category)).slice(0, 8);
    const recipeIdeas = editorial.recipes.filter((recipe) => recipe.products.some((slug) => productBySlug(slug)?.family === product.family)).slice(0, 3);
    const text = `Hola, equipo de IceMan. Me gustaría recibir información sobre ${product.name}.`;
    const content = `<section class="product-detail"><div class="wrap">${breadcrumbs([{ name:"Inicio", href:"/" },{ name:"Productos", href:"/productos" },{ name:category.name, href:`/productos/${category.slug}` },{ name:product.name }])}<div class="detail-grid"><div class="detail-image">${productScene(product, true, true)}</div><div class="detail-copy"><span class="detail-brand">${escapeHTML(product.brand)} · ${escapeHTML(category.name)}</span><h1>${escapeHTML(product.name)}</h1><p>${escapeHTML(product.description)}</p><div class="detail-meta"><div class="meta-cell"><small>Presentación</small><strong>${escapeHTML(product.presentation)}</strong></div><div class="meta-cell"><small>Conservación</small><strong>−18 °C</strong></div></div><div class="detail-spec"><h2>Preparación y conservación</h2><ul class="prep-list">${product.prep.map((line) => `<li>${escapeHTML(line)}</li>`).join("")}</ul></div><div class="detail-note">Mantener congelado a −18 °C. No descongelar antes de utilizar, salvo que el modo de preparación del producto indique lo contrario. Los tiempos pueden variar según el electrodoméstico.</div><div class="detail-actions"><a class="btn btn-primary" href="/donde-encontrarnos" data-link>Dónde encontrarnos ${iconArrow()}</a><a class="btn btn-outline" href="${waLink(text)}" data-wa target="_blank" rel="noopener">Consultar por WhatsApp</a></div></div></div></div></section>${similar.length ? `<section class="similar-section"><div class="wrap"><div class="section-head section-head-row"><div><div class="eyebrow">Más de ${escapeHTML(category.name)}</div><h2>También te puede interesar</h2></div><a class="text-link" href="/productos/${category.slug}" data-link>Ver categoría ${iconArrow()}</a></div><div class="related-track">${similar.map((item, index) => productCard(item, index < 3)).join("")}</div></div></section>` : ""}`;
    const recipeSection = recipeIdeas.length ? `<section class="editorial-section product-recipe-ideas"><div class="wrap"><div class="section-head"><div><div class="eyebrow">Ideas para disfrutarlo</div><h2>Recetas con ${escapeHTML(product.name)}</h2></div><a class="text-link" href="/recetas" data-link>Ver Recetas y ocasiones ${iconArrow()}</a></div><div class="editorial-card-grid">${recipeIdeas.map((recipe,index) => editorialCard({ ...recipe, kind:"recipe" },false,index===0)).join("")}</div></div></section>` : "";
    pageShell(`${content}${recipeSection}`, path);
    const image = document.querySelector('meta[property="og:image"]') || document.createElement("meta");
    image.setAttribute("property", "og:image"); image.content = `${window.location.origin}${asset(product.image)}`; if (!image.parentNode) document.head.append(image);
    const twitterImage = document.querySelector('meta[name="twitter:image"]'); if (twitterImage) twitterImage.content = image.content;
    updateHead(path, `${product.name} ${product.presentation}`, `${product.description} Presentación ${product.presentation}, marca ${product.brand}. Consulta información a IceMan Ecuador.`);
    const crumbItems = breadcrumbSchema([{ name:"Inicio", href:"/" },{ name:"Productos", href:"/productos" },{ name:category.name, href:`/productos/${category.slug}` },{ name:product.name, href:productPath(product) }]).itemListElement;
    addSchema({ "@context":"https://schema.org", "@graph":[
      { "@type":"Product", name:product.name, image:`${window.location.origin}${asset(product.image)}`, description:product.description, sku:product.sap || product.slug, brand:{ "@type":"Brand", name:product.brand } },
      { "@type":"BreadcrumbList", itemListElement:crumbItems }
    ] });
  }

  function breadcrumbSchema(parts) {
    return { "@context":"https://schema.org", "@type":"BreadcrumbList", itemListElement:parts.map((part, index) => ({ "@type":"ListItem", position:index+1, name:part.name, item:publicUrl(part.href || window.location.pathname) })) };
  }

  function addSchema(schema) {
    document.querySelectorAll('script[data-schema="page"]').forEach((node) => node.remove());
    const script = document.createElement("script"); script.type = "application/ld+json"; script.dataset.schema = "page"; script.textContent = JSON.stringify(schema); document.head.append(script);
  }

  function businessPage(path) {
    formStarted = false;
    const leadHint = document.querySelector('meta[name="iceman-lead-endpoint"]')?.content?.trim()
      ? "Tu solicitud se enviará al equipo IceMan y se abrirá WhatsApp con tu consulta para que puedas revisarla y compartirla."
      : "Al enviar, se abrirá WhatsApp con tu consulta para que puedas revisarla y compartirla con IceMan.";
    const businesses = ["Restaurante","Hotel","Cafetería","Supermercado","Minimarket","Distribuidor","Catering","Otro"];
    const interests = ["Papas","Vegetales","Especialidades","Air Fryer","Helados","Smoothies","Waffles","Otros"];
    const content = `<section class="business-page"><div class="wrap business-page-grid"><div class="business-lede">${breadcrumbs([{ name:"Inicio", href:"/" },{ name:"Para tu negocio" }])}<div class="eyebrow">Atención comercial</div><h1>Una buena operación empieza con los productos correctos.</h1><p>Cuéntanos qué necesita tu negocio. Nuestro equipo te ayudará a encontrar categorías y presentaciones adecuadas para tu operación.</p><div class="business-points"><div class="business-point"><b>01</b><span>Atención para restaurantes, hoteles, tiendas y distribuidores.</span></div><div class="business-point"><b>02</b><span>Información de presentaciones y productos del catálogo IceMan.</span></div><div class="business-point"><b>03</b><span>Contacto directo con el equipo comercial por WhatsApp.</span></div></div><div class="business-audience" aria-label="Tipo de negocio"><span class="home-kicker">Comienza por tu negocio</span><div class="business-audience-options"><button type="button" data-business-audience="Restaurante" aria-pressed="false">Restaurante</button><button type="button" data-business-audience="Hotel" aria-pressed="false">Hotel</button><button type="button" data-business-audience="Supermercado" aria-pressed="false">Comercio</button></div><p id="business-audience-status" aria-live="polite">Selecciona tu tipo de negocio y completa la consulta.</p></div><div class="business-product-composition" aria-label="Selección de empaques oficiales IceMan"><span aria-hidden="true">IceMan · ECUADOR</span><img src="${asset(homeShowcase[1].product.image)}" alt="Empaque IceMan de Mix jardinera" loading="lazy" decoding="async"><img src="${asset(homeShowcase[0].product.image)}" alt="Empaque IceMan de Papas Air Fryer" loading="lazy" decoding="async"></div></div>
      <form class="lead-form" id="lead-form" novalidate><div class="form-section"><h2>Cuéntanos de tu negocio</h2><div class="form-grid"><div class="field"><label for="lead-name">Nombre <span aria-hidden="true">*</span></label><input id="lead-name" name="name" autocomplete="name" required><span class="field-error">Escribe tu nombre.</span></div><div class="field"><label for="lead-company">Empresa <span aria-hidden="true">*</span></label><input id="lead-company" name="company" autocomplete="organization" required><span class="field-error">Escribe el nombre de la empresa.</span></div><div class="field"><label for="lead-role">Cargo</label><input id="lead-role" name="role" autocomplete="organization-title"></div><div class="field"><label for="lead-city">Ciudad <span aria-hidden="true">*</span></label><input id="lead-city" name="city" autocomplete="address-level2" required><span class="field-error">Escribe tu ciudad.</span></div><div class="field"><label for="lead-phone">Teléfono / WhatsApp <span aria-hidden="true">*</span></label><input id="lead-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required><span class="field-error">Ingresa un número de contacto válido.</span></div><div class="field"><label for="lead-email">Correo electrónico <span aria-hidden="true">*</span></label><input id="lead-email" name="email" type="email" autocomplete="email" required><span class="field-error">Ingresa un correo válido.</span></div><div class="field full"><label for="lead-business-type">Tipo de negocio <span aria-hidden="true">*</span></label><select id="lead-business-type" name="business_type" required><option value="">Selecciona una opción</option>${businesses.map((name) => `<option>${name}</option>`).join("")}</select><span class="field-error">Selecciona el tipo de negocio.</span></div></div></div>
      <div class="form-section"><h2>¿Qué productos te interesan?</h2><div class="check-grid">${interests.map((name) => `<label class="check-option"><input type="checkbox" name="interests" value="${name}"><span>${name}</span></label>`).join("")}</div></div>
      <div class="form-section"><h2>Cuéntanos un poco más</h2><div class="form-grid"><div class="field full"><label for="lead-volume">Volumen aproximado o necesidad</label><input id="lead-volume" name="volume" placeholder="Opcional"></div><div class="field full"><label for="lead-message">Mensaje</label><textarea id="lead-message" name="message" placeholder="¿Qué te gustaría consultar?"></textarea></div></div></div>
      <div class="sr-only" aria-hidden="true"><label for="lead-website">No llenar este campo</label><input id="lead-website" name="website" tabindex="-1" autocomplete="off"></div><label class="consent"><input type="checkbox" name="consent" required><span>Acepto ser contactado por IceMan respecto a esta solicitud. <a href="/privacidad" data-link>Lee la política de privacidad</a>. <span aria-hidden="true">*</span></span></label><p class="field-error consent-error">Acepta el contacto para continuar.</p><div class="form-error" id="form-error" role="alert"></div><div class="form-success" id="form-success" role="status"></div><div class="submit-row"><button class="btn btn-primary" type="submit">Solicitar información ${iconArrow()}</button><span class="submit-hint">${leadHint}</span></div></form></div></section>`;
    const reading = `<section class="business-reading"><div class="wrap"><div class="section-head"><div><div class="eyebrow">Para tu negocio</div><h2>Ideas para tu operación.</h2></div></div><div class="editorial-card-grid">${editorial.business.map((item,index)=>editorialCard({...item,kind:"business"},false,index===0)).join("")}</div></div></section>`;
    pageShell(content + reading, path);
    updateHead(path, "Productos IceMan para empresas", "Solicita información comercial sobre productos y presentaciones IceMan para restaurantes, hoteles, cafeterías, supermercados y distribuidores en Ecuador.");
    document.querySelectorAll("#lead-form input, #lead-form select, #lead-form textarea").forEach((field) => field.addEventListener("focus", () => {
      if (!formStarted) { formStarted = true; track("b2b_form_start"); }
    }, { once:true }));
  }

  function contactPage(path) {
    const cities = [
      ["Quito · Matriz", "Antonio Castillo OE1-464 y Av. Juan de Selis. Carcelén Industrial.", "PBX: 02 394 9180 · 099 946 2554"],
      ["Cuenca · Monay Baguanchi", "Av. Luis Quintuña Arias y calle de las Lechugas, sector Monay Baguanchi, barrio Emilio Sarmiento, Cuenca.", "Cel.: 099 417 3515"],
      ["Manta", "D.A. PRODUCONG. Calle 124 y Av. 103 / Los Esteros.", "Cel.: 099 300 4128 · 096 857 4624"],
      ["Santo Domingo", "D.A. Disbar. Urb. Las Guaduas, Calle H. Fierro y Crespo Toral.", "Cel.: 099 759 9620"],
      ["Guayaquil", "Km 7½ Vía Daule, Bodegas Hilantex.", "Telf.: 099 364 3640"],
      ["Ambato", "Av. El Cóndor y Bolivariana.", "Telf.: 099 428 6645"]
    ];
    const content = `<section class="page-intro"><div class="wrap">${breadcrumbs([{ name:"Inicio", href:"/" },{ name:"Contacto" }])}<div class="page-heading"><div class="eyebrow">Estamos para ayudarte</div><h1>Conversemos.</h1><p>Escríbenos para consultar productos, cobertura o información para tu negocio.</p></div></div></section><section class="section"><div class="wrap contact-panel"><article class="contact-card"><h2>Contacto comercial</h2><div class="contact-map-placeholder"><p>Ver ubicación de IceMan, matriz en Carcelén Industrial, Quito.</p><button type="button" class="btn btn-outline btn-small" data-load-map>Cargar mapa de Google Maps</button></div><a href="${waLink(contactMessage)}" data-wa target="_blank" rel="noopener">WhatsApp · +593 99 915 2518</a><a href="tel:+593999152518" data-contact>Información · 099 915 2518</a><p>Para una cotización empresarial, cuéntanos sobre tu negocio.</p><a class="btn btn-primary btn-small" href="/empresas" data-link>Formulario para empresas ${iconArrow()}</a></article><article class="contact-card"><h2>Oficinas y distribuidores</h2>${cities.map(([name,address,phone]) => `<div class="contact-city"><h3>${escapeHTML(name)}</h3><p>${escapeHTML(address)}<br>${escapeHTML(phone)}</p></div>`).join("")}</article></div></section>`;
    pageShell(content, path);
    updateHead(path, "Contacto IceMan Ecuador", "Contacta al equipo comercial IceMan por WhatsApp o consulta las oficinas y distribuidores en Ecuador.");
  }

  // Client-supplied prepared dishes. The comparison keeps the existing pack
  // geometry and only swaps the visual shown on the “En tu mesa” side.
  const dishScenes = {
    "papas-air-fryer": {image:"catalog/prepared/papas-air-fryer.png",alt:"Papas Air Fryer preparadas y servidas en un plato verde"},
    "corte-ondulado-900-premium": {image:"catalog/prepared-cutout/papas-onduladas-original-horizontal.webp",alt:"Papas onduladas preparadas y servidas en un plato verde"},
    "corte-recto-900-premium": {image:"catalog/prepared/corte-recto-900-premium.png",alt:"Papas de corte recto preparadas y servidas en un plato verde"},
    "papa-steak": {image:"catalog/prepared/papa-steak.png",alt:"Papa Steak preparada y servida en un plato verde"},
    "papas-spices": {image:"catalog/prepared/papas-spices.png",alt:"Papas con especias preparadas y servidas en un plato verde"},
    "papas-finas-hierbas": {image:"catalog/prepared/papas-finas-hierbas.png",alt:"Papas con finas hierbas preparadas y servidas en un plato verde"},
    "papas-rejilla": {image:"catalog/prepared-cutout/papas-rejilla-correcta-20261130.png",alt:"Papas rejilla preparadas y servidas en un plato verde",source:"prepared"},
    "hash-brown": {image:"catalog/prepared/hash-brown.png",alt:"Hash Brown preparado y servido en un plato verde"},
    "aros-de-cebolla": {image:"catalog/prepared/aros-de-cebolla.png",alt:"Aros de cebolla preparados y servidos en un plato verde"},
    "croqueta-de-yuca": {image:"catalog/prepared-cutout/croqueta-de-yuca-transparent-20261127.webp",alt:"Croquetas de yuca preparadas y servidas en un plato verde",source:"prepared"},
    "zanahoria-ondulada": {image:"catalog/prepared/zanahoria-ondulada.png",alt:"Zanahoria ondulada servida en un plato verde"},
    "ensalada-rusa": {image:"catalog/prepared/ensalada-rusa.png",alt:"Ensalada rusa servida en un plato verde"},
    "maiz-dulce-450": {image:"catalog/prepared/maiz-dulce-450.png",alt:"Maíz dulce preparado y servido en un plato verde"},
    "mix-jardinera-450": {image:"catalog/prepared/mix-jardinera-450.png",alt:"Mix jardinera preparado y servido en un plato verde"},
    "arvejas-450": {image:"catalog/prepared/arvejas-450.png",alt:"Arvejas preparadas y servidas en un plato verde"},
    "edamame-vaina": {image:"catalog/prepared/edamame-vaina.png",alt:"Edamame en vaina preparado y servido en un plato verde",className:"dish-edamame-vaina",version:"full-plate-20261028"},
    "edamame-grano": {image:"catalog/prepared/edamame-grano.png",alt:"Edamame en grano preparado y servido en un plato verde",className:"dish-edamame-grano"},
    "salteado-de-verduras": {image:"catalog/prepared/salteado-de-verduras.png",alt:"Salteado de verduras preparado y servido en un plato verde"},
    "yuca-500": {image:"catalog/prepared/yuca-500.png",alt:"Trozos de yuca preparados y servidos en un plato verde"},
    "helado-paila-mora": {image:"catalog/prepared/helado-paila-mora.png",alt:"Helado de mora servido en un plato verde"},
    "helado-paila-naranjilla": {image:"catalog/prepared/helado-paila-naranjilla.png",alt:"Helado de naranjilla servido en un plato verde"},
    "helado-paila-guanabana": {image:"catalog/prepared/helado-paila-guanabana.png",alt:"Helado de guanábana servido en un plato verde"},
    "helado-paila-naranjilla-hierbabuena": {image:"catalog/prepared/helado-paila-naranjilla-hierbabuena.png",alt:"Helado de naranjilla y hierbabuena servido en un plato verde"},
    "smoothie-green": {image:"catalog/prepared/smoothie-green.png",alt:"Smoothie Green servido en un plato verde"},
    "smoothie-orange": {image:"catalog/prepared/smoothie-orange.png",alt:"Smoothie Orange servido en un plato verde"},
    "smoothie-red": {image:"catalog/prepared/smoothie-red.png",alt:"Smoothie Red servido en un plato verde"},
    "waffle-glaseado": {image:"catalog/prepared/waffle-glaseado.png",alt:"Waffle glaseado preparado y servido en un plato verde"}
  };
  // The two photographed objects have independent visible shapes. Arvejas is the
  // baseline; only products needing an optical adjustment override the defaults.
  const comparisonConfig = {
    "papas-air-fryer":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "corte-ondulado-900-premium":{packageOrientation:"horizontal",dishOrientation:"horizontal",dishScale:.88,dishPositionY:4},
    "corte-recto-900-premium":{packageOrientation:"horizontal",dishOrientation:"horizontal",dishRotation:90,dishScale:.94,dishPositionX:2.5,dishPositionY:1.4},
    "papa-steak":{packageOrientation:"horizontal",dishOrientation:"horizontal",packageScale:.78,dishScale:.84,dishPositionY:2,packageMobileScale:.82,dishMobilePositionY:1},
    "papas-spices":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "papas-finas-hierbas":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "papas-rejilla":{packageOrientation:"vertical",dishOrientation:"vertical",dishScale:1.0,dishPositionY:2,dishMobilePositionY:2},
    "hash-brown":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "aros-de-cebolla":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "croqueta-de-yuca":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "salteado-de-verduras":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "edamame-vaina":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "edamame-grano":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "maiz-dulce-450":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "arvejas-450":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "ensalada-rusa":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "mix-jardinera-450":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "yuca-500":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "zanahoria-ondulada":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "helado-paila-mora":{packageOrientation:"compact",dishOrientation:"compact",dishPositionY:9},
    "helado-paila-naranjilla":{packageOrientation:"compact",dishOrientation:"compact",dishPositionY:4},
    "helado-paila-guanabana":{packageOrientation:"compact",dishOrientation:"compact",dishPositionY:4},
    "helado-paila-naranjilla-hierbabuena":{packageOrientation:"compact",dishOrientation:"compact",dishPositionY:4},
    "smoothie-green":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "smoothie-orange":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "smoothie-red":{packageOrientation:"vertical",dishOrientation:"vertical"},
    "waffle-glaseado":{packageOrientation:"horizontal",dishOrientation:"horizontal",packageScale:1.04,dishScale:.98,dishMobileScale:1.8,dishPositionY:2.7}
  };
  function productScene(product, prioritizeImage = false, eagerImage = false, imageSizes = "(max-width: 640px) 82vw, 520px") {
    const imageLoading = eagerImage ? "eager" : "lazy";
    const imagePriority = prioritizeImage && eagerImage ? ' fetchpriority="high"' : "";
    const dish = dishScenes[product.slug];
    // The comparison needs a transparent canvas even for smoothie packs that
    // use their original white-background photograph elsewhere on the site.
    const packSrc = intactSmoothiePacks.has(product.image)
      ? optimizedImage(`${projectBase}/assets/catalog/cutout/${encodeURIComponent(product.image)}.png`)
      : cutoutAsset(product.image);
    const pack = `<img src="${packSrc}"${responsiveImageAttrs(packSrc,imageSizes)} alt="Empaque de ${escapeHTML(product.name)}, ${escapeHTML(product.presentation)}" loading="${imageLoading}"${imagePriority} decoding="async">`;
    if (!dish) return `<div class="product-photo">${pack}</div>`;
    const dishAssetPath = dish.source === "prepared" ? `${projectBase}/assets/${dish.image}` : dish.image.startsWith("catalog/prepared/") ? `${projectBase}/assets/catalog/prepared-cutout/${dish.image.split("/").pop()}` : editorialImage(dish.image);
    const dishBaseSrc = dish.preferPng ? `${projectBase}/assets/${dish.image}?v=croqueta-plato-20261127` : product.slug === "papas-rejilla" ? `${projectBase}/assets/${dish.image}?v=rejilla-20261130` : optimizedImage(dishAssetPath);
    const dishSrc = dishBaseSrc;
    const dishResponsiveAttrs = dish.preferPng ? "" : responsiveImageAttrs(dishSrc, imageSizes) || responsiveEditorialImageAttrs(dishSrc, imageSizes);
    // Only prioritize dishes in the initially visible product card; defer all
    // remaining comparisons until they approach the viewport.
    const dishEagerImage = eagerImage;
    const deferDishImage = !dishEagerImage;
    const dishImageAttrs = deferDishImage
      ? `data-deferred-src="${dishSrc}"${dishResponsiveAttrs.replace(/\bsrcset=/, "data-deferred-srcset=").replace(/\bsizes=/, "data-deferred-sizes=")}`
      : `src="${dishSrc}"${dishResponsiveAttrs}`;
    const config = comparisonConfig[product.slug] || {};
    const dishRotation = config.dishRotation || 0;
    const dishScale = config.dishScale || 1;
    const packageScale = config.packageScale || 1;
    return `<div class="product-comparison" data-comparison data-comparison-product="${product.slug}" data-package-orientation="${config.packageOrientation || "vertical"}" data-dish-orientation="${config.dishOrientation || "vertical"}" data-comparison-dish-rotation="${dishRotation}" data-pack-mobile-scale="${config.packageMobileScale || 1}" data-dish-mobile-scale="${config.dishMobileScale || 1}" data-dish-mobile-offset-y="${config.dishMobilePositionY || 0}" data-comparison-side="mix" style="--split:50%;--dish-size:${dishScale};--pack-size:${packageScale};--pack-offset-x:${config.packagePositionX || 0};--pack-offset-y:${config.packagePositionY || 0};--dish-offset-x:${config.dishPositionX || 0};--dish-offset-y:${config.dishPositionY || 0}"><div class="comparison-scene"><div class="comparison-dish ${dish.className || ""}"><img ${dishImageAttrs} alt="${dish.alt}" loading="${dishEagerImage ? "eager" : imageLoading}"${imagePriority} decoding="async"></div><div class="comparison-pack">${pack}</div><span class="comparison-line" aria-hidden="true"><b>↔</b></span><input type="range" min="0" max="100" value="50" data-compare-range aria-label="Revelar preparación de ${escapeHTML(product.name)}" aria-valuetext="50% empaque, 50% preparación"></div><div class="comparison-captions"><span>En el empaque</span><span>En tu mesa</span></div><p class="comparison-cue">Desliza y descubre <span aria-hidden="true">↔</span></p></div>`;
  }
  const floatingPackSets = {
    default:["air-fryer","edamame-grano","papas-rejilla"],
    closing:["mix-jardinera-450","smoothie-red","waffle"]
  };
  const floatingPackCutouts = {
    "smoothie-red": productionImage(`${projectBase}/assets/catalog/cutout/smoothie-red-clean.png`),
    waffle: productionImage(`${projectBase}/assets/catalog/cutout/waffle-clean.png`)
  };
  function floatPacks(className = "", packNames = floatingPackSets.default) {
    return `<div class="floating-packs ${className}" aria-hidden="true">${packNames.map((name,index)=>`<img src="${floatingPackCutouts[name] || cutoutAsset(name)}" alt="" class="float-pack pack-${["one","two","three"][index]}"${responsiveImageAttrs(floatingPackCutouts[name] || cutoutAsset(name),"(max-width: 600px) 44vw, 280px")} loading="lazy" decoding="async">`).join("")}</div>`;
  }
  const storyVisuals = {
    hero:{image:"editorial/advice-store-frozen-products.webp",alt:"Selección de productos IceMan conservados en el congelador"},
    history:{image:"editorial/nosotros-salteado-user.png",alt:"Salteado de verduras servido en una sartén"},
    purpose:[
      {image:"editorial/article-vegetables.webp",alt:"Brócoli, zanahorias y coliflor servidos en un plato"}
    ]
  };
  const storyConcepts = [
    {title:"PRACTICIDAD",text:"Soluciones que hacen más fácil tu día.",image:"editorial/practicidad-waffles.webp?v=20261124",alt:"Waffles dorados con fresas y banano, servidos en un plato blanco"},
    {title:"VERSATILIDAD",text:"Un producto, muchas formas de disfrutarlo.",image:"editorial/purpose-versatility-table.jpg?v=20261124",alt:"Mesa con waffles, hash browns, papas y opciones para compartir"},
    {title:"PARA COMPARTIR",text:"Sabores que reúnen alrededor de la mesa.",image:"editorial/ice-man-sharing-event.webp",alt:"Equipo IceMan y asistentes compartiendo productos alrededor de la mesa"}
  ];
  const storyValues = [
    {title:"CERCANÍA",text:"Te acompañamos a ti y a tu familia con soluciones pensadas para las necesidades de cada día.",image:"editorial/11-cercania-familia.jpeg",alt:"Madre e hija comparten waffles en familia"},
    {title:"INNOVACIÓN",text:"Buscamos productos y soluciones que abren nuevas posibilidades.",image:"editorial/innovation-potato-salad.jpeg",alt:"Ensalada rusa servida en un plato blanco"},
    {title:"CONFIANZA",text:"Cuidamos la calidad de todo lo que llevamos hasta ti.",image:"editorial/trust-family-celebration.jpeg",alt:"Dos mujeres junto a una mesa con flores, platos y productos IceMan"}
  ];
  const storyStepMarkers = count => Array.from({length:Math.max(0,count)+1},()=>`<span class="story-step-marker" aria-hidden="true"></span>`).join("");
  function storySelector(items, id, title, hint, number) {
    return `<section class="story-section story-selector" data-story-selector="${id}"><div class="wrap"><div class="story-section-head"><span class="story-number">${number} / SOMOS IceMan</span><h2>${title}</h2><p>${hint}</p></div><div class="story-selector-layout"><div class="story-options" role="group" aria-label="${title}">${items.map((item,i)=>`<button type="button" data-story-option="${i}" aria-pressed="${i===0}" aria-controls="story-panel-${id}"><span>0${i+1}</span>${item.title}<b aria-hidden="true">${iconArrow("up-right")}</b></button>`).join("")}</div><div class="story-panel" id="story-panel-${id}"><div class="story-panel-image">${items.map((item,i)=>`<div class="story-panel-slide${i===0?" is-visible":""}" aria-hidden="${i!==0}"><img src="${editorialImage(item.image)}" alt="${item.alt}" loading="lazy" decoding="async"></div>`).join("")}</div><figcaption><p aria-live="polite">${items[0].text}</p>${items.map(item=>`<p class="story-caption-space" aria-hidden="true">${item.text}</p>`).join("")}</figcaption></div></div></div><span class="story-viewport-size" aria-hidden="true"></span>${storyStepMarkers(items.length-1)}</section>`;
  }
  function aboutPage(path) {
    const words = "Hacerlo fácil no significa hacerlo siempre igual.".split(" ");
    const content = `<div class="brand-story"><section class="story-hero" data-reveal-hero><div class="story-hidden-photo" aria-hidden="true"><img src="${editorialImage(storyVisuals.hero.image)}"${responsiveEditorialImageAttrs(editorialImage(storyVisuals.hero.image),"100vw")} alt="${storyVisuals.hero.alt}" fetchpriority="high" decoding="async"></div><div class="wrap story-hero-inner"><div class="story-hero-copy"><span class="story-kicker">SOMOS IceMan</span><h1>Lo hacemos fácil.<br><em>Tú lo haces especial.</em></h1><p class="story-reveal-hint">Mueve el cursor o toca para destapar nuestra mesa</p><div class="story-hero-actions"><a href="#trayectoria" class="story-scroll">${iconArrow("down")} <span>Desliza para conocernos</span></a><button class="story-reveal-toggle" type="button" data-reveal-toggle aria-pressed="false">Descubre nuestra mesa ${iconArrow("up-right")}</button></div></div>${floatPacks("hero-story-packs")}</div></section>
    <section class="story-section story-history" id="trayectoria"><div class="wrap"><span class="story-number">02 / CERCA DE TI</span><div class="story-history-grid"><h2>Más de <em>20 años</em> cerca de tu mesa</h2><div class="story-history-copy"><p>IceMan es una marca ecuatoriana de alimentos congelados con más de 20 años de trayectoria. Forma parte de Kypross, una empresa especializada en la elaboración, importación y distribución de alimentos. Ofrecemos una amplia variedad de productos pensados para hacer más fáciles tus comidas de todos los días y abrirte nuevas posibilidades en la cocina.</p><p>A lo largo de los años hemos ampliado nuestras categorías y nuestra presencia en el país, manteniendo nuestro compromiso con la calidad, la variedad y la confianza. También queremos demostrarte que elegir congelados no significa renunciar al sabor ni al valor nutricional: procesos como IQF ayudan a conservar las características de los alimentos.</p></div></div><div class="story-history-foot"><img src="${editorialImage(storyVisuals.history.image)}" alt="${storyVisuals.history.alt}" loading="lazy" decoding="async"><p>Pensamos en ti, en tu familia y en las necesidades reales de cada día.</p></div></div></section>
    ${storySelector(storyConcepts,"concepts","Elegir IceMan significa elegir…","Desliza hacia abajo y mira cómo cambia la historia","03")}
    <section class="story-purpose" data-story-purpose><div class="wrap purpose-sticky"><div class="purpose-copy"><span class="story-number">04 / NUESTRO PROPÓSITO</span><h2 aria-label="Hacerlo fácil no significa hacerlo siempre igual.">${words.map(w=>`<span aria-hidden="true">${w}</span>`).join(" ")}</h2><p>Existimos para que la falta de tiempo nunca limite la posibilidad de comer rico, crear algo diferente y compartir.</p></div><div class="purpose-photos">${storyVisuals.purpose.map((visual,i)=>`<img class="${i===0?"is-active":""}" src="${editorialImage(visual.image)}" alt="${visual.alt}" loading="lazy" decoding="async">`).join("")}</div></div>${storyStepMarkers(storyVisuals.purpose.length-1)}</section>
    ${storySelector(storyValues,"values","Así hacemos las cosas","Desliza hacia abajo para descubrir cómo vivimos estos valores","05")}
    <section class="story-closing"><div class="wrap"><span class="story-number">06 / ESTO RECIÉN EMPIEZA</span><h2>Hay mucho<br>por <em>descubrir.</em></h2><a class="btn btn-primary" href="/productos" data-link>Conoce nuestros productos ${iconArrow()}</a>${floatPacks("closing-packs",floatingPackSets.closing)}</div></section></div>`;
    pageShell(content,path);
    updateHead(path,"Somos IceMan — Lo hacemos fácil. Tú lo haces especial.","Conoce IceMan, una marca ecuatoriana con más de 20 años cerca de tu mesa.");
  }
  function stockistsPage(path) {
    const freezerBays = [
      [["air-fryer","air-fryer"],["aros-cebolla","aros-cebolla"],["papas-rejilla","papas-rejilla"]],
      [["edamame-grano","edamame-grano"],["mix-jardinera-450","mix-jardinera-450"],["arvejas","arvejas"]],
      [["smoothie-red","smoothie-red"],["smoothie-green","smoothie-green"],["waffle"]]
    ];
    // Visible alpha bounds normalize display size without changing the original image.
    const freezerPackBounds = {"air-fryer":{"ratio":0.696697,"width":102.298851,"height":101.001001,"left":-1.58046,"top":-0.45045},"aros-cebolla":{"ratio":0.694639,"width":185.682327,"height":140.48174,"left":-41.163311,"top":-20.04662},"papas-rejilla":{"ratio":0.736295,"width":149.935815,"height":127.221172,"left":-29.396662,"top":-14.083176},"edamame-grano":{"ratio":0.695272,"width":105.691057,"height":100.924974,"left":-3.178123,"top":-0.154162},"mix-jardinera-450":{"ratio":0.646471,"width":100.720906,"height":107.057257,"left":-0.61792,"top":-2.86285},"arvejas":{"ratio":0.662411,"width":101.498929,"height":109.030733,"left":-1.142041,"top":-6.146572},"smoothie-red":{"ratio":0.642202,"width":158.714286,"height":129.908257,"left":-28.857143,"top":-16.880734},"smoothie-green":{"ratio":0.612827,"width":193.79845,"height":118.764846,"left":-46.511628,"top":-9.263658},"waffle":{"ratio":1.727174,"width":101.950913,"height":105.543478,"left":-1.006923,"top":-2.717391}};
    const freezerMarkup = `<div class="stockists-freezer"><img class="stockists-freezer-image" src="${projectBase}/assets/stockists/iceman-freezer-cutout.webp" alt="Congelador IceMan con una selección de productos congelados" width="1135" height="1386" fetchpriority="high" decoding="async"></div>`;
    const snowflake = `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M50 4v92M10 27l80 46M10 73l80-46M36 12l14 14 14-14M36 88l14-14 14 14M10 43l19-5-5-19M76 81l-5-19 19-5M10 57l19 5-5 19M76 19l-5 19 19 5"/></svg>`;
    const content = `<div class="stockists-page">
      <section class="brand-page-intro stockists-hero stockists-freezer-hero" aria-labelledby="stockists-hero-title"><div class="stockists-snowflake stockists-snowflake-one">${snowflake}</div><div class="wrap stockists-hero-inner">${breadcrumbs([{name:"Inicio",href:"/"},{name:"Dónde encontrarnos"}])}<div class="stockists-freezer-layout"><div class="stockists-hero-copy"><span class="story-kicker">CERCA DE TI. CERCA DE TU MESA.</span><h1 id="stockists-hero-title"><span>Encuentra<br>productos IceMan</span><em>en tu supermercado favorito.</em></h1><a class="stockists-scroll-link" href="#establecimientos">Descubre dónde encontrarnos ${iconArrow("down")}</a></div><div class="stockists-freezer-scene">${freezerMarkup}</div></div></div></section>
      <section class="stockists-directory" id="establecimientos" aria-labelledby="stockists-directory-title"><div class="wrap"><div class="stockists-directory-head"><div><span class="story-kicker">01 / CERCA DE TI</span><h2 id="stockists-directory-title">Dónde encontrarnos</h2></div><p>La disponibilidad y el surtido pueden variar según el establecimiento y el local.</p></div><ul class="stockists-grid">${stockists.map((item,index)=>`<li style="--stockist-index:${index}"><div class="stockists-logo-frame stockists-logo-frame-${item.logo.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]/gi, "-")}"><img src="${optimizedImage(`${projectBase}/assets/stockists/${item.logo}`)}" alt="${escapeHTML(item.name)}" loading="lazy" decoding="async"></div><h3>${escapeHTML(item.name)}</h3></li>`).join("")}</ul><a href="/contacto" data-link class="text-link">¿Necesitas ayuda? Contacta con IceMan ${iconArrow()}</a></div></section>
      <section class="stockists-closing" aria-labelledby="stockists-closing-title"><div class="wrap"><span class="story-kicker">UNA IDEA PARA TU PRÓXIMA COMIDA</span><h2 id="stockists-closing-title">Ya sabes dónde encontrarnos.<br><em>Ahora, ¿qué vamos a cocinar?</em></h2><div class="stockists-closing-actions"><a href="/recetas" data-link class="btn btn-primary">Explora nuestras recetas ${iconArrow()}</a><a href="/productos" data-link class="stockists-products-link">Descubre nuestros productos ${iconArrow()}</a></div></div></section>
    </div>`;
    pageShell(content,path);
    const page = root.querySelector(".stockists-page");
    if (page && "IntersectionObserver" in window) {
      page.classList.add("has-stockists-reveal");
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      const revealObserver = new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;entry.target.classList.add("is-visible");revealObserver.unobserve(entry.target);}),{threshold:.12,rootMargin:"0px 0px -3% 0px"});
      page.querySelectorAll(".stockists-grid li").forEach(card=>reducedMotion.matches?card.classList.add("is-visible"):revealObserver.observe(card));
      stockistsCleanup=()=>revealObserver.disconnect();
    }
    updateHead(path,"Dónde encontrarnos","Consulta los establecimientos donde encuentras productos IceMan en Ecuador.");
  }
  function setupExperience() {
    const controller = new AbortController(), signal = controller.signal;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    root.querySelectorAll(".story-intro-more").forEach(details=>{
      details.addEventListener("toggle",()=>{
        details.querySelector("summary").textContent=details.open?"Leer menos":"Leer más";
      },{signal});
    });
    const normalizeComparisonScene = scene => {
      const images = [...scene.querySelectorAll(".comparison-pack img,.comparison-dish img")];
      if (images.length !== 2 || images.some(img => !img.complete || !img.naturalWidth)) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext("2d", { willReadFrequently:true });
        const bounds = scene.getBoundingClientRect();
        const contentWidth = Math.max(1, bounds.width - 48), contentHeight = Math.max(1, bounds.height - 48);
        const comparison = scene.closest("[data-comparison]");
        // Arvejas establishes the vertical 70% silhouette height. Wide packs
        // use more of the available width without stretching their photographs.
        const mobileViewport = window.matchMedia("(max-width: 600px)").matches;
        const profiles = mobileViewport
          ? { vertical:[.78,.56], horizontal:[.78,.56], compact:[.78,.56] }
          : { vertical:[.70,.70], horizontal:[.84,.62], compact:[.70,.64] };
        const measurements = images.map(img => {
          const cacheKey = img.currentSrc || img.src;
          let shape = comparisonSilhouettes.get(cacheKey);
          if (!shape || shape.naturalWidth !== img.naturalWidth || shape.naturalHeight !== img.naturalHeight) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const fit = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
            const drawWidth = img.naturalWidth * fit, drawHeight = img.naturalHeight * fit;
            ctx.drawImage(img, (canvas.width-drawWidth)/2, (canvas.height-drawHeight)/2, drawWidth, drawHeight);
            const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
            let left=width,right=-1,top=height,bottom=-1;
            for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
              const pixel=(y*width+x)*4;
              if (data[pixel+3] > 24) { left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y); }
            }
            if (bottom < top) return null;
            shape={naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,
              left:(left-(canvas.width-drawWidth)/2)/drawWidth,right:(right+1-(canvas.width-drawWidth)/2)/drawWidth,
              top:(top-(canvas.height-drawHeight)/2)/drawHeight,bottom:(bottom+1-(canvas.height-drawHeight)/2)/drawHeight};
            comparisonSilhouettes.set(cacheKey,shape);
          }
          const fit=Math.min(contentWidth/img.naturalWidth,contentHeight/img.naturalHeight);
          const renderedWidth=img.naturalWidth*fit, renderedHeight=img.naturalHeight*fit;
          let visibleWidth=(shape.right-shape.left)*renderedWidth, visibleHeight=(shape.bottom-shape.top)*renderedHeight;
          let centerX=((shape.left+shape.right)/2-.5)*renderedWidth, centerY=((shape.top+shape.bottom)/2-.5)*renderedHeight;
          const rotation=img.closest(".comparison-dish") ? Number(scene.closest("[data-comparison-dish-rotation]")?.dataset.comparisonDishRotation || 0) : 0;
          if (Math.abs(rotation)%180===90) {
            [visibleWidth,visibleHeight]=[visibleHeight,visibleWidth];
            [centerX,centerY]=[-centerY,centerX];
          }
          return {img,visibleWidth,visibleHeight,centerX,centerY};
        });
        if (measurements.some(value => !value)) return;
        measurements.forEach(({img,visibleWidth,visibleHeight,centerX,centerY}) => {
          const kind = img.closest(".comparison-pack") ? "pack" : "dish";
          const orientation = comparison.dataset[kind === "pack" ? "packageOrientation" : "dishOrientation"] || "vertical";
          const profile = profiles[orientation] || profiles.vertical;
          // Reduce only the Papa Steak dish by 5% on desktop, preserving silhouette centering.
          const desktopDishScale = kind === "dish" && comparison.dataset.comparisonProduct === "papa-steak" && window.matchMedia("(min-width: 821px)").matches ? .95 : 1;
          const targetScale=Math.min(bounds.width*profile[0]/visibleWidth,bounds.height*profile[1]/visibleHeight)*desktopDishScale;
          const authoredScale=Number(comparison.style.getPropertyValue(`--${kind}-size`)) || 1;
          const offsetX=Number(comparison.style.getPropertyValue(`--${kind}-offset-x`)) || 0;
          const offsetY=Number(comparison.style.getPropertyValue(`--${kind}-offset-y`)) || 0;
          // On phones, normalize both silhouettes to the same visible height;
          // keep authored optical tweaks for larger screens.
          const mobileScale=mobileViewport ? (Number(comparison.dataset[`${kind}MobileScale`]) || 1) : 1;
          const mobileOffsetX=mobileViewport ? (Number(comparison.dataset[`${kind}MobileOffsetX`]) || 0) : offsetX;
          const mobileOffsetY=mobileViewport ? (Number(comparison.dataset[`${kind}MobileOffsetY`]) || 0) : offsetY;
          const scale=mobileViewport ? targetScale*mobileScale/authoredScale : targetScale;
          scene.style.setProperty(`--${kind}-normalized-scale`, scale.toFixed(3));
          scene.style.setProperty(`--${kind}-normalized-x`, `${(-centerX*scale*authoredScale + bounds.width*mobileOffsetX/100).toFixed(1)}px`);
          scene.style.setProperty(`--${kind}-normalized-y`, `${(-centerY*scale*authoredScale + bounds.height*mobileOffsetY/100).toFixed(1)}px`);
        });
      } catch { /* Keep the authored fallback scale if the image cannot be sampled. */ }
    };
    let comparisonObserver;
    let dishImageObserver;
    let comparisonVisibility;
    let nearComparisons = new WeakSet();
    const comparisonQueue = new Set();
    let comparisonFrame = 0;
    // Normalize one nearby scene per frame instead of sampling the entire
    // catalog in a single task when images load or the viewport changes.
    const flushComparison = () => {
      comparisonFrame = 0;
      if (signal.aborted) return;
      const scene = comparisonQueue.values().next().value;
      if (scene) {
        comparisonQueue.delete(scene);
        if (!comparisonVisibility || nearComparisons.has(scene)) normalizeComparisonScene(scene);
      }
      if (comparisonQueue.size) comparisonFrame = requestAnimationFrame(flushComparison);
    };
    const scheduleComparison = scene => {
      if (!scene || (comparisonVisibility && !nearComparisons.has(scene))) return;
      comparisonQueue.add(scene);
      if (!comparisonFrame) comparisonFrame = requestAnimationFrame(flushComparison);
    };
    signal.addEventListener("abort", () => {
      if (comparisonFrame) cancelAnimationFrame(comparisonFrame);
      comparisonQueue.clear();
    }, { once:true });
    if ("IntersectionObserver" in window) {
      comparisonVisibility = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          nearComparisons.add(entry.target);
          scheduleComparison(entry.target);
        } else nearComparisons.delete(entry.target);
      }), { rootMargin:"180px 0px" });
      signal.addEventListener("abort", () => comparisonVisibility.disconnect(), { once:true });
      dishImageObserver = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const image = entry.target;
        if (image.dataset.deferredSrcset) image.srcset = image.dataset.deferredSrcset;
        if (image.dataset.deferredSizes) image.sizes = image.dataset.deferredSizes;
        image.src = image.dataset.deferredSrc;
        delete image.dataset.deferredSrc;
        delete image.dataset.deferredSrcset;
        delete image.dataset.deferredSizes;
        dishImageObserver.unobserve(image);
      }), { rootMargin: "180px 0px" });
      signal.addEventListener("abort", () => dishImageObserver.disconnect(), { once:true });
    } else {
      root.querySelectorAll(".comparison-dish img[data-deferred-src]").forEach(image => {
        image.src = image.dataset.deferredSrc;
        if (image.dataset.deferredSrcset) image.srcset = image.dataset.deferredSrcset;
        if (image.dataset.deferredSizes) image.sizes = image.dataset.deferredSizes;
      });
    }
    refreshComparisons = () => {
      comparisonObserver?.disconnect();
      comparisonVisibility?.disconnect();
      nearComparisons = new WeakSet();
      comparisonQueue.clear();
      if (dishImageObserver) root.querySelectorAll(".comparison-dish img[data-deferred-src]").forEach(image => dishImageObserver.observe(image));
      root.querySelectorAll(".comparison-scene").forEach(scene => {
        comparisonObserver?.observe(scene);
        if (comparisonVisibility) comparisonVisibility.observe(scene);
        else scheduleComparison(scene);
      });
    };
    if (window.ResizeObserver) {
      comparisonObserver = new ResizeObserver(entries => entries.forEach(entry => scheduleComparison(entry.target)));
      signal.addEventListener("abort", () => comparisonObserver.disconnect(), { once:true });
    }
    refreshComparisons();
    root.addEventListener("load", event => {
      if (event.target.matches?.(".comparison-scene img")) scheduleComparison(event.target.closest(".comparison-scene"));
    }, { capture:true, signal });
    window.addEventListener("resize", refreshComparisons, { signal, passive:true });
    const recipeExplorer = root.querySelector("[data-recipe-explorer]");
    if (recipeExplorer) {
      const observer = new IntersectionObserver(([entry]) => recipeExplorer.classList.toggle("is-in-view", entry.isIntersecting));
      observer.observe(recipeExplorer);
      signal.addEventListener("abort", () => observer.disconnect(), { once:true });
      recipeExplorer.addEventListener("click", e => {
        if (e.target.closest("[data-recipe-back]")) { recipeExplorer.querySelector("[data-recipe-select]")?.focus(); return; }
        const button = e.target.closest("[data-recipe-select]");
        if (!button) return;
        const recipe = editorial.recipes.find(item => item.slug === button.dataset.recipeSelect);
        if (!recipe) return;
        recipeExplorer.querySelectorAll("[data-recipe-select]").forEach(item => {
          const selected = item === button;
          item.setAttribute("aria-pressed", String(selected));
          item.classList.toggle("is-selected", selected);
        });
        const panel = recipeExplorer.querySelector("#recipe-feature-panel");
        panel.innerHTML = recipeScene(recipe);
        panel.classList.remove("is-entering");
        requestAnimationFrame(() => panel.classList.add("is-entering"));
      }, { signal });
    }
    let activeComparisonPointer = null;
    const moveComparisonToPointer = (line, event) => {
      const comparison = line.closest("[data-comparison]");
      const range = comparison?.querySelector("[data-compare-range]");
      const scene = line.closest(".comparison-scene");
      if (!range || !scene) return;
      const bounds = scene.getBoundingClientRect();
      const value = Math.round(Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100)));
      range.value = String(value);
      range.dispatchEvent(new Event("input", { bubbles:true }));
    };
    root.addEventListener("pointerdown", event => {
      const line = event.target.closest?.(".comparison-line");
      if (!line || !event.isPrimary) return;
      activeComparisonPointer = { line, pointerId:event.pointerId };
      line.setPointerCapture?.(event.pointerId);
      moveComparisonToPointer(line, event);
      event.preventDefault();
    }, { signal });
    root.addEventListener("pointermove", event => {
      if (!activeComparisonPointer || activeComparisonPointer.pointerId !== event.pointerId) return;
      moveComparisonToPointer(activeComparisonPointer.line, event);
      event.preventDefault();
    }, { signal });
    const stopComparisonPointer = event => {
      if (activeComparisonPointer?.pointerId === event.pointerId) activeComparisonPointer = null;
    };
    root.addEventListener("pointerup", stopComparisonPointer, { signal });
    root.addEventListener("pointercancel", stopComparisonPointer, { signal });
    root.addEventListener("input", e=>{
      if (!e.target.matches("[data-compare-range]")) return;
      const value=Number(e.target.value);
      const comparison=e.target.closest("[data-comparison]");
      comparison.style.setProperty("--split",`${value}%`);
      comparison.dataset.comparisonSide=value === 100 ? "pack" : value === 0 ? "dish" : "mix";
      e.target.setAttribute("aria-valuetext",`${value}% empaque, ${100-value}% preparación`);
    },{signal});
    {
    // One native-scroll timeline for every pinned scene. No wheel/touch interception.
    const storySections=[];
    const compactStory = matchMedia("(max-width: 820px)");
    const purpose=root.querySelector("[data-story-purpose]");
    const scenes=[...storySections,...(purpose?[purpose]:[])].map(section=>({
      section, wrap:section.querySelector(":scope > .wrap"),
      images:[...section.querySelectorAll(".story-panel-image img,.purpose-photos img")],
      buttons:[...section.querySelectorAll("[data-story-option]")],
      items:section.dataset.storySelector==="concepts"?storyConcepts:storyValues,
      active:0, travel:0, start:0, flowing:false, stepScrolling:false
    }));
    let storyFrame=0;
    const clampStory=value=>Math.max(0,Math.min(1,value));
    const renderStory=(scene,progress)=>{
      const {section,images,buttons}=scene;
      const position=clampStory(progress)*Math.max(0,images.length-1);
      const lower=Math.floor(position), upper=Math.min(images.length-1,lower+1);
      const mix=clampStory((position-lower-.32)/.36);
      const blend=mix*mix*(3-2*mix);
      const requested=Math.min(images.length-1,Math.round(position));
      // Keep the last decoded frame if a slow connection has not delivered the next.
      const ready=index=>images[index]?.complete && images[index].naturalWidth>0;
      const active=ready(requested)?requested:scene.active;
      const canBlend=!reduced.matches && ready(lower) && ready(upper);
      images.forEach((image,index)=>{
        image.style.opacity=String(canBlend?(index===lower?1:index===upper?blend:0):Number(index===active));
        image.style.zIndex=String(canBlend && index===upper?2:1);
        image.classList.toggle(buttons.length?"is-visible":"is-active",index===active);
        image.setAttribute("aria-hidden",String(index!==active));
      });
      buttons.forEach((button,index)=>button.setAttribute("aria-pressed",String(index===active)));
      if(buttons.length && active!==scene.active) section.querySelector(".story-panel p").textContent=scene.items[active].text;
      scene.active=active;
      if(!buttons.length){
        const wordColors=["#ffffff","#3bb3e9","#f9d657","#d2b3ff","#a98cff","#f1b7ed"];
        const words=section.querySelectorAll("h2 span");
        words.forEach((word,index)=>{
          word.style.setProperty("--purpose-word-color",wordColors[index%wordColors.length]);
          word.classList.toggle("lit",reduced.matches || progress>=index/Math.max(1,words.length-1));
        });
      }
    };
    const updateScrollStories=()=>{
      storyFrame=0;
      if(signal.aborted)return;
      const bounds=scenes.map(scene=>scene.section.getBoundingClientRect());
      scenes.forEach((scene,index)=>{
        if(bounds[index].bottom<0 || bounds[index].top>window.innerHeight)return;
        if(reduced.matches){renderStory(scene,scene.active/Math.max(1,scene.images.length-1));return;}
        // Earlier lazy images/font metrics can move the scene after initial layout.
        scene.start=bounds[index].top+window.scrollY-scene.header-(scene.flowing?window.innerHeight*.25:0);
        const progress=(window.scrollY-scene.start)/Math.max(1,scene.travel);
        renderStory(scene,progress);
      });
    };
    const scheduleScrollStories=()=>{if(!storyFrame) storyFrame=requestAnimationFrame(updateScrollStories);};
    const measureScrollStories=()=>{
      const headerHeight=root.querySelector(".site-header")?.offsetHeight||76;
      scenes.forEach(scene=>{
        const height=scene.wrap.offsetHeight;
        const available=window.innerHeight-headerHeight;
        const stepDistance=Math.max(260,window.innerHeight*.5);
        scene.header=headerHeight;
        scene.section.style.setProperty("--story-header",`${headerHeight}px`);
        scene.stepScrolling=compactStory.matches && !reduced.matches && scene.images.length>1 && height<=available+2;
        scene.flowing=reduced.matches || (!scene.stepScrolling && (compactStory.matches || height>available+2));
        scene.section.classList.toggle("is-flowing",scene.flowing || reduced.matches);
        scene.section.classList.toggle("is-step-scrolling",scene.stepScrolling);
        scene.travel=scene.stepScrolling
          ? stepDistance*Math.max(1,scene.images.length-1)
          : scene.flowing
            ? Math.max(1,height-window.innerHeight*.25)
            : height*.65*Math.max(1,scene.images.length-1);
        scene.section.querySelectorAll(".story-step-marker").forEach((marker,index)=>{
          marker.hidden=!scene.stepScrolling;
          if(scene.stepScrolling) marker.style.top=`${index*stepDistance}px`;
        });
        const sceneHeight=height+(scene.stepScrolling?scene.travel:scene.flowing?0:scene.travel);
        scene.section.style.setProperty("--story-scene-height",`${sceneHeight}px`);
      });
      // Read document positions only after every scene has its final height.
      scenes.forEach(scene=>{
        scene.start=scene.section.getBoundingClientRect().top+window.scrollY-headerHeight-(scene.flowing?window.innerHeight*.25:0);
      });
      scheduleScrollStories();
    };
    scenes.forEach(scene=>{
      scene.images.forEach(image=>image.addEventListener("load",scheduleScrollStories,{signal}));
      scene.buttons.forEach((button,index)=>button.addEventListener("click",()=>{
        if(reduced.matches){renderStory(scene,index/Math.max(1,scene.images.length-1));return;}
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
          // Desktop values: entering the sticky scene must advance immediately,
          // rather than spend a gesture aligning the already visible first/last value.
          const rawPosition = (y - state.start) / state.distance;
          const position = !compactStory.matches && scene.section.dataset.storySelector === "values"
            ? Math.max(0, Math.min(state.total, rawPosition))
            : rawPosition;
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
