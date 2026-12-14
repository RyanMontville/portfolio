import { router } from './router';
import { renderPortfolioHome } from './views/portfolio.view';
import { renderBlogPostEditor, renderPageEditor, renderProjectEditor } from './views/editor.view';
import { auth } from './services/firebase/firebase';
import { createButton, createInput, createLink, createMessage, makeElement } from './modules/utils.module';
import { getUserRole, logoutUser, loginWithGoogle } from './services/firebase/authService';
import { onAuthStateChanged } from 'firebase/auth';
import { renderPages } from './views/pages.view';
import { renderPublicPageView } from './views/page.view';
import { getAllPages } from './services/firebase/db';
import { goToLink } from './services/goto.service';
import { renderNotFoundPage } from './views/notFound.view';
import { renderP4aPfp } from './views/p4apfp.view';
import { state } from './modules/state.module';
import { renderContactForm } from './views/contact';
import { renderBlog } from './views/blog.view';
import { renderBlogPost } from './views/blogPost.view';

const appElement = document.getElementById('app') as HTMLDivElement;

function isBlogRoute(pathname: string): boolean {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    return (
        cleanPath === "/blog" ||
        /^\/blog\/[^/]+$/.test(cleanPath) ||
        /^\/blog\/[^/]+\/edit$/.test(cleanPath)
    );
}

function buildNav(): HTMLElement {
  const nav = document.createElement("nav");

  const portfolioLink = makeElement("a", null, null, "Portfolio");
  portfolioLink.addEventListener("click", () => router.navigateTo("/"));
  nav.appendChild(portfolioLink);

  if (state.pages) {
    state.pages.forEach((page) => {
      if (page.navLink) {
        const pageLink = createLink({ href: `/${page.id}`, linkText: page.title, external: false });
        nav.appendChild(pageLink);
      }
    });
  }

  const adventureBlogLink = makeElement("a", null, null, "My Adventure Blog");
  adventureBlogLink.addEventListener("click", () => router.navigateTo("/blog"));
  const contactLink = createLink({ href: "/contact", linkText: "Contact", external: false });

  nav.append(adventureBlogLink, contactLink);
  return nav;
}

function renderHeader(pathname: string = window.location.pathname): void {
  const headerElement = document.querySelector("header") as HTMLElement | null;
  if (!headerElement) return;

  headerElement.innerHTML = "";

  const blogMode = isBlogRoute(pathname);
  const nav = buildNav();
  nav.className = blogMode ? "blog-nav" : "main-nav";

  const headerImg = document.createElement("img") as HTMLImageElement;
  headerImg.src = blogMode
    ? "https://raw.githubusercontent.com/RyanMontville/blog-assets/refs/heads/main/mab-badge.png"
    : "https://raw.githubusercontent.com/RyanMontville/ryanmontville.github.io/main/images/main.png";
  headerImg.className = blogMode ? "blog-logo" : "main-logo";

  const headerH1 = makeElement(
    "h1",
    null,
    blogMode ? "blog-h2" : "main-h1",
    "Ryan Montville"
  );
  headerH1.addEventListener("click", () => router.navigateTo("/"));

  headerElement.style.backgroundColor = blogMode ? "var(--yellow)" : "var(--header-background)";

  headerElement.append(nav, headerImg);

  if (blogMode) {
    const blogTitle = makeElement("div", null, "site-title-text", null);
    const blogH2 = makeElement("H2", null, "blog-h1", "My Adventure Blog");
    blogH2.addEventListener("click", () => router.navigateTo("/blog"));
    const searchForm = makeElement("form", "search-form", null, null) as HTMLFormElement;
    const searchBar = createInput({id: "search-bar", type: "text", placeholder: "Search Posts..."});
    const searchButton = createButton("", "submit", "submit", "", "search");
    searchForm.append(searchBar, searchButton);
    searchForm.addEventListener("submit", () => {
      const formData = new FormData(searchForm);
      const searchTerm = formData.get("search-bar");
      if (searchTerm) router.navigateTo(`/blog?query=${searchTerm.toString()}`);
    });
    blogTitle.append(headerH1, blogH2, searchForm);
    headerElement.appendChild(blogTitle);
  } else {
    headerElement.appendChild(headerH1);
  }

  const body = document.querySelector("body") as HTMLElement;
  const mobileNavToggle = document.getElementById("mobile-nav-toggle") as HTMLElement | null;
  body.classList.remove("no-scroll-fixed");
  mobileNavToggle?.classList.remove("active");

  nav.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.tagName === "A" || target.closest("a")) {
      body.classList.remove("no-scroll-fixed");
      mobileNavToggle?.classList.remove("active");
      nav.classList.remove("active");
    }
  });

  updateUIBasedOnAuth();
}

function withHeader<T extends unknown[]>(renderFn: (...args: T) => void) {
  return (...args: T) => {
    renderHeader(window.location.pathname);
    renderFn(...args);
  };
}

