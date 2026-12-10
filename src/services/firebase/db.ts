import { 
  collection, 
  doc, 
  updateDoc, 
  deleteDoc, 
  getDoc, 
  query, 
  orderBy, 
  serverTimestamp,
  getDocs,
  setDoc,
  addDoc,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { Page } from '../../models/page.model';
import { Project } from '../../models/project.model';
import { BlogPost } from '../../models/blogpost.model';

const PAGES_COLLECTION = 'pages';
const PROJECTS_COLLECTION = 'projects';
const CARDS_COLLECTION = 'cards';
const BLOG_POST_COLLECTION = "blogPosts";

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatPostDate(
    value: Timestamp | Date | string | number | { seconds: number; nanoseconds?: number } | null | undefined
): string {
    if (!value) return "";

    let date: Date;

    if (value instanceof Timestamp) {
        date = value.toDate();
    } else if (value instanceof Date) {
        date = value;
    } else if (typeof value === "object" && "seconds" in value && typeof value.seconds === "number") {
        date = new Date(value.seconds * 1000 + Math.floor((value.nanoseconds ?? 0) / 1e6));
    } else if (typeof value === "string") {
        // Parse YYYY-MM-DD as local time so US timezones do not shift back one day
        const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
        if (isoDateOnly) {
            const year = Number(isoDateOnly[1]);
            const month = Number(isoDateOnly[2]) - 1;
            const day = Number(isoDateOnly[3]);
            date = new Date(year, month, day);
        } else {
            date = new Date(value);
        }
    } else if (typeof value === "number") {
        date = new Date(value);
    } else {
        return "";
    }

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

// ╔═══════════════════════════════════════════════════╗
// ║ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ PAGES ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ║
// ╚═══════════════════════════════════════════════════╝

export async function createNewPage(title: string): Promise<string> {
  const baseSlug = generateSlug(title);
  
  let pageId = baseSlug || `page-${Date.now().toString(36)}`;
  
  const docRef = doc(db, PAGES_COLLECTION, pageId);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    const randomSuffix = Math.floor(Math.random() * 10);
    pageId = `${pageId}-${randomSuffix}`;
  }

  const finalDocRef = doc(db, PAGES_COLLECTION, pageId);
  await setDoc(finalDocRef, {
    title,
    navLink: false,
    content: '',
    updatedAt: serverTimestamp(),
  });

  return pageId;
}

export async function getAllPages(): Promise<Page[]> {
    try {
        const pagesQuery = query(collection(db, PAGES_COLLECTION), orderBy("title", "asc"));
        const querySnapshot = await getDocs(pagesQuery);

        const pages: Page[] = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Page));

        return pages;
    } catch (error) {
        throw new Error(`Failed to fetch pages: ${error}`);
    }
}

