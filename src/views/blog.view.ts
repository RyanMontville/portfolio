import type { BlogPost, PostImage } from "../models/blogpost.model";
import { openLightbox } from "../modules/images.module";
import { state } from "../modules/state.module";
import { createButton, createMessage, makeElement } from "../modules/utils.module";
import { router } from "../router";
import { getAllBlogPosts } from "../services/firebase/db";

export async function renderBlog(container: HTMLElement) {
    container.innerHTML = "";
    document.title = "My Adventure Blog | Ryan Montville";

    const ASSETS_BASE_URL = "https://raw.githubusercontent.com/RyanMontville/blog-assets/refs/heads/main/";

    let blogPosts: BlogPost[] = state.blogPosts;
    if (blogPosts.length === 0) {
        try {
            blogPosts = await getAllBlogPosts();
        } catch (error: any) {
            createMessage({messageBody: error, location: "main-message", type: "error"});
        }
    }
    let filteredPosts = blogPosts;
    const filterBar = makeElement("div", "filter-bar", "hide", null);
    const filterText = makeElement("h2", null, null, null);
    const clearFilter = createButton("Clear Filter", "button", "clear-tag", "", "cancel");
    clearFilter.addEventListener("click", () => router.navigateTo("/blog"));
    filterBar.append(filterText, clearFilter);

    const urlParams = new URLSearchParams(window.location.search);
    const tag = urlParams.get("tag");
    if (tag) {
        filterBar.classList.remove("hide");
        filteredPosts = blogPosts.filter(post => post["tags"].includes(tag));
        filterText.textContent = `Showing ${filteredPosts.length} ${tag} post${filteredPosts.length !== 1 ? "s": ""}`;
    } else {
        filterBar.classList.add("hide");
    }
    const main = document.createElement("main");
    
    const postSection = filteredPosts.reduce((acc: HTMLElement, currentPost: BlogPost) => {
        const postArticle = makeElement("article", currentPost["id"], null, null);
        const postHeader = makeElement("div", null, "post-header", null);
        const postBadge = document.createElement("img") as HTMLImageElement;
        postBadge.src = `${ASSETS_BASE_URL}${currentPost["badge"]}`;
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
            nextImage.src = `${ASSETS_BASE_URL}${currentImage.src}`;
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
        const tags = document.createElement("div");
        tags.appendChild(makeElement("span", null, null, "Tags:"));
        currentPost["tags"].forEach((tag) => {
            const nextTag = makeElement("span", null, "post-tag", tag);
            nextTag.addEventListener("click", () => router.navigateTo(`/blog?tag=${tag}`));
            tags.appendChild(nextTag);
        });
        const readMoreLink = makeElement("a", null, null, "Read More...") as HTMLAnchorElement;
        readMoreLink.href = `/blog/${currentPost["id"]}`;
        postFooter.append(tags, readMoreLink);
        postArticle.append(postHeader, firstParagraph, firstImages, postFooter);
        acc.appendChild(postArticle);
        return acc;
    }, makeElement("section", "posts", null, null));
    main.append(filterBar, postSection);
    container.appendChild(main);
}