async function initApp() {
  await auth.authStateReady();
  state.setCurrentUser(auth.currentUser);

  const urlParams = new URLSearchParams(window.location.search);
  const gotToParam = urlParams.get("goto");
  if (gotToParam) {
    await goToLink(gotToParam);
  }

  if (!state.pages) {
    state.setPages(await getAllPages());
  }

  renderHeader(window.location.pathname);

  const mobileNavToggle = document.getElementById("mobile-nav-toggle") as HTMLElement | null;
  const body = document.querySelector("body") as HTMLElement;
  mobileNavToggle?.addEventListener("click", () => {
    const currentNav = document.querySelector("header nav") as HTMLElement | null;
    body.classList.toggle("no-scroll-fixed");
    mobileNavToggle.classList.toggle("active");
    currentNav?.classList.toggle("active");
  });

  // Footer setup
  const footerElement = document.querySelector("footer");
  if (footerElement) {
    const copyright = document.createElement("p");
    copyright.textContent = `©${new Date().getFullYear().toString()} Ryan Montville. All rights reserved.`;
    const loginBtn = document.createElement("button");
    loginBtn.setAttribute("id", "log-in-btn");
    loginBtn.setAttribute("type", "button");
    loginBtn.textContent = "Loading...";
    loginBtn.addEventListener("click", () => handleLogInButton());
    footerElement.append(copyright, loginBtn);
  }

  if (state.currentUser) {
    try {
      state.setCurrentRole(await getUserRole(state.currentUser.uid));
      console.log(`User ${state.currentUser.displayName} role is ${state.currentRole}`);
    } catch (error: any) {
      createMessage({ messageBody: error.message || error, location: "main-message", type: "error" });
    }
  }

  updateUIBasedOnAuth();

  // Routes
  router.addRoute("/", withHeader(() => {
    renderPortfolioHome(appElement);
  }));

  router.addRoute("/blog", withHeader(() => {
    renderBlog(appElement);
  }));
  router.addRoute("/disney", withHeader(() => window.location.href = "/blog"));

  router.addRoute("/blog/:id", withHeader((params) => {
    renderBlogPost(appElement, params.id);
  }));

  router.addRoute("/blog/:id/edit", withHeader((params) => {
    renderBlogPostEditor(appElement, params.id);
  }));

  router.addRoute("/contact", withHeader(() => {
    renderContactForm(appElement);
  }));

  router.addRoute("/portfolio", withHeader(() => {
    renderPortfolioHome(appElement);
  }));

  router.addRoute("/pages", withHeader(() => {
    renderPages(appElement);
  }));

  router.addRoute("/p4a-pfp-maker", withHeader(() => {
    renderP4aPfp();
  }));

  router.addRoute("/:id/edit", withHeader((params) => {
    const pageId = params.id;
    renderPageEditor(appElement, pageId);
  }));

  router.addRoute("/portfolio/:id/edit", withHeader((params) => {
    const projectID = params.id;
    renderProjectEditor(appElement, projectID);
  }));

  router.addRoute("/:id", withHeader((params) => {
    const pageId = params.id;
    renderPublicPageView(appElement, pageId);
  }));

  router.addRoute("*", withHeader(() => {
    const attemptedPath = window.location.pathname.replace(/^\/+/, "");
    renderNotFoundPage(appElement, attemptedPath);
  }));

  // Auth listener
  onAuthStateChanged(auth, async (user) => {
    if (user?.uid !== state.currentUser?.uid) {
      state.setCurrentUser(user);
      state.setCurrentRole(null);
      try {
        if (user) {
          state.setCurrentRole(await getUserRole(user.uid));
        }
      } catch (error: any) {
        createMessage({ messageBody: error.message || error, location: "main-message", type: "error" });
      }
      updateUIBasedOnAuth();
    }
  });

  router.init();
}

async function updateUIBasedOnAuth() {
  const nav = document.querySelector("header nav") as HTMLElement;
  if (nav) {
    const existingPagesLink = nav.querySelector("#pages-nav-link");
    if (existingPagesLink) existingPagesLink.remove();

    if (state.currentRole === "admin") {
      const pagesLink = document.createElement("a") as HTMLAnchorElement;
      pagesLink.id = "pages-nav-link";
      pagesLink.textContent = "Pages";
      pagesLink.addEventListener("click", () => router.navigateTo(`/pages`));
      nav.appendChild(pagesLink);
    }
  }

  const loginBtn = document.getElementById("log-in-btn") as HTMLButtonElement;
  if (loginBtn) {
    if (state.currentUser) {
      loginBtn.textContent = "Log Out";
    } else {
      loginBtn.textContent = "Log In";
    }
  }
}

async function handleLogInButton() {
  try {
    if (state.currentUser) {
      await logoutUser();
      state.setCurrentUser(null);
      createMessage({ messageBody: "You have been logged out", location: "main-message", type: "info" });
      window.location.reload();
    } else {
      const user = await loginWithGoogle();
      createMessage({ messageBody: `Welcome, ${user?.displayName}`, location: "main-message", type: "info" });
      window.location.reload();
    }
  } catch (error: any) {
    createMessage({ messageBody: error.message || error, location: "main-message", type: "error" });
  }
}

initApp();