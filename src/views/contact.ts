import { createButton, createInput, createMessage, makeElement } from "../modules/utils.module";
import { router } from "../router";

async function submitData(data: FormData) {
    const nameValue = data.get("entry.907907113");
    if (!nameValue || nameValue.toString().trim() === "") {
        createMessage({ messageBody: "Please enter your name", location: "main-message", type: "error" });
        return;
    }

    const emailValue = data.get("entry.45888978");
    if (!emailValue || emailValue.toString().trim() === "") {
        createMessage({ messageBody: "Please enter your email", location: "main-message", type: "error" });
        return;
    }

    const messageBody = data.get("entry.1738426919");
    if (!messageBody || messageBody.toString().trim() === "") {
        createMessage({ messageBody: "Please include your message", location: "main-message", type: "error" });
        return;
    }

    const formAction: string =
        "https://docs.google.com/forms/d/1NOViTW8sOOAfhao-MLuI9rIpejIKsgVnaft33pqBXNc/formResponse";
    fetch(formAction, {
        method: "POST",
        body: data,
        mode: "no-cors",
    })
        .then((_response) => {
            //Store the message to be displayed after redirected to the home page
            createMessage({messageBody: "Message sent! I should get back to you soon", location: "main-message", type: "check_circle", autoCloseSeconds: 10});
            router.navigateTo("/");
        })
        .catch((error) => {
            //Create an error message
            console.error("Network Error:", error);
            createMessage({messageBody: "Error. Please try reloading the page",
                location: "main-message",
                type: "error"});
        });
}

export async function renderContactForm(container: HTMLElement) {
    document.title = "Contact | Ryan Montville";
    container.innerHTML = "";
    const main = makeElement("main", null, null, null);
    const contactForm = makeElement("form", "contact", null, null) as HTMLFormElement;
    const formHeading = makeElement("h2", null, null, "Contact Me");
    const nameInput = createInput({ id: "entry.907907113", type: "text", placeholder: "Your name" });
    const emailInput = createInput({ id: "entry.45888978", type: "email", placeholder: "Your Email" });
    const messageInput = makeElement("textarea", null, null, null) as HTMLTextAreaElement;
    messageInput.name = "entry.1738426919";
    messageInput.id = "entry.1738426919";
    messageInput.placeholder = "Your Message";
    const btnRow = makeElement("div", null, "button-row", null);
    const resetBtn = createButton("Reset Form", "reset", "resetBtn", "");
    const submitBtn = createButton("Submit", "submit", "submitBtn", "");
    btnRow.append(resetBtn, submitBtn);
    contactForm.append(formHeading, nameInput, emailInput, messageInput, btnRow);

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const contactData: FormData = new FormData(contactForm);
        await submitData(contactData);
    });

    main.append(contactForm);
    container.append(main);


}