export async function updatePage(pageId: string, data: { title?: string; content?: string; navLink?: boolean }): Promise<void> {
  const docRef = doc(db, PAGES_COLLECTION, pageId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePage(pageId: string): Promise<void> {
  const docRef = doc(db, PAGES_COLLECTION, pageId);
  await deleteDoc(docRef);
}

// ╔═══════════════════════════════════════════════════╗
// ║ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ REDIRECTS ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ║
// ╚═══════════════════════════════════════════════════╝

export async function getEncodedValue(encodedKey: string): Promise<{encodedKey: string, encodedValue: string}> {
    const docRef = doc(db, "goTo", encodedKey);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return {
            encodedKey: docSnap.data().encodedKey,
            encodedValue: docSnap.data().encodedValue
        }
    } else {
        throw new Error("Invalid goTo key");
    }
}

// ╔═══════════════════════════════════════════════════╗
// ║ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ PROJECTS  ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ║
// ╚═══════════════════════════════════════════════════╝

export type NewProjectData = Omit<Project, "id" | "getHeading">;

export async function getAllProjects(): Promise<Project[]> {
    try {
        const projectsQuery = query(collection(db, PROJECTS_COLLECTION), orderBy("datePublished", "desc"));
        const querySnapshot = await getDocs(projectsQuery);

        const projects: Project[] = querySnapshot.docs.map(docSnapshot => {
            const data = docSnapshot.data();
            const rawDate = data.datePublished;
            const datePublished = rawDate?.toDate ? rawDate.toDate() : new Date(rawDate);

            return new Project(
                docSnapshot.id,
                data.projectTitle,
                datePublished,
                data.skills || [],
                data.description || "",
                data.category || "websites-&-app"
            );
        });

        return projects;
    } catch (error) {
        throw new Error(`Failed to fetch projects: ${error}`);
    }
}

export async function getProjectById(projectId: string): Promise<Project | null> {
    const docRef = doc(db, PROJECTS_COLLECTION, projectId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
        const data = docSnap.data();
        const rawDate = data.datePublished;
        const datePublished = rawDate?.toDate ? rawDate.toDate() : new Date(rawDate);

        return new Project(
            docSnap.id,
            data.projectTitle,
            datePublished,
            data.skills || [],
            data.description || "",
            data.category || ""
        );
    } else {
        throw new Error("Project not found");
    }
}

export async function createNewProject(projectTitle: string) {
    const newProject: NewProjectData = {
        projectTitle: projectTitle,
        datePublished: new Date(),
        skills: [],
        description: "",
        category: "websites-&-app"
    }
    const docRef = await addDoc(collection(db, PROJECTS_COLLECTION), newProject);
    return docRef.id;
}

export async function updateProject(projectId: string, data: Project): Promise<void> {
    const docRef = doc(db, PROJECTS_COLLECTION, projectId);
    await updateDoc(docRef, {
        ...data
    });
}

export async function deleteProject(projectId: string) {
    const docRef = doc(db, PROJECTS_COLLECTION, projectId);
    await deleteDoc(docRef);
}

// ╔═══════════════════════════════════════════════════╗
// ║ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ Cards ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ║
// ╚═══════════════════════════════════════════════════╝

export async function getCardById(cardId: string) {
    const docRef = doc(db, CARDS_COLLECTION, cardId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data().content;
    } else {
        throw new Error("Card not found");
    }
}

export async function updateCard(cardId: string, updatedContent: string): Promise<void> {
    const docRef = doc(db, CARDS_COLLECTION, cardId);
    await setDoc(docRef, { content: updatedContent }, { merge: true });
}

// ╔═══════════════════════════════════════════════════╗
// ║ ○ ○ ○ ○ ○ ○ ○ ○ ○ BLOG POSTS  ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ║
// ╚═══════════════════════════════════════════════════╝
export async function getAllBlogPosts(): Promise<BlogPost[]> {
    try {
        const blogPostQuery = query(collection(db, BLOG_POST_COLLECTION), orderBy("date", "desc"));
        const querySnapshot = await getDocs(blogPostQuery);

        return querySnapshot.docs.map((doc) => {
            const data = doc.data();

            return new BlogPost(
                doc.id,
                data.title ?? "",
                formatPostDate(data.date) as unknown as Date,
                data.badge ?? "",
                data.body ?? "",
                Array.isArray(data.images) ? data.images : [],
                Array.isArray(data.tags) ? data.tags : []
            );
        });
    } catch (error) {
        throw new Error(`Failed to fetch blog posts: ${error}`);
    }
}

export async function getBlogPostByID(postID: string): Promise<BlogPost> {
    const docRef = doc(db, BLOG_POST_COLLECTION, postID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        const data = docSnap.data();

        return new BlogPost(
            docSnap.id,
            data.title ?? "",
            formatPostDate(data.date) as unknown as Date,
            data.badge ?? "",
            data.body ?? "",
            Array.isArray(data.images) ? data.images : [],
            Array.isArray(data.tags) ? data.tags : []
        );
    }

    throw new Error(`Blog post not found: ${postID}`);
}

export async function createNewBlogPost(newPost: BlogPost): Promise<BlogPost> {
    const slug = generateSlug(newPost.title);

    if (!slug) {
        throw new Error("Cannot create blog post: title must contain valid slug characters.");
    }

    const postDate = newPost.date instanceof Date ? newPost.date : new Date(newPost.date);
    newPost.id = slug;

    const docRef = doc(db, BLOG_POST_COLLECTION, slug);

    await setDoc(docRef, {
        id: slug,
        title: newPost.title,
        date: Timestamp.fromDate(postDate),
        badge: newPost.badge ?? "",
        body: newPost.body ?? "",
        images: Array.isArray(newPost.images) ? newPost.images : [],
        tags: Array.isArray(newPost.tags) ? newPost.tags : [],
    });

    return newPost;
}

export async function updateBlogPost(updatedPost: BlogPost): Promise<BlogPost> {
    if (!updatedPost.id) {
        throw new Error("Cannot update blog post: missing post id.");
    }

    const postDate =
        updatedPost.date instanceof Date
            ? updatedPost.date
            : new Date(updatedPost.date);

    const docRef = doc(db, BLOG_POST_COLLECTION, updatedPost.id);

    await updateDoc(docRef, {
        title: updatedPost.title,
        date: Timestamp.fromDate(postDate),
        badge: updatedPost.badge ?? "",
        body: updatedPost.body ?? "",
        images: Array.isArray(updatedPost.images) ? updatedPost.images : [],
        tags: Array.isArray(updatedPost.tags) ? updatedPost.tags : [],
    });

    return updatedPost;
}