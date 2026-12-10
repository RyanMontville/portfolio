import { router } from "../router";
import { getAllBlogPosts } from "../services/firebase/db";
import { state } from "./state.module";
import { createButton, makeElement } from "./utils.module";

export async function getAllTags(): Promise<string[]> {
    const tagSet = new Set<string>();
    let posts = state.blogPosts;

    if (posts.length === 0) {
        const postFromFirebase = await getAllBlogPosts();
        state.setBlogPosts(postFromFirebase);
        posts = postFromFirebase;
    }

    for (const post of posts) {
        if (!Array.isArray(post.tags)) continue;
        for (const tag of post.tags) {
            if (typeof tag !== "string") continue;
            const normalized = tag.trim();
            if (normalized) {
                tagSet.add(normalized);
            }
        }
    }

    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
}

function appendTagCheckbox(
    container: HTMLElement,
    checkboxes: { tag: string; checkbox: HTMLInputElement }[],
    tag: string,
    checked: boolean
): void {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = tag;
    checkbox.checked = checked;

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(tag));
    container.appendChild(label);

    checkboxes.push({ tag, checkbox });
}

export async function openTagsModal(currentTags: string[]): Promise<string[] | null> {
    return new Promise(async (resolve) => {
        const modalRoot = makeElement("div", "modal-root", null, null);
        const modalOverlay = makeElement("div", null, "modal-overlay", null);
        const modalContent = makeElement("div", null, "modal-content", null);

        const modalH2 = makeElement("h2", null, null, "Select Post Tags");
        modalContent.appendChild(modalH2);

        // Input row to add a new tag
        const addTagRow = makeElement("div", null, "add-tag-row", null);
        const newTagInput = document.createElement("input");
        newTagInput.type = "text";
        newTagInput.placeholder = "New tag name...";
        const addTagBtn = createButton("Add Tag", "button", "add-tag-btn", "");
        addTagRow.append(newTagInput, addTagBtn);
        modalContent.appendChild(addTagRow);

        const tagsListContainer = makeElement("div", null, "tags-checkbox-container", null);
        const checkboxes: { tag: string; checkbox: HTMLInputElement }[] = [];

        const allCurrentTags = await getAllTags();

        allCurrentTags.forEach((tag) => {
            appendTagCheckbox(tagsListContainer, checkboxes, tag, currentTags.includes(tag));
        });

        currentTags.forEach((tag) => {
            const cleaned = tag.trim();
            if (!cleaned) return;
            const exists = checkboxes.some(
                (item) => item.tag.toLowerCase() === cleaned.toLowerCase()
            );
            if (!exists) {
                appendTagCheckbox(tagsListContainer, checkboxes, cleaned, true);
            }
        });

        const handleAddTag = () => {
            const cleaned = newTagInput.value.trim();
            if (!cleaned) return;

            const existing = checkboxes.find(
                (item) => item.tag.toLowerCase() === cleaned.toLowerCase()
            );

            if (existing) {
                existing.checkbox.checked = true;
            } else {
                appendTagCheckbox(tagsListContainer, checkboxes, cleaned, true);
            }

            newTagInput.value = "";
            newTagInput.focus();
        };

        addTagBtn.onclick = handleAddTag;

        modalContent.appendChild(tagsListContainer);

        const buttonRow = makeElement("div", null, "button-row", null);

        const closeModal = () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.classList.remove("noScroll");
            if (document.body.contains(modalRoot)) {
                document.body.removeChild(modalRoot);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                closeModal();
                resolve(null);
                return;
            }

            if (event.key === "Enter" && document.activeElement === newTagInput) {
                event.preventDefault();
                handleAddTag();
            }
        };
        window.addEventListener("keydown", handleKeyDown);

        const submitBtn = createButton("Save Tags", "button", "submit-btn", "accent-button");
        submitBtn.onclick = function () {
            const selectedTags = Array.from(
                new Set(
                    checkboxes
                        .filter((item) => item.checkbox.checked)
                        .map((item) => item.tag)
                )
            );

            closeModal();
            resolve(selectedTags);
        };

        const cancelButton = createButton("Cancel", "button", "cancel-btn", "", "close");
        cancelButton.onclick = function () {
            closeModal();
            resolve(null);
        };

        buttonRow.append(cancelButton, submitBtn);
        modalContent.appendChild(buttonRow);
        modalOverlay.appendChild(modalContent);
        modalRoot.appendChild(modalOverlay);

        modalRoot.style.display = "flex";
        document.body.classList.add("noScroll");
        document.body.appendChild(modalRoot);
        newTagInput.focus();
    });
}

export function renderTagsRow(tags: string[], clickable: boolean) {
    const tagsRow = document.createElement("div");
    tagsRow.appendChild(makeElement("span", null, null, "Tags:"));
    tags.forEach((tag) => {
        const nextTag = makeElement("span", null, "post-tag", tag);
        if (clickable) {
            nextTag.addEventListener("click", () => router.navigateTo(`/blog?tag=${tag}`));
            nextTag.classList.add("clickable-tag");
        }
        tagsRow.appendChild(nextTag);
    });
    return tagsRow;
}