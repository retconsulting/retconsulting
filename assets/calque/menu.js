(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const fr = document.documentElement.lang === "fr";
  const header = $(".topbar"),
    menu = $(".menu"),
    nav = $("#navmenu");
  const setMenu = (active) => {
    menu.setAttribute("aria-expanded", String(active));
    nav.classList.toggle("open", active);
    if (active) nav.querySelector("a").focus({ preventScroll: true });
  };
  const mobile = matchMedia("(max-width:850px)");
  const resize = () => {
    menu.hidden = !mobile.matches;
    setMenu(false);
  };
  document.body.classList.add("enhanced");
  resize();
  mobile.addEventListener("change", resize);
  menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!header.contains(e.target)) setMenu(false);
  });
  const scrolled = () => header.classList.toggle("stuck", scrollY > 3);
  addEventListener("scroll", scrolled, { passive: true });
  scrolled();
  const enquiry = $(".ls-enquiry");
  const showForm = () => {
    if(enquiry) enquiry.open = true;
  };
  if ($(".black")?.getAttribute("href")==="#contact") $(".black").addEventListener("click",showForm);
  addEventListener("pageshow", () => {
    if (location.hash === "#contact") showForm();
  });
  const lang = $(".rc-langtoggle a:not(.is-active)");
  if(document.documentElement.dataset.page!=="404") lang?.addEventListener("click", () => {
    const dest = new URL(lang.href);
    dest.search = location.search;
    dest.hash = location.hash;
    lang.href = dest.href;
  });
  const switchName = () => {
    menu.setAttribute('aria-label',nav.classList.contains('open')?(fr?'Fermer le menu':'Close menu'):(fr?'Ouvrir le menu':'Open menu'))
  }
  new MutationObserver(switchName).observe(nav,{attributes:true,attributeFilter:['class']})
  switchName()

})();