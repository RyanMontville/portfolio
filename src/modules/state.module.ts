import type { BlogPost } from "../models/blogpost.model";
import type { Page } from "../models/page.model";
import type { Project } from "../models/project.model";

class AppState {
    private _currentUser: any = null;
    private _currentRole: string | null = null;
    private _pages: Page[] | null = null;
    private _projects: Project[] | null = null;
    private _blogPosts: BlogPost[] = [];

    get currentUser(): any {
        return this._currentUser;
    }

    setCurrentUser(newUser: any) {
        this._currentUser = newUser;
    }

    get currentRole(): string | null {
        return this._currentRole;
    }

    setCurrentRole(newRole: string | null) {
        this._currentRole = newRole;
    }

    get pages(): Page[] | null {
        return this._pages;
    }

    setPages(pagesArray: Page[]) {
        this._pages = pagesArray;
    }

    get projects(): Project[] | null {
        return this._projects;
    }

    setProjects(projectsArray: Project[]) {
        this._projects = projectsArray;
    }

    get blogPosts(): BlogPost[] {
        return this._blogPosts;
    }

    setBlogPosts(posts: BlogPost[]): void {
        this._blogPosts = posts;
    }

    addBlogPost(post: BlogPost): void {
        const index = this._blogPosts.findIndex((item) => item.id === post.id);
        if (index !== -1) {
            this._blogPosts[index] = post;
        } else {
            this._blogPosts = [...this._blogPosts, post];
        }
    }

    updateBlogPost(updatedPost: BlogPost): void {
        const index = this._blogPosts.findIndex((item) => item.id === updatedPost.id);
        if (index === -1) {
            throw new Error(`Blog post not found in state: ${updatedPost.id}`);
        }
        this._blogPosts[index] = updatedPost;
    }

    removeBlogPost(postId: string): void {
        this._blogPosts = this._blogPosts.filter((item) => item.id !== postId);
    }
}

export const state = new AppState();