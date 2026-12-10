import type { MessageParams } from "../models/message.model";

export function makeElement(elementType: string, elementId: string | null, elementClass: string | null, elementText: string | null) {
  const newElement = document.createElement(elementType);
  if (elementId) newElement.setAttribute('id', elementId);
  if (elementClass) {
    newElement.setAttribute('class', elementClass);
  }
  if (elementText) newElement.textContent = elementText;
  return newElement;
}

export function createButton(
  buttonText: string,
  buttonType: "button" | "submit" | "reset",
  buttonId: string,
  buttonClass: string,
  icon?: string
): HTMLElement {
  const newButton = document.createElement("button");
  newButton.setAttribute("type", buttonType);
  newButton.setAttribute("id", buttonId);
  newButton.setAttribute("class", buttonClass);
  if (icon) {
    const buttonIconSpan = document.createElement("span");
    buttonIconSpan.setAttribute("class", "material-symbols-outlined");
    const buttonIcon = document.createTextNode(icon);
    buttonIconSpan.appendChild(buttonIcon);
    newButton.appendChild(buttonIconSpan);
  }
  const buttonTextElm = makeElement("span", null, null, buttonText);
  newButton.appendChild(buttonTextElm);
  return newButton;
}

export function clearMessages() {
  const messageWrappers = document.getElementsByClassName("message-wrapper");
  for (const messageWrapper of messageWrappers) {
    messageWrapper.innerHTML = "";
  }
}

export function storeMessage(params: MessageParams) {
  clearMessages();
  sessionStorage.setItem("message", JSON.stringify(params));
}

export function createMessage(
  params: MessageParams
) {
  clearMessages();
  const messageWrapper = document.getElementById(params["location"]) as HTMLElement;
  if (!messageWrapper) return;

  const messageDiv = document.createElement("div");
  if (params["type"] === "check_circle") {
    messageDiv.setAttribute("class", "success message");
    messageDiv.setAttribute("aria-live", "polite");
  } else if (params["type"] === "error") {
    messageDiv.setAttribute("class", "error message");
    messageDiv.setAttribute("role", "alert");
    console.error(params["messageBody"]);
  } else if (params["type"] === "delete" || params["type"] === "warn") {
    messageDiv.setAttribute("class", "warn message");
    messageDiv.setAttribute("aria-live", "polite");
    console.warn(params["messageBody"]);
  } else {
    messageDiv.setAttribute("class", "info message");
    messageDiv.setAttribute("aria-live", "polite");
  }

  const icon = document.createElement("span");
  icon.setAttribute("class", "material-symbols-outlined");
  const iconName = document.createTextNode(params["type"]);
  icon.appendChild(iconName);
  messageDiv.appendChild(icon);

  const messageText = document.createTextNode(params["messageBody"]);
  messageDiv.appendChild(messageText);

  const closeButton = createButton("", "button", "closeButton", "", "close");
  closeButton.addEventListener("click", () => (messageWrapper.innerHTML = ""));
  messageDiv.appendChild(closeButton);

  messageWrapper.appendChild(messageDiv);

  if (params["autoCloseSeconds"] && params["autoCloseSeconds"] > 0) {
    setTimeout(() => {
      if (messageWrapper.contains(messageDiv)) {
        messageWrapper.innerHTML = "";
      }
    }, params["autoCloseSeconds"] * 1000);
  }
}

export function createTableHeader(tableHeadings: string[], textAlign: string): HTMLTableSectionElement {
  const tableHead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  tableHeadings.forEach((currentHeading) => {
    const newColumnHeader = makeElement("th", null, textAlign, null);
    const columnHeaderName = document.createTextNode(currentHeading);
    newColumnHeader.appendChild(columnHeaderName);
    headerRow.appendChild(newColumnHeader);
  });

  tableHead.appendChild(headerRow);
  return tableHead;
}

export function createLink(params: {href: string, linkText: string, external: boolean}) {
  const newLink = document.createElement("a") as HTMLAnchorElement;
  newLink.href = params.href;
  newLink.textContent = params.linkText;
  if (params.external) {
    newLink.target = "_blank";
  }
  return newLink;
}

