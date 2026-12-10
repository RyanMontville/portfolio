import type { BlogPost, PostImage } from "../models/blogpost.model";
import { openLightbox } from "../modules/images.module";
import { state } from "../modules/state.module";
import { createButton, createMessage, makeElement } from "../modules/utils.module";
import { router } from "../router";
import { getBlogPostByID } from "../services/firebase/db";

const ASSETS_BASE_URL = "https://raw.githubusercontent.com/RyanMontville/blog-assets/refs/heads/main/";

export async function renderBlogPost(container: HTMLElement, postID: string) {
    container.innerHTML = "";

    let post: BlogPost | undefined = state.blogPosts.find((item) => item.id === postID);

    if (!post) {
        try {
            console.log(`Fetching ${postID} from Firebase`);
            post = await getBlogPostByID(postID);
        } catch (error: any) {
            createMessage({
                messageBody: error?.message || `Could not find blog post: ${postID}`,
                location: "main-message",
                type: "error",
            });
            return;
        }
    }

    document.title = `${post.title} | My Adventure Blog`;

    const main = document.createElement("main");
    const article = makeElement("article", post.id, "blog-post-article", null);
    const postHeader = makeElement("div", null, "post-header", null);
    const postBadge = document.createElement("img") as HTMLImageElement;
    postBadge.src = `${ASSETS_BASE_URL}${post["badge"]}`;
    postBadge.alt = `${post["badge"].split(".")[0]} badge`;
    const postTitle = makeElement("div", null, "post-title", null);
    const postH2 = makeElement("h2", null, null, post["title"]);
    const titleHr = document.createElement("hr");
    const postDate = makeElement("h2", null, null, post["date"].toString());
    postTitle.append(postH2, titleHr, postDate);
    postHeader.append(postBadge, postTitle);

    const bodyEl = makeElement("div", null, "post-body", null);
    bodyEl.innerHTML = post.body;

    const previewImages = post["images"];
    const firstImages = previewImages.reduce((galleryAcc: HTMLElement, currentImage: PostImage, index: number) => {
        const nextImage = document.createElement("img") as HTMLImageElement;
        nextImage.src = `${ASSETS_BASE_URL}${currentImage.src}`;
        nextImage.classList.add(currentImage["class"]);
        nextImage.style.cursor = "pointer";
        nextImage.alt = currentImage.caption;
        nextImage.addEventListener("click", (event) => {
            event.stopPropagation();
            openLightbox(previewImages, index, ASSETS_BASE_URL);
        });
        galleryAcc.appendChild(nextImage);
        return galleryAcc;
    }, makeElement("div", null, "gallery-container", null));

    article.append(postHeader, bodyEl, firstImages);
    main.appendChild(article);
    if (state.currentRole === "admin") {
        const editPostBtn = createButton("Edit Post", "button", "edit-btn", "", "edit");
        editPostBtn.addEventListener("click", () => router.navigateTo(`/blog/${post["id"]}/edit`));
        main.appendChild(editPostBtn);
    }
    container.appendChild(main);
}