import type { PostImage } from "../models/blogpost.model";
import { createButton, makeElement } from "./utils.module";

export function createImageCarousel(images: {src: string, alt: string}[]): HTMLElement {
    let imageIndex: number = 0;
  const numImages: number = images.length;
  //Create Main Elements
  const carouselContainer = document.createElement('div');
  carouselContainer.setAttribute("class", "carousel");
  const content = document.createElement('section');
  content.setAttribute('class', 'carousel-content');
  const screenshot = document.createElement('img');
  const screenshotDescriptionP = document.createElement('p');
  //Core Update Function
  const updateCarousel = () => {
    const currentImage = images[imageIndex];
    const screenshotSource = currentImage.src;
    const screenshotDescription = currentImage.alt;
    //Update Image Attributes
    screenshot.setAttribute('src', screenshotSource);
    screenshot.setAttribute('alt', screenshotDescription);
    screenshot.setAttribute('title', screenshotDescription);
    //Update Description Text
    screenshotDescriptionP.textContent = screenshotDescription;
    //Update Dots (if they exist)
    const dotsContainer = carouselContainer.querySelector('.dots');
    if (dotsContainer) {
      dotsContainer.querySelectorAll('.dot').forEach((dot, index) => {
        if (index === imageIndex) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });
    }
  };
  //Initial Setup
  updateCarousel();
  screenshot.addEventListener('click', () => window.open(images[imageIndex].src, '_blank'));
  //Navigation Logic
  if (numImages > 1) {
    //Helper to calculate the next/previous index
    const nextIndex = (current: number) => (current + 1) % numImages;
    const prevIndex = (current: number) => (current - 1 + numImages) % numImages;
    //Previous Button
    const previousButton = createButton("", "button", "prevBtn", "previousImageButton");
    const prevIcon = makeElement("span", null, "material-symbols-outlined", "arrow_back_ios");
    previousButton.appendChild(prevIcon);
    
    previousButton.addEventListener('click', () => {
      imageIndex = prevIndex(imageIndex);
      updateCarousel();
    });
    content.appendChild(previousButton);
    //Next Button
    const nextButton = createButton("", "button", "nextBtn", "nextImageButton");
    const nextIcon = makeElement("span", null, "material-symbols-outlined", "arrow_forward_ios");
    nextButton.appendChild(nextIcon);
    nextButton.addEventListener('click', () => {
      imageIndex = nextIndex(imageIndex);
      updateCarousel();
    });
    content.appendChild(nextButton);
  }
  content.appendChild(screenshot);
  content.appendChild(screenshotDescriptionP);
  carouselContainer.appendChild(content);
  //Create Dots
  if (numImages > 1) {
    const dots = document.createElement('section');
    dots.setAttribute('class', "dots");
    images.forEach((currentImage, index) => {
      const dot = createButton(`${index + 1}`, "button", currentImage.alt, "dot");
      //Set initial active class
      if (index === imageIndex) {
        dot.classList.add('active');
      }
      dot.addEventListener('click', () => {
        imageIndex = index;
        updateCarousel();
      });
      dots.appendChild(dot);
    });
    carouselContainer.appendChild(dots);
  }
  return carouselContainer;
}

export function openLightbox(images: PostImage[], startIndex: number, assetsBaseUrl: string): void {
    let currentIndex = startIndex;

    const existing = document.getElementById("image-lightbox");
    if (existing) {
        existing.remove();
    }

    const overlay = makeElement("div", "image-lightbox", "lightbox-overlay", null);
    const dialog = makeElement("div", null, "lightbox-dialog", null);
    const closeBtn = createButton("×", "button", "lightbox-close", "lightbox-close");
    const imgEl = document.createElement("img") as HTMLImageElement;
    imgEl.className = "lightbox-image";
    const captionEl = makeElement("p", null, "lightbox-caption", null);

    const navRow = makeElement("div", null, "lightbox-nav", null);
    const prevBtn = createButton("Previous", "button", "lightbox-prev", "");
    const nextBtn = createButton("Next", "button", "lightbox-next", "");
    navRow.append(prevBtn, nextBtn);

    function renderSlide(index: number): void {
        currentIndex = (index + images.length) % images.length;
        const item = images[currentIndex];
        imgEl.src = `${assetsBaseUrl}${item.src}`;
        imgEl.alt = item.caption || "Blog post image";
        captionEl.textContent = item.caption || "";
        captionEl.style.display = item.caption ? "block" : "none";
        const showNav = images.length > 1;
        navRow.style.display = showNav ? "flex" : "none";
    }

    function close(): void {
        document.removeEventListener("keydown", onKeyDown);
        overlay.remove();
    }

    function onKeyDown(event: KeyboardEvent): void {
        if (event.key === "Escape") {
            close();
        } else if (event.key === "ArrowRight" && images.length > 1) {
            renderSlide(currentIndex + 1);
        } else if (event.key === "ArrowLeft" && images.length > 1) {
            renderSlide(currentIndex - 1);
        }
    }

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", () => renderSlide(currentIndex - 1));
    nextBtn.addEventListener("click", () => renderSlide(currentIndex + 1));
    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
            close();
        }
    });

    document.addEventListener("keydown", onKeyDown);
    dialog.append(closeBtn, imgEl, captionEl, navRow);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    renderSlide(currentIndex);
}