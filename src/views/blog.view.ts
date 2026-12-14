import type { BlogPost, PostImage } from "../models/blogpost.model";
import { openLightbox } from "../modules/images.module";
import { state } from "../modules/state.module";
import { renderTagsRow } from "../modules/tags.module";
import { createButton, createMessage, getTodayDateString, makeElement, promptModal, resolveAssetUrl } from "../modules/utils.module";
import { router } from "../router";
import { getAllBlogPosts } from "../services/firebase/db";
import htmlContent from "./blog.html?raw";

function normalizePhrase(text: string): string {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function searchBlogPosts(posts: BlogPost[], rawQuery: string): BlogPost[] {
  const phrase = normalizePhrase(rawQuery);
  if (!phrase) {
    return posts;
  }

  return posts.filter((post) => {
    const titleText = normalizePhrase(post.title ?? "");
    const bodyText = normalizePhrase(post.body ?? "");
    const tagsText = normalizePhrase((post.tags ?? []).join(" "));

    return (
      titleText.includes(phrase) ||
      bodyText.includes(phrase) ||
      tagsText.includes(phrase)
    );
  });
}

export async function renderBlog(container: HTMLElement) {
    container.innerHTML = htmlContent;
    document.title = "My Adventure Blog | Ryan Montville";

    const ASSETS_BASE_URL = "https://raw.githubusercontent.com/RyanMontville/blog-assets/refs/heads/main/";

    let blogPosts: BlogPost[] = state.blogPosts;
    if (blogPosts.length === 0) {
        try {
            blogPosts = await getAllBlogPosts();
            state.setBlogPosts(blogPosts);
        } catch (error: any) {
            createMessage({ messageBody: error, location: "main-message", type: "error" });
        }
    }

    let filteredPosts = blogPosts;
    const main = document.querySelector("main") as HTMLElement;
    const adminBar = document.getElementById("admin-bar") as HTMLElement;
    const filterBar = document.getElementById("filter-bar") as HTMLElement;
    const postPlaceholder = document.getElementById("post-placeholder") as HTMLElement;
    const loader = document.getElementById("loading-card") as HTMLElement;

    if (state.currentRole === "admin") {
        const newPost = createButton("New Post", "button", "new-post-btn", "", "add");
        newPost.addEventListener("click", async () => {
            const newPostDetails = await promptModal(
                "New Blog Post",
                [
                    { type: "text", label: "Post Title", placeholder: "Title", required: true },
                    { type: "date", label: "Post Date", defaultValue: getTodayDateString(), required: false }
                ],
                "Create"
            );
            console.log(JSON.stringify(newPostDetails));
        });
        adminBar.append(newPost);
        adminBar.classList.remove("hide");
    } else {
        adminBar.classList.add("hide");
    }

    const filterText = makeElement("h2", null, null, null);
    const clearFilter = createButton("Clear Filter", "button", "clear-tag", "", "cancel");
    clearFilter.addEventListener("click", () => router.navigateTo("/blog"));
    filterBar.append(filterText, clearFilter);

    const urlParams = new URLSearchParams(window.location.search);
    const tag = urlParams.get("tag");
    const query = urlParams.get("query");
    if (tag) {
        filterBar.classList.remove("hide");
        filteredPosts = blogPosts.filter(post => post["tags"].includes(tag));
        filterText.textContent = `Showing ${filteredPosts.length} ${tag} post${filteredPosts.length !== 1 ? "s" : ""}`;
    } else if (query) {
        filterBar.classList.remove("hide");
       filteredPosts = searchBlogPosts(state.blogPosts, query);
       filterText.textContent = `${filteredPosts.length} result${filteredPosts.length === 1 ? "" : "s"} matching the term "${query}"`;
    } else {
        filterBar.classList.add("hide");
    }

    const postSection = filteredPosts.reduce((acc: HTMLElement, currentPost: BlogPost) => {
        const postArticle = makeElement("article", currentPost["id"], null, null);
        const postHeader = makeElement("div", null, "post-header", null);
        const postBadge = document.createElement("img") as HTMLImageElement;
        postBadge.src = resolveAssetUrl(ASSETS_BASE_URL, currentPost["badge"]);
        postBadge.alt = `${currentPost["badge"].split(".")[0]} badge`;
        const postTitle = makeElement("div", null, "post-title", null);
        const postH2 = makeElement("h2", null, null, currentPost["title"]);
        const titleHr = document.createElement("hr");
        const postDate = makeElement("h2", null, null, currentPost["date"].toString());
        postTitle.append(postH2, titleHr, postDate);
        postHeader.append(postBadge, postTitle);
        postHeader.addEventListener("click", () => router.navigateTo(`/blog/${currentPost["id"]}`))
        const firstParagraph = makeElement("p", null, null, currentPost.getFirstParagraph());
        const previewImages = currentPost.getFirstImages();
        const firstImages = previewImages.reduce((galleryAcc: HTMLElement, currentImage: PostImage, index: number) => {
            const nextImage = document.createElement("img") as HTMLImageElement;
            nextImage.src = resolveAssetUrl(ASSETS_BASE_URL, currentImage.src);
            nextImage.classList.add("medium");
            nextImage.style.cursor = "pointer";
            nextImage.alt = currentImage.caption;
            nextImage.addEventListener("click", (event) => {
                event.stopPropagation();
                openLightbox(previewImages, index, ASSETS_BASE_URL);
            });
            galleryAcc.appendChild(nextImage);
            return galleryAcc;
        }, makeElement("div", null, "gallery-container", null));
        const postFooter = makeElement("div", null, "post-footer", null);
        const tags = renderTagsRow(currentPost["tags"], true);
        const readMoreLink = makeElement("a", null, null, "Read More...") as HTMLAnchorElement;
        readMoreLink.href = `/blog/${currentPost["id"]}`;
        postFooter.append(tags, readMoreLink);
        postArticle.append(postHeader, firstParagraph, firstImages, postFooter);
        acc.appendChild(postArticle);
        return acc;
    }, makeElement("section", "posts", null, null));
    if (loader) loader.classList.add("hide");
    main.replaceChild(postSection, postPlaceholder);
    container.appendChild(main);
}