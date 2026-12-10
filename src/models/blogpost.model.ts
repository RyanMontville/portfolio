export class BlogPost {
    public id: string;
    public title: string;
    public date: Date;
    public badge: string;
    public body: string;
    public images: PostImage[];
    public tags: string[];

    constructor(
        id: string,
        title: string,
        date: Date,
        badge: string,
        body: string,
        images: PostImage[],
        tags: string[]
    ) {
        this.id = id;
        this.title = title;
        this.date = date;
        this.badge = badge
        this.body = body;
        this.images = images;
        this.tags = tags;
    }

    public getFirstParagraph() {
        const paragraphs = this.body.split("</p><p>");
        if (paragraphs.length === 1) {
            return this.body.replace("<p>", "").replace("</p>", "");
        } else {
            return paragraphs[0].replace("<p>", "") + " [...]";
        }
    }

    public getFirstImages() {
        if (this.images.length > 4) {
            return this.images.splice(0, 4);
        }
        return this.images;
    }
}

export interface PostImage {
    src: string;
    caption: string;
    class: string;
}