export function formatDate(rawDate: any, includeTime: boolean) {
  const lastUpdatedDate = rawDate && typeof (rawDate as any).toDate === 'function'
    ? (rawDate as any).toDate()
    : (rawDate instanceof Date ? rawDate : new Date());

  if (includeTime) {
    return lastUpdatedDate.toLocaleString([], {
      year: 'numeric',
      month: '2-digit',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } else {
    return lastUpdatedDate.toLocaleString([], {
      year: 'numeric',
      month: '2-digit',
      day: 'numeric'
    });
  }
}

export function createInput(
  params: 
      {id: string, 
      type: "checkbox" | "color" | "date" | "email" | "file" | "image" | "number" | "tel" | "text" | "time" | "url" | "range", 
      placeholder: string,
      class?: string
    }
    ): HTMLInputElement {
  const newInput = document.createElement("input") as HTMLInputElement;
  newInput.type = params.type;
  newInput.placeholder = params.placeholder;
  newInput.id = params.id;
  newInput.name = params.id;
  if (params.class) {
    newInput.className = params.class;
  }
  return newInput;
}

export function createSelect(params: {id: string, options: {text: string, value: string}[], promptText: string}) {
  const newSelect = makeElement("select", params.id, null, "Choose category") as HTMLSelectElement;
  newSelect.name = params.id;
  params.options.map(option => {
    const newOption = new Option(option.text, option.value);
    newSelect.add(newOption);
  });
  return newSelect;
}

export type ModalInputType =
  | "text"
  | "date"
  | "datetime-local"
  | "time"
  | "number"
  | "email"
  | "password"
  | "checkbox"
  | "select"
  | "textarea"
  | (string & {});

export interface SelectOption {
  label: string;
  value: string;
}

export interface InputConfig {
  type?: ModalInputType;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  options?: Array<string | SelectOption>;
}

type FormFieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function getFieldValue(el: FormFieldElement): string {
  if (el instanceof HTMLInputElement && el.type === "checkbox") {
    return el.checked ? "true" : "false";
  }
  return el.value;
}

function setFieldValue(el: FormFieldElement, value: string): void {
  if (el instanceof HTMLInputElement && el.type === "checkbox") {
    el.checked = value === "true" || value === "1";
    return;
  }
  el.value = value;
}

export async function promptModal(
  messageHeader: string,
  inputs: Array<string | InputConfig>,
  buttonText: string,
  modalRequired: boolean = false,
  inputValues?: string[],
): Promise<string[] | null> {
  if (inputValues && inputValues.length !== inputs.length) {
    throw new Error(
      `Length of inputValues (${inputValues.length}) does not match length of inputs (${inputs.length}).`
    );
  }

  return new Promise((resolve) => {
    const modalRoot = makeElement("div", "modal-root", null, null);
    const modalOverlay = makeElement("div", null, "modal-overlay", null);
    const modalContent = makeElement("div", null, "modal-content", null);

    const modalH2 = makeElement("h2", null, null, messageHeader);
    modalH2.style.whiteSpace = "pre-line";
    modalContent.appendChild(modalH2);

    const inputElements: FormFieldElement[] = [];

    inputs.forEach((inputConfig, index) => {
      const config: InputConfig =
        typeof inputConfig === "string" ? { placeholder: inputConfig } : inputConfig;

      const inputType = config.type ?? "text";
      const formRow = makeElement("div", null, "form-row", null);
      const fieldId = `userInput_${index}`;

      if (config.label) {
        const labelEl = document.createElement("label");
        labelEl.htmlFor = fieldId;
        labelEl.textContent = config.label;
        formRow.appendChild(labelEl);
      }

      let fieldEl: FormFieldElement;

      if (inputType === "textarea") {
        const textarea = document.createElement("textarea");
        textarea.placeholder = config.placeholder || "";
        fieldEl = textarea;
      } else if (inputType === "select") {
        const select = document.createElement("select");
        (config.options ?? []).forEach((opt) => {
          const optionEl = document.createElement("option");
          if (typeof opt === "string") {
            optionEl.value = opt;
            optionEl.textContent = opt;
          } else {
            optionEl.value = opt.value;
            optionEl.textContent = opt.label;
          }
          select.appendChild(optionEl);
        });
        fieldEl = select;
      } else {
        const input = document.createElement("input");
        input.type = inputType;
        if (inputType !== "checkbox" && inputType !== "date" && inputType !== "time") {
          input.placeholder = config.placeholder || "";
        }
        if (config.min !== undefined) input.min = String(config.min);
        if (config.max !== undefined) input.max = String(config.max);
        if (config.step !== undefined) input.step = String(config.step);
        fieldEl = input;
      }

      fieldEl.id = fieldId;
      fieldEl.name = fieldId;
      if (config.required) {
        fieldEl.required = true;
      }

      const initialValue = inputValues?.[index] ?? config.defaultValue;
      if (initialValue !== undefined) {
        setFieldValue(fieldEl, initialValue);
      }

      formRow.appendChild(fieldEl);
      modalContent.appendChild(formRow);
      inputElements.push(fieldEl);
    });

    const buttonRow = makeElement("div", null, "button-row", null);

    const closeModal = () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("noScroll");
      if (document.body.contains(modalRoot)) {
        document.body.removeChild(modalRoot);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !modalRequired) {
        closeModal();
        resolve(null);
        return;
      }

      if (event.key === "Tab") {
        const focusableElements = modalContent.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const submitBtn = createButton(buttonText, "button", "submit-btn", "");
    submitBtn.onclick = function () {
      for (const field of inputElements) {
        if (field instanceof HTMLInputElement && field.type === "checkbox") {
          if (field.required && !field.checked) {
            field.reportValidity?.();
            field.focus();
            return;
          }
          continue;
        }

        const value = getFieldValue(field);
        if (field.required && !value.trim()) {
          field.reportValidity?.();
          field.focus();
          return;
        }

        if ("checkValidity" in field && !field.checkValidity()) {
          field.reportValidity?.();
          field.focus();
          return;
        }
      }

      const results = inputElements.map(getFieldValue);
      closeModal();
      resolve(results);
    };

    if (!modalRequired) {
      const cancelButton = createButton("Cancel", "button", "cancel-btn", "", "close");
      cancelButton.onclick = function () {
        closeModal();
        resolve(null);
      };
      buttonRow.appendChild(cancelButton);
    }
    buttonRow.appendChild(submitBtn);
    modalContent.appendChild(buttonRow);
    modalOverlay.appendChild(modalContent);
    modalRoot.appendChild(modalOverlay);

    modalRoot.style.display = "flex";
    document.body.classList.add("noScroll");
    document.body.appendChild(modalRoot);

    if (inputElements.length > 0) {
      inputElements[0].focus();
    } else {
      submitBtn.focus();
    }
  });
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function resolveAssetUrl(baseUrl: string, path?: string): string {
  if (!path) return "";
  const trimmed = path.trim();
  if (/^file:\/\//i.test(trimmed)) {
    console.warn("Blocked local file:// asset path in blog post:", trimmed);
    return "";
  }
  return `${baseUrl}${trimmed}`;
}