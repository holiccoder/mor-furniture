function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      "summary, a[href], button:enabled, [tabindex]:not([tabindex^='-']), [draggable], area, input:not([type=hidden]):enabled, select:enabled, textarea:enabled, object, iframe"
    )
  );
}

function getCookie(name) {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
  }
  return null;
}

function setCookie(name, value, days = 365) {
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = "expires=" + date.toUTCString();
  document.cookie = name + "=" + encodeURIComponent(value) + ";" + expires + ";path=/";
}

class SectionId {
  static #separator = "__";

  // for a qualified section id (e.g. 'template--22224696705326__main'), return just the section id (e.g. 'template--22224696705326')
  static parseId(qualifiedSectionId) {
    return qualifiedSectionId.split(SectionId.#separator)[0];
  }

  // for a qualified section id (e.g. 'template--22224696705326__main'), return just the section name (e.g. 'main')
  static parseSectionName(qualifiedSectionId) {
    return qualifiedSectionId.split(SectionId.#separator)[1];
  }

  // for a section id (e.g. 'template--22224696705326') and a section name (e.g. 'recommended-products'), return a qualified section id (e.g. 'template--22224696705326__recommended-products')
  static getIdForSection(sectionId, sectionName) {
    return `${sectionId}${SectionId.#separator}${sectionName}`;
  }
}

class HTMLUpdateUtility {
  /**
   * Used to swap an HTML node with a new node.
   * The new node is inserted as a previous sibling to the old node, the old node is hidden, and then the old node is removed.
   *
   * The function currently uses a double buffer approach, but this should be replaced by a view transition once it is more widely supported https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API
   */
  static viewTransition(
    oldNode,
    newContent,
    preProcessCallbacks = [],
    postProcessCallbacks = []
  ) {
    preProcessCallbacks?.forEach((callback) => callback(newContent));

    const newNodeWrapper = document.createElement("div");
    HTMLUpdateUtility.setInnerHTML(newNodeWrapper, newContent.outerHTML);
    const newNode = newNodeWrapper.firstChild;

    // dedupe IDs
    const uniqueKey = Date.now();
    oldNode.querySelectorAll("[id], [form]").forEach((element) => {
      element.id && (element.id = `${element.id}-${uniqueKey}`);
      element.form &&
        element.setAttribute(
          "form",
          `${element.form.getAttribute("id")}-${uniqueKey}`
        );
    });

    oldNode.parentNode.insertBefore(newNode, oldNode);
    oldNode.style.display = "none";

    postProcessCallbacks?.forEach((callback) => callback(newNode));

    setTimeout(() => oldNode.remove(), 500);
  }

  // Sets inner HTML and reinjects the script tags to allow execution. By default, scripts are disabled when using element.innerHTML.
  static setInnerHTML(element, html) {
    element.innerHTML = html;
    element.querySelectorAll("script").forEach((oldScriptTag) => {
      const newScriptTag = document.createElement("script");
      Array.from(oldScriptTag.attributes).forEach((attribute) => {
        newScriptTag.setAttribute(attribute.name, attribute.value);
      });
      newScriptTag.appendChild(document.createTextNode(oldScriptTag.innerHTML));
      oldScriptTag.parentNode.replaceChild(newScriptTag, oldScriptTag);
    });
  }
}

document.querySelectorAll('[id^="Details-"] summary').forEach((summary) => {
  summary.setAttribute("role", "button");
  summary.setAttribute(
    "aria-expanded",
    summary.parentNode.hasAttribute("open")
  );

  if (summary.nextElementSibling.getAttribute("id")) {
    summary.setAttribute("aria-controls", summary.nextElementSibling.id);
  }

  summary.addEventListener("click", (event) => {
    event.currentTarget.setAttribute(
      "aria-expanded",
      !event.currentTarget.closest("details").hasAttribute("open")
    );
  });

  if (summary.closest("header-drawer, menu-drawer")) return;
  summary.parentElement.addEventListener("keyup", onKeyUpEscape);
});

const trapFocusHandlers = {};

function trapFocus(container, elementToFocus = container) {
  var elements = getFocusableElements(container);
  var first = elements[0];
  var last = elements[elements.length - 1];

  removeTrapFocus();

  trapFocusHandlers.focusin = (event) => {
    if (
      event.target !== container &&
      event.target !== last &&
      event.target !== first
    )
      return;

    document.addEventListener("keydown", trapFocusHandlers.keydown);
  };

  trapFocusHandlers.focusout = function () {
    document.removeEventListener("keydown", trapFocusHandlers.keydown);
  };

  trapFocusHandlers.keydown = function (event) {
    if (event.code.toUpperCase() !== "TAB") return; // If not TAB key
    // On the last focusable element and tab forward, focus the first element.
    if (event.target === last && !event.shiftKey) {
      event.preventDefault();
      first.focus();
    }

    //  On the first focusable element and tab backward, focus the last element.
    if (
      (event.target === container || event.target === first) &&
      event.shiftKey
    ) {
      event.preventDefault();
      last.focus();
    }
  };

  document.addEventListener("focusout", trapFocusHandlers.focusout);
  document.addEventListener("focusin", trapFocusHandlers.focusin);

  elementToFocus.focus();

  if (
    elementToFocus.tagName === "INPUT" &&
    ["search", "text", "email", "url"].includes(elementToFocus.type) &&
    elementToFocus.value
  ) {
    elementToFocus.setSelectionRange(0, elementToFocus.value.length);
  }
}

// Here run the querySelector to figure out if the browser supports :focus-visible or not and run code based on it.
try {
  document.querySelector(":focus-visible");
} catch (e) {
  focusVisiblePolyfill();
}

function focusVisiblePolyfill() {
  const navKeys = [
    "ARROWUP",
    "ARROWDOWN",
    "ARROWLEFT",
    "ARROWRIGHT",
    "TAB",
    "ENTER",
    "SPACE",
    "ESCAPE",
    "HOME",
    "END",
    "PAGEUP",
    "PAGEDOWN",
  ];
  let currentFocusedElement = null;
  let mouseClick = null;

  window.addEventListener("keydown", (event) => {
    if (navKeys.includes(event.code.toUpperCase())) {
      mouseClick = false;
    }
  });

  window.addEventListener("mousedown", (event) => {
    mouseClick = true;
  });

  window.addEventListener(
    "focus",
    () => {
      if (currentFocusedElement)
        currentFocusedElement.classList.remove("focused");

      if (mouseClick) return;

      currentFocusedElement = document.activeElement;
      currentFocusedElement.classList.add("focused");
    },
    true
  );
}

function pauseAllMedia() {
  document.querySelectorAll(".js-youtube").forEach((video) => {
    video.contentWindow.postMessage(
      '{"event":"command","func":"' + "pauseVideo" + '","args":""}',
      "*"
    );
  });
  document.querySelectorAll(".js-vimeo").forEach((video) => {
    video.contentWindow.postMessage('{"method":"pause"}', "*");
  });
  document.querySelectorAll("video").forEach((video) => video.pause());
  document.querySelectorAll("product-model").forEach((model) => {
    if (model.modelViewerUI) model.modelViewerUI.pause();
  });
}

function removeTrapFocus(elementToFocus = null) {
  document.removeEventListener("focusin", trapFocusHandlers.focusin);
  document.removeEventListener("focusout", trapFocusHandlers.focusout);
  document.removeEventListener("keydown", trapFocusHandlers.keydown);

  if (elementToFocus) elementToFocus.focus();
}

function onKeyUpEscape(event) {
  if (event.code.toUpperCase() !== "ESCAPE") return;

  const openDetailsElement = event.target.closest("details[open]");
  if (!openDetailsElement) return;

  const summaryElement = openDetailsElement.querySelector("summary");
  openDetailsElement.removeAttribute("open");
  summaryElement.setAttribute("aria-expanded", false);
  summaryElement.focus();
}

class QuantityInput extends HTMLElement {
  constructor() {
    super();
    this.input = this.querySelector("input") || this.querySelector("select");
    if (!this.input) return;
    this.changeEvent = new Event("change", { bubbles: true });
    this.input.addEventListener("change", this.onInputChange.bind(this));
    this.querySelectorAll("button").forEach((button) =>
      button.addEventListener("click", this.onButtonClick.bind(this))
    );
  }

  quantityUpdateUnsubscriber = undefined;

  connectedCallback() {
    this.validateQtyRules();
    this.quantityUpdateUnsubscriber = subscribe(
      PUB_SUB_EVENTS.quantityUpdate,
      this.validateQtyRules.bind(this)
    );
  }

  disconnectedCallback() {
    if (this.quantityUpdateUnsubscriber) {
      this.quantityUpdateUnsubscriber();
    }
  }

  onInputChange(event) {
    this.validateQtyRules();
  }

  onButtonClick(event) {
    event.preventDefault();
    const previousValue = this.input.value;

    if (event.target.name === "plus") {
      if (
        parseInt(this.input.dataset.min) > parseInt(this.input.step) &&
        this.input.value == 0
      ) {
        this.input.value = this.input.dataset.min;
      } else {
        this.input.stepUp();
      }
    } else {
      this.input.stepDown();
    }

    if (previousValue !== this.input.value)
      this.input.dispatchEvent(this.changeEvent);

    if (
      this.input.dataset.min === previousValue &&
      event.target.name === "minus"
    ) {
      this.input.value = parseInt(this.input.min);
    }
  }

  validateQtyRules() {
    const value = parseInt(this.input.value);
    if (this.input.min) {
      const buttonMinus = this.querySelector(".quantity__button[name='minus']");
      buttonMinus.classList.toggle(
        "disabled",
        parseInt(value) <= parseInt(this.input.min)
      );
    }
    if (this.input.max) {
      const max = parseInt(this.input.max);
      const buttonPlus = this.querySelector(".quantity__button[name='plus']");
      buttonPlus.classList.toggle("disabled", value >= max);
    }
  }
}

customElements.define("quantity-input", QuantityInput);

function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

function throttle(fn, delay) {
  let lastCall = 0;
  return function (...args) {
    const now = new Date().getTime();
    if (now - lastCall < delay) {
      return;
    }
    lastCall = now;
    return fn(...args);
  };
}

function fetchConfig(type = "json") {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: `application/${type}`,
    },
  };
}

/*
 * Shopify Common JS
 *
 */
if (typeof window.Shopify == "undefined") {
  window.Shopify = {};
}

Shopify.bind = function (fn, scope) {
  return function () {
    return fn.apply(scope, arguments);
  };
};

Shopify.setSelectorByValue = function (selector, value) {
  for (var i = 0, count = selector.options.length; i < count; i++) {
    var option = selector.options[i];
    if (value == option.value || value == option.innerHTML) {
      selector.selectedIndex = i;
      return i;
    }
  }
};

Shopify.addListener = function (target, eventName, callback) {
  target.addEventListener
    ? target.addEventListener(eventName, callback, false)
    : target.attachEvent("on" + eventName, callback);
};

Shopify.postLink = function (path, options) {
  options = options || {};
  var method = options["method"] || "post";
  var params = options["parameters"] || {};

  var form = document.createElement("form");
  form.setAttribute("method", method);
  form.setAttribute("action", path);

  for (var key in params) {
    var hiddenField = document.createElement("input");
    hiddenField.setAttribute("type", "hidden");
    hiddenField.setAttribute("name", key);
    hiddenField.setAttribute("value", params[key]);
    form.appendChild(hiddenField);
  }
  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
};

Shopify.CountryProvinceSelector = function (
  country_domid,
  province_domid,
  options
) {
  this.countryEl = document.getElementById(country_domid);
  this.provinceEl = document.getElementById(province_domid);
  this.provinceContainer = document.getElementById(
    options["hideElement"] || province_domid
  );

  Shopify.addListener(
    this.countryEl,
    "change",
    Shopify.bind(this.countryHandler, this)
  );

  this.initCountry();
  this.initProvince();
};

Shopify.CountryProvinceSelector.prototype = {
  initCountry: function () {
    var value = this.countryEl.getAttribute("data-default");
    Shopify.setSelectorByValue(this.countryEl, value);
    this.countryHandler();
  },

  initProvince: function () {
    var value = this.provinceEl.getAttribute("data-default");
    if (value && this.provinceEl.options.length > 0) {
      Shopify.setSelectorByValue(this.provinceEl, value);
    }
  },

  countryHandler: function (e) {
    var opt = this.countryEl.options[this.countryEl.selectedIndex];
    var raw = opt.getAttribute("data-provinces");
    var provinces = JSON.parse(raw);

    this.clearOptions(this.provinceEl);
    if (provinces && provinces.length == 0) {
      this.provinceContainer.style.display = "none";
    } else {
      for (var i = 0; i < provinces.length; i++) {
        var opt = document.createElement("option");
        opt.value = provinces[i][0];
        opt.innerHTML = provinces[i][1];
        this.provinceEl.appendChild(opt);
      }

      this.provinceContainer.style.display = "";
    }
  },

  clearOptions: function (selector) {
    while (selector.firstChild) {
      selector.removeChild(selector.firstChild);
    }
  },

  setOptions: function (selector, values) {
    for (var i = 0, count = values.length; i < values.length; i++) {
      var opt = document.createElement("option");
      opt.value = values[i];
      opt.innerHTML = values[i];
      selector.appendChild(opt);
    }
  },
};

class MenuDrawer extends HTMLElement {
  constructor() {
    super();

    this.mainDetailsToggle = this.querySelector("details");
    this.headerHideFilter = this.querySelector(".header-hide-filter");
    if (this.headerHideFilter) {
      this.headerHideFilter.addEventListener("click", this.closeMenuDrawer.bind(this));
    }
    this.addEventListener("keyup", this.onKeyUp.bind(this));
    this.addEventListener("focusout", this.onFocusOut.bind(this));
    this.bindEvents();
  }

  bindEvents() {
    this.querySelectorAll("summary").forEach((summary) =>
      summary.addEventListener("click", this.onSummaryClick.bind(this))
    );
    this.querySelectorAll(
      "button:not(.localization-selector):not(.country-selector__close-button):not(.country-filter__reset-button)"
    ).forEach((button) =>
      button.addEventListener("click", this.onCloseButtonClick.bind(this))
    );
  }

  onKeyUp(event) {
    if (event.code.toUpperCase() !== "ESCAPE") return;

    const openDetailsElement = event.target.closest("details[open]");
    if (!openDetailsElement) return;

    openDetailsElement === this.mainDetailsToggle
      ? this.closeMenuDrawer(
        event,
        this.mainDetailsToggle.querySelector("summary")
      )
      : this.closeSubmenu(openDetailsElement);
  }

  onSummaryClick(event) {
    const summaryElement = event.currentTarget;
    const detailsElement = summaryElement.parentNode;
    const parentMenuElement = detailsElement.closest(".has-submenu");
    const isOpen = detailsElement.hasAttribute("open");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function addTrapFocus() {
      trapFocus(
        summaryElement.nextElementSibling,
        detailsElement.querySelector("button")
      );
      summaryElement.nextElementSibling.removeEventListener(
        "transitionend",
        addTrapFocus
      );
    }

    if (detailsElement === this.mainDetailsToggle) {
      if (isOpen) event.preventDefault();
      isOpen
        ? this.closeMenuDrawer(event, summaryElement)
        : this.openMenuDrawer(summaryElement);

      if (window.matchMedia("(max-width: 990px)")) {
        document.documentElement.style.setProperty(
          "--viewport-height",
          `${window.innerHeight}px`
        );
      }
    } else {
      setTimeout(() => {
        detailsElement.classList.add("menu-opening");
        summaryElement.setAttribute("aria-expanded", true);
        parentMenuElement && parentMenuElement.classList.add("submenu-open");
        !reducedMotion || reducedMotion.matches
          ? addTrapFocus()
          : summaryElement.nextElementSibling.addEventListener(
            "transitionend",
            addTrapFocus
          );
      }, 100);
    }
  }

  openMenuDrawer(summaryElement) {
    setTimeout(() => {
      this.mainDetailsToggle.classList.add("menu-opening");
    });
    summaryElement.setAttribute("aria-expanded", true);
    trapFocus(this.mainDetailsToggle, summaryElement);
    document.body.classList.add(`overflow-hidden-${this.dataset.breakpoint}`);
  }

  closeMenuDrawer(event, elementToFocus = false) {
    if (event === undefined) return;

    this.mainDetailsToggle.classList.remove("menu-opening");
    this.mainDetailsToggle.querySelectorAll("details").forEach((details) => {
      details.removeAttribute("open");
      details.classList.remove("menu-opening");
    });
    this.mainDetailsToggle
      .querySelectorAll(".submenu-open")
      .forEach((submenu) => {
        submenu.classList.remove("submenu-open");
      });
    document.body.classList.remove(
      `overflow-hidden-${this.dataset.breakpoint}`
    );
    removeTrapFocus(elementToFocus);
    this.closeAnimation(this.mainDetailsToggle);

    if (event instanceof KeyboardEvent)
      elementToFocus?.setAttribute("aria-expanded", false);
  }

  onFocusOut() {
    setTimeout(() => {
      if (
        this.mainDetailsToggle.hasAttribute("open") &&
        !this.mainDetailsToggle.contains(document.activeElement)
      )
        this.closeMenuDrawer();
    });
  }

  onCloseButtonClick(event) {
    const detailsElement = event.currentTarget.closest("details");
    this.closeSubmenu(detailsElement);
  }

  closeSubmenu(detailsElement) {
    const parentMenuElement = detailsElement.closest(".submenu-open");
    parentMenuElement && parentMenuElement.classList.remove("submenu-open");
    detailsElement.classList.remove("menu-opening");
    detailsElement
      .querySelector("summary")
      .setAttribute("aria-expanded", false);
    removeTrapFocus(detailsElement.querySelector("summary"));
    this.closeAnimation(detailsElement);
  }

  closeAnimation(detailsElement) {
    let animationStart;

    const handleAnimation = (time) => {
      if (animationStart === undefined) {
        animationStart = time;
      }

      const elapsedTime = time - animationStart;

      if (elapsedTime < 400) {
        window.requestAnimationFrame(handleAnimation);
      } else {
        detailsElement.removeAttribute("open");
        if (detailsElement.closest("details[open]")) {
          trapFocus(
            detailsElement.closest("details[open]"),
            detailsElement.querySelector("summary")
          );
        }
      }
    };

    window.requestAnimationFrame(handleAnimation);
  }
}

customElements.define("menu-drawer", MenuDrawer);

class MenuDrawer1 extends HTMLElement {
  constructor() {
    super();

    this.mainDetailsToggle = this.querySelector("details");
    this.addEventListener("keyup", this.onKeyUp.bind(this));
    this.addEventListener("focusout", this.onFocusOut.bind(this));
    this.bindEvents();
  }
  bindEvents() {
    this.querySelectorAll("summary").forEach((summary) =>
      summary.addEventListener("click", this.onSummaryClick.bind(this))
    );
    this.querySelectorAll(
      "button:not(.localization-selector):not(.country-selector__close-button):not(.country-filter__reset-button)"
    ).forEach((button) =>
      button.addEventListener("click", this.onCloseButtonClick.bind(this))
    );
  }

  onKeyUp(event) {
    if (event.code.toUpperCase() !== "ESCAPE") return;

    const openDetailsElement = event.target.closest("details[open]");
    if (!openDetailsElement) return;

    openDetailsElement === this.mainDetailsToggle
      ? this.closeMenuDrawer(
        event,
        this.mainDetailsToggle.querySelector("summary")
      )
      : this.closeSubmenu(openDetailsElement);
  }

  onSummaryClick(event) {
    const summaryElement = event.currentTarget;
    const detailsElement = summaryElement.parentNode;
    const parentMenuElement = detailsElement.closest(".has-submenu");
    const isOpen = detailsElement.hasAttribute("open");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function addTrapFocus() {
      trapFocus(
        summaryElement.nextElementSibling,
        detailsElement.querySelector("button")
      );
      summaryElement.nextElementSibling.removeEventListener(
        "transitionend",
        addTrapFocus
      );
    }

    if (detailsElement === this.mainDetailsToggle) {
      if (isOpen) event.preventDefault();
      isOpen
        ? this.closeMenuDrawer(event, summaryElement)
        : this.openMenuDrawer(summaryElement);

      if (window.matchMedia("(max-width: 990px)")) {
        document.documentElement.style.setProperty(
          "--viewport-height",
          `${window.innerHeight}px`
        );
      }
    } else {
      setTimeout(() => {
        detailsElement.classList.add("menu-opening");
        summaryElement.setAttribute("aria-expanded", true);
        parentMenuElement && parentMenuElement.classList.add("submenu-open");
        !reducedMotion || reducedMotion.matches
          ? addTrapFocus()
          : summaryElement.nextElementSibling.addEventListener(
            "transitionend",
            addTrapFocus
          );
      }, 100);
    }
  }

  openMenuDrawer(summaryElement) {
    setTimeout(() => {
      this.mainDetailsToggle.classList.add("menu-opening");
    });
    summaryElement.setAttribute("aria-expanded", true);
    trapFocus(this.mainDetailsToggle, summaryElement);
    document.body.classList.add(`overflow-hidden-${this.dataset.breakpoint}`);
  }

  closeMenuDrawer(event, elementToFocus = false) {
    if (event === undefined) return;

    this.mainDetailsToggle.classList.remove("menu-opening");
    this.mainDetailsToggle.querySelectorAll("details").forEach((details) => {
      details.removeAttribute("open");
      details.classList.remove("menu-opening");
    });
    this.mainDetailsToggle
      .querySelectorAll(".submenu-open")
      .forEach((submenu) => {
        submenu.classList.remove("submenu-open");
      });
    document.body.classList.remove(
      `overflow-hidden-${this.dataset.breakpoint}`
    );
    removeTrapFocus(elementToFocus);
    this.closeAnimation(this.mainDetailsToggle);

    if (event instanceof KeyboardEvent)
      elementToFocus?.setAttribute("aria-expanded", false);
  }

  onFocusOut() {
    setTimeout(() => {
      if (
        this.mainDetailsToggle.hasAttribute("open") &&
        !this.mainDetailsToggle.contains(document.activeElement)
      )
        this.closeMenuDrawer();
    });
  }

  onCloseButtonClick(event) {
    const detailsElement = event.currentTarget.closest("details");
    this.closeSubmenu(detailsElement);
  }

  closeSubmenu(detailsElement) {
    const parentMenuElement = detailsElement.closest(".submenu-open");
    parentMenuElement && parentMenuElement.classList.remove("submenu-open");
    detailsElement.classList.remove("menu-opening");
    detailsElement
      .querySelector("summary")
      .setAttribute("aria-expanded", false);
    removeTrapFocus(detailsElement.querySelector("summary"));
    this.closeAnimation(detailsElement);
  }

  closeAnimation(detailsElement) {
    let animationStart;

    const handleAnimation = (time) => {
      if (animationStart === undefined) {
        animationStart = time;
      }

      const elapsedTime = time - animationStart;

      if (elapsedTime < 400) {
        window.requestAnimationFrame(handleAnimation);
      } else {
        detailsElement.removeAttribute("open");
        if (detailsElement.closest("details[open]")) {
          trapFocus(
            detailsElement.closest("details[open]"),
            detailsElement.querySelector("summary")
          );
        }
      }
    };

    window.requestAnimationFrame(handleAnimation);
  }
}

customElements.define("menu-drawer1", MenuDrawer1);
class HeaderDrawer extends MenuDrawer {
  constructor() {
    super();
  }

  openMenuDrawer(summaryElement) {
    this.header = this.header || document.querySelector(".section-header");
    this.borderOffset =
      this.borderOffset ||
        this.closest(".header-wrapper").classList.contains(
          "header-wrapper--border-bottom"
        )
        ? 1
        : 0;
    document.documentElement.style.setProperty(
      "--header-bottom-position",
      `${parseInt(
        this.header.getBoundingClientRect().bottom - this.borderOffset
      )}px`
    );
    this.header.classList.add("menu-open");

    setTimeout(() => {
      this.mainDetailsToggle.classList.add("menu-opening");
    });

    summaryElement.setAttribute("aria-expanded", true);
    window.addEventListener("resize", this.onResize);
    trapFocus(this.mainDetailsToggle, summaryElement);
    document.body.classList.add(`overflow-hidden-${this.dataset.breakpoint}`);
  }

  closeMenuDrawer(event, elementToFocus) {
    if (!elementToFocus) return;
    super.closeMenuDrawer(event, elementToFocus);
    this.header.classList.remove("menu-open");
    window.removeEventListener("resize", this.onResize);
  }

  onResize = () => {
    this.header &&
      document.documentElement.style.setProperty(
        "--header-bottom-position",
        `${parseInt(
          this.header.getBoundingClientRect().bottom - this.borderOffset
        )}px`
      );
    document.documentElement.style.setProperty(
      "--viewport-height",
      `${window.innerHeight}px`
    );
  };
}

customElements.define("header-drawer", HeaderDrawer);

class ModalDialog extends HTMLElement {
  constructor() {
    super();
    this.querySelector('[id^="ModalClose-"]').addEventListener(
      "click",
      this.hide.bind(this, false)
    );
    this.addEventListener("keyup", (event) => {
      if (event.code.toUpperCase() === "ESCAPE") this.hide();
    });
    if (this.classList.contains("media-modal")) {
      this.addEventListener("pointerup", (event) => {
        if (
          event.pointerType === "mouse" &&
          !event.target.closest("deferred-media, product-model")
        )
          this.hide();
      });
    } else {
      this.addEventListener("click", (event) => {
        if (event.target === this) this.hide();
      });
    }
  }

  connectedCallback() {
    if (this.moved) return;
    this.moved = true;
    this.dataset.section = this.closest(".shopify-section").id.replace(
      "shopify-section-",
      ""
    );
    document.body.appendChild(this);
  }

  show(opener) {
    this.openedBy = opener;
    const popup = this.querySelector(".template-popup");
    document.body.classList.add("overflow-hidden");
    this.setAttribute("open", "");
    if (popup) popup.loadContent();
    trapFocus(this, this.querySelector('[role="dialog"]'));
    window.pauseAllMedia();
  }

  hide() {
    document.body.classList.remove("overflow-hidden");
    document.body.dispatchEvent(new CustomEvent("modalClosed"));
    this.removeAttribute("open");
    removeTrapFocus(this.openedBy);
    window.pauseAllMedia();
  }
}
customElements.define("modal-dialog", ModalDialog);

class BulkModal extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    const handleIntersection = (entries, observer) => {
      if (!entries[0].isIntersecting) return;
      observer.unobserve(this);
      if (this.innerHTML.trim() === "") {
        const productUrl = this.dataset.url.split("?")[0];
        fetch(`${productUrl}?section_id=bulk-quick-order-list`)
          .then((response) => response.text())
          .then((responseText) => {
            const html = new DOMParser().parseFromString(
              responseText,
              "text/html"
            );
            const sourceQty = html.querySelector(
              ".quick-order-list-container"
            ).parentNode;
            this.innerHTML = sourceQty.innerHTML;
          })
          .catch((e) => {
            console.error(e);
          });
      }
    };

    new IntersectionObserver(handleIntersection.bind(this)).observe(
      document.querySelector(
        `#QuickBulk-${this.dataset.productId}-${this.dataset.sectionId}`
      )
    );
  }
}

customElements.define("bulk-modal", BulkModal);

class ModalOpener extends HTMLElement {
  constructor() {
    super();

    const button = this.querySelector("button");

    if (!button) return;
    button.addEventListener("click", () => {
      const modal = document.querySelector(this.getAttribute("data-modal"));
      if (modal) modal.show(button);
    });
  }
}
customElements.define("modal-opener", ModalOpener);

class DeferredMedia extends HTMLElement {
  constructor() {
    super();
    const poster = this.querySelector('[id^="Deferred-Poster-"]');
    if (!poster) return;
    poster.addEventListener("click", this.loadContent.bind(this));

    if (this.getAttribute("autoplay") === "true") {
      this.loadContent(false);
    }
  }

  loadContent(focus = true) {
    // window.pauseAllMedia();
    if (!this.getAttribute("loaded")) {
      const content = document.createElement("div");
      content.appendChild(
        this.querySelector("template").content.firstElementChild.cloneNode(true)
      );

      this.setAttribute("loaded", true);
      const deferredElement = this.appendChild(
        content.querySelector("video, model-viewer, iframe")
      );
      if (focus) deferredElement.focus();
      if (
        deferredElement.nodeName == "VIDEO" &&
        deferredElement.getAttribute("autoplay")
      ) {
        // force autoplay for safari
        deferredElement.play();
      }

      // Workaround for safari iframe bug
      const formerStyle = deferredElement.getAttribute("style");
      deferredElement.setAttribute("style", "display: block;");
      window.setTimeout(() => {
        deferredElement.setAttribute("style", formerStyle);
      }, 0);
    }
  }
}

customElements.define("deferred-media", DeferredMedia);

class SliderComponent extends HTMLElement {
  constructor() {
    super();
    this.slider = this.querySelector('[id^="Slider-"]');
    this.sliderItems = this.querySelectorAll('[id^="Slide-"]');
    this.enableSliderLooping = false;
    this.currentPageElement = this.querySelector(".slider-counter--current");
    this.pageTotalElement = this.querySelector(".slider-counter--total");
    this.prevButton = this.querySelector('button[name="previous"]');
    this.nextButton = this.querySelector('button[name="next"]');

    if (!this.slider || !this.nextButton) return;

    this.initPages();
    const resizeObserver = new ResizeObserver((entries) => this.initPages());
    resizeObserver.observe(this.slider);

    this.slider.addEventListener("scroll", this.update.bind(this));
    this.prevButton.addEventListener("click", this.onButtonClick.bind(this));
    this.nextButton.addEventListener("click", this.onButtonClick.bind(this));
  }

  initPages() {
    this.sliderItemsToShow = Array.from(this.sliderItems).filter(
      (element) => element.clientWidth > 0
    );
    if (this.sliderItemsToShow.length < 2) return;
    this.sliderItemOffset =
      this.sliderItemsToShow[1].offsetLeft -
      this.sliderItemsToShow[0].offsetLeft;
    this.slidesPerPage = Math.floor(
      (this.slider.clientWidth - this.sliderItemsToShow[0].offsetLeft) /
      this.sliderItemOffset
    );
    this.totalPages = this.sliderItemsToShow.length - this.slidesPerPage + 1;
    this.update();
  }

  resetPages() {
    this.sliderItems = this.querySelectorAll('[id^="Slide-"]');
    this.initPages();
  }

  update() {
    // Temporarily prevents unneeded updates resulting from variant changes
    // This should be refactored as part of https://github.com/Shopify/dawn/issues/2057
    if (!this.slider || !this.nextButton) return;

    const previousPage = this.currentPage;
    this.currentPage =
      Math.round(this.slider.scrollLeft / this.sliderItemOffset) + 1;

    if (this.currentPageElement && this.pageTotalElement) {
      this.currentPageElement.textContent = this.currentPage;
      this.pageTotalElement.textContent = this.totalPages;
    }

    if (this.currentPage != previousPage) {
      this.dispatchEvent(
        new CustomEvent("slideChanged", {
          detail: {
            currentPage: this.currentPage,
            currentElement: this.sliderItemsToShow[this.currentPage - 1],
          },
        })
      );
    }

    if (this.enableSliderLooping) return;

    if (
      this.isSlideVisible(this.sliderItemsToShow[0]) &&
      this.slider.scrollLeft === 0
    ) {
      this.prevButton.setAttribute("disabled", "disabled");
    } else {
      this.prevButton.removeAttribute("disabled");
    }

    if (
      this.isSlideVisible(
        this.sliderItemsToShow[this.sliderItemsToShow.length - 1]
      )
    ) {
      this.nextButton.setAttribute("disabled", "disabled");
    } else {
      this.nextButton.removeAttribute("disabled");
    }
  }

  isSlideVisible(element, offset = 0) {
    if (!element) {
      console.warn("Element is not defined in isSlideVisible");
      return false;
    }
    const lastVisibleSlide =
      this.slider.clientWidth + this.slider.scrollLeft - offset;
    return (
      element.offsetLeft + element.clientWidth <= lastVisibleSlide &&
      element.offsetLeft >= this.slider.scrollLeft
    );
  }

  onButtonClick(event) {
    event.preventDefault();
    const step = event.currentTarget.dataset.step || 1;
    this.slideScrollPosition =
      event.currentTarget.name === "next"
        ? this.slider.scrollLeft + step * this.sliderItemOffset
        : this.slider.scrollLeft - step * this.sliderItemOffset;
    this.setSlidePosition(this.slideScrollPosition);
  }

  setSlidePosition(position) {
    this.slider.scrollTo({
      left: position,
    });
  }
}

customElements.define("slider-component", SliderComponent);

class SlideshowComponent extends SliderComponent {
  constructor() {
    super();
    this.sliderControlWrapper = this.querySelector(".slider-buttons");
    this.enableSliderLooping = true;

    if (!this.sliderControlWrapper) return;

    this.sliderFirstItemNode = this.slider.querySelector(".slideshow__slide");
    if (this.sliderItemsToShow.length > 0) this.currentPage = 1;

    this.announcementBarSlider = this.querySelector(".announcement-bar-slider");
    // Value below should match --duration-announcement-bar CSS value
    this.announcerBarAnimationDelay = this.announcementBarSlider ? 250 : 0;

    this.sliderControlLinksArray = Array.from(
      this.sliderControlWrapper.querySelectorAll(".slider-counter__link")
    );
    this.sliderControlLinksArray.forEach((link) =>
      link.addEventListener("click", this.linkToSlide.bind(this))
    );
    this.slider.addEventListener("scroll", this.setSlideVisibility.bind(this));
    this.setSlideVisibility();

    if (this.announcementBarSlider) {
      this.announcementBarArrowButtonWasClicked = false;

      this.reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );
      this.reducedMotion.addEventListener("change", () => {
        if (this.slider.getAttribute("data-autoplay") === "true")
          this.setAutoPlay();
      });

      [this.prevButton, this.nextButton].forEach((button) => {
        button.addEventListener(
          "click",
          () => {
            this.announcementBarArrowButtonWasClicked = true;
          },
          { once: true }
        );
      });
    }

    if (this.slider.getAttribute("data-autoplay") === "true")
      this.setAutoPlay();
  }

  setAutoPlay() {
    this.autoplaySpeed = this.slider.dataset.speed * 1000;
    this.addEventListener("mouseover", this.focusInHandling.bind(this));
    this.addEventListener("mouseleave", this.focusOutHandling.bind(this));
    this.addEventListener("focusin", this.focusInHandling.bind(this));
    this.addEventListener("focusout", this.focusOutHandling.bind(this));

    if (this.querySelector(".slideshow__autoplay")) {
      this.sliderAutoplayButton = this.querySelector(".slideshow__autoplay");
      this.sliderAutoplayButton.addEventListener(
        "click",
        this.autoPlayToggle.bind(this)
      );
      this.autoplayButtonIsSetToPlay = true;
      this.play();
    } else {
      this.reducedMotion.matches || this.announcementBarArrowButtonWasClicked
        ? this.pause()
        : this.play();
    }
  }

  onButtonClick(event) {
    super.onButtonClick(event);
    this.wasClicked = true;

    const isFirstSlide = this.currentPage === 1;
    const isLastSlide = this.currentPage === this.sliderItemsToShow.length;

    if (!isFirstSlide && !isLastSlide) {
      this.applyAnimationToAnnouncementBar(event.currentTarget.name);
      return;
    }

    if (isFirstSlide && event.currentTarget.name === "previous") {
      this.slideScrollPosition =
        this.slider.scrollLeft +
        this.sliderFirstItemNode.clientWidth * this.sliderItemsToShow.length;
    } else if (isLastSlide && event.currentTarget.name === "next") {
      this.slideScrollPosition = 0;
    }

    this.setSlidePosition(this.slideScrollPosition);

    this.applyAnimationToAnnouncementBar(event.currentTarget.name);
  }

  setSlidePosition(position) {
    if (this.setPositionTimeout) clearTimeout(this.setPositionTimeout);
    this.setPositionTimeout = setTimeout(() => {
      this.slider.scrollTo({
        left: position,
      });
    }, this.announcerBarAnimationDelay);
  }

  update() {
    super.update();
    this.sliderControlButtons = this.querySelectorAll(".slider-counter__link");
    this.prevButton.removeAttribute("disabled");

    if (!this.sliderControlButtons.length) return;

    this.sliderControlButtons.forEach((link) => {
      link.classList.remove("slider-counter__link--active");
      link.removeAttribute("aria-current");
    });
    this.sliderControlButtons[this.currentPage - 1].classList.add(
      "slider-counter__link--active"
    );
    this.sliderControlButtons[this.currentPage - 1].setAttribute(
      "aria-current",
      true
    );
  }

  autoPlayToggle() {
    this.togglePlayButtonState(this.autoplayButtonIsSetToPlay);
    this.autoplayButtonIsSetToPlay ? this.pause() : this.play();
    this.autoplayButtonIsSetToPlay = !this.autoplayButtonIsSetToPlay;
  }

  focusOutHandling(event) {
    if (this.sliderAutoplayButton) {
      const focusedOnAutoplayButton =
        event.target === this.sliderAutoplayButton ||
        this.sliderAutoplayButton.contains(event.target);
      if (!this.autoplayButtonIsSetToPlay || focusedOnAutoplayButton) return;
      this.play();
    } else if (
      !this.reducedMotion.matches &&
      !this.announcementBarArrowButtonWasClicked
    ) {
      this.play();
    }
  }

  focusInHandling(event) {
    if (this.sliderAutoplayButton) {
      const focusedOnAutoplayButton =
        event.target === this.sliderAutoplayButton ||
        this.sliderAutoplayButton.contains(event.target);
      if (focusedOnAutoplayButton && this.autoplayButtonIsSetToPlay) {
        this.play();
      } else if (this.autoplayButtonIsSetToPlay) {
        this.pause();
      }
    } else if (this.announcementBarSlider.contains(event.target)) {
      this.pause();
    }
  }

  play() {
    this.slider.setAttribute("aria-live", "off");
    clearInterval(this.autoplay);
    this.autoplay = setInterval(
      this.autoRotateSlides.bind(this),
      this.autoplaySpeed
    );
  }

  pause() {
    this.slider.setAttribute("aria-live", "polite");
    clearInterval(this.autoplay);
  }

  togglePlayButtonState(pauseAutoplay) {
    if (pauseAutoplay) {
      this.sliderAutoplayButton.classList.add("slideshow__autoplay--paused");
      this.sliderAutoplayButton.setAttribute(
        "aria-label",
        window.accessibilityStrings.playSlideshow
      );
    } else {
      this.sliderAutoplayButton.classList.remove("slideshow__autoplay--paused");
      this.sliderAutoplayButton.setAttribute(
        "aria-label",
        window.accessibilityStrings.pauseSlideshow
      );
    }
  }

  autoRotateSlides() {
    const slideScrollPosition =
      this.currentPage === this.sliderItems.length
        ? 0
        : this.slider.scrollLeft + this.sliderItemOffset;

    this.setSlidePosition(slideScrollPosition);
    this.applyAnimationToAnnouncementBar();
  }

  setSlideVisibility(event) {
    this.sliderItemsToShow.forEach((item, index) => {
      const linkElements = item.querySelectorAll("a");
      if (index === this.currentPage - 1) {
        if (linkElements.length)
          linkElements.forEach((button) => {
            button.removeAttribute("tabindex");
          });
        item.setAttribute("aria-hidden", "false");
        item.removeAttribute("tabindex");
      } else {
        if (linkElements.length)
          linkElements.forEach((button) => {
            button.setAttribute("tabindex", "-1");
          });
        item.setAttribute("aria-hidden", "true");
        item.setAttribute("tabindex", "-1");
      }
    });
    this.wasClicked = false;
  }

  applyAnimationToAnnouncementBar(button = "next") {
    if (!this.announcementBarSlider) return;

    const itemsCount = this.sliderItems.length;
    const increment = button === "next" ? 1 : -1;

    const currentIndex = this.currentPage - 1;
    let nextIndex = (currentIndex + increment) % itemsCount;
    nextIndex = nextIndex === -1 ? itemsCount - 1 : nextIndex;

    const nextSlide = this.sliderItems[nextIndex];
    const currentSlide = this.sliderItems[currentIndex];

    const animationClassIn = "announcement-bar-slider--fade-in";
    const animationClassOut = "announcement-bar-slider--fade-out";

    const isFirstSlide = currentIndex === 0;
    const isLastSlide = currentIndex === itemsCount - 1;

    const shouldMoveNext =
      (button === "next" && !isLastSlide) ||
      (button === "previous" && isFirstSlide);
    const direction = shouldMoveNext ? "next" : "previous";

    currentSlide.classList.add(`${animationClassOut}-${direction}`);
    nextSlide.classList.add(`${animationClassIn}-${direction}`);

    setTimeout(() => {
      currentSlide.classList.remove(`${animationClassOut}-${direction}`);
      nextSlide.classList.remove(`${animationClassIn}-${direction}`);
    }, this.announcerBarAnimationDelay * 2);
  }

  linkToSlide(event) {
    event.preventDefault();
    const slideScrollPosition =
      this.slider.scrollLeft +
      this.sliderFirstItemNode.clientWidth *
      (this.sliderControlLinksArray.indexOf(event.currentTarget) +
        1 -
        this.currentPage);
    this.slider.scrollTo({
      left: slideScrollPosition,
    });
  }
}

customElements.define("slideshow-component", SlideshowComponent);

class VariantSelects extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.addEventListener("change", (event) => {
      const target = this.getInputForEventTarget(event.target);
      this.updateSelectionMetadata(event);

      publish(PUB_SUB_EVENTS.optionValueSelectionChange, {
        data: {
          event,
          target,
          selectedOptionValues: this.selectedOptionValues,
        },
      });
    });
  }

  updateSelectionMetadata({ target }) {
    const { value, tagName } = target;

    if (tagName === "SELECT" && target.selectedOptions.length) {
      Array.from(target.options)
        .find((option) => option.getAttribute("selected"))
        .removeAttribute("selected");
      target.selectedOptions[0].setAttribute("selected", "selected");

      const swatchValue = target.selectedOptions[0].dataset.optionSwatchValue;
      const selectedDropdownSwatchValue = target
        .closest(".product-form__input")
        .querySelector("[data-selected-value] > .swatch");
      if (!selectedDropdownSwatchValue) return;
      if (swatchValue) {
        selectedDropdownSwatchValue.style.setProperty(
          "--swatch--background",
          swatchValue
        );
        selectedDropdownSwatchValue.classList.remove("swatch--unavailable");
      } else {
        selectedDropdownSwatchValue.style.setProperty(
          "--swatch--background",
          "unset"
        );
        selectedDropdownSwatchValue.classList.add("swatch--unavailable");
      }

      selectedDropdownSwatchValue.style.setProperty(
        "--swatch-focal-point",
        target.selectedOptions[0].dataset.optionSwatchFocalPoint || "unset"
      );
    } else if (tagName === "INPUT" && target.type === "radio") {
      const selectedSwatchValue = target
        .closest(`.product-form__input`)
        .querySelector("[data-selected-value]");
      if (selectedSwatchValue) selectedSwatchValue.innerHTML = value;
    }
  }

  getInputForEventTarget(target) {
    return target.tagName === "SELECT" ? target.selectedOptions[0] : target;
  }

  get selectedOptionValues() {
    return Array.from(
      this.querySelectorAll("select option[selected], fieldset input:checked")
    ).map(({ dataset }) => dataset.optionValueId);
  }
}

customElements.define("variant-selects", VariantSelects);

class ProductRecommendations extends HTMLElement {
  observer = undefined;

  constructor() {
    super();
  }

  connectedCallback() {
    this.initializeRecommendations(this.dataset.productId);
  }

  initializeRecommendations(productId) {
    this.observer?.unobserve(this);
    this.observer = new IntersectionObserver(
      (entries, observer) => {
        if (!entries[0].isIntersecting) return;
        observer.unobserve(this);
        this.loadRecommendations(productId);
      },
      { rootMargin: "0px 0px 400px 0px" }
    );
    this.observer.observe(this);
  }

  loadRecommendations(productId) {
    fetch(
      `${this.dataset.url}&product_id=${productId}&section_id=${this.dataset.sectionId}`
    )
      .then((response) => response.text())
      .then((text) => {
        const html = document.createElement("div");
        html.innerHTML = text;
        const recommendations = html.querySelector("product-recommendations");

        if (recommendations?.innerHTML.trim().length) {
          this.innerHTML = recommendations.innerHTML;
        }

        if (
          !this.querySelector("slideshow-component") &&
          this.classList.contains("complementary-products")
        ) {
          this.remove();
        }

        if (html.querySelector(".grid__item")) {
          this.classList.add("product-recommendations--loaded");
        }
      })
      .catch((e) => {
        console.error(e);
      });
  }
}

customElements.define("product-recommendations", ProductRecommendations);

class AccountIcon extends HTMLElement {
  constructor() {
    super();

    this.icon = this.querySelector(".icon");
  }

  connectedCallback() {
    document.addEventListener(
      "storefront:signincompleted",
      this.handleStorefrontSignInCompleted.bind(this)
    );
  }

  handleStorefrontSignInCompleted(event) {
    if (event?.detail?.avatar) {
      this.icon?.replaceWith(event.detail.avatar.cloneNode());
    }
  }
}

customElements.define("account-icon", AccountIcon);

class BulkAdd extends HTMLElement {
  static ASYNC_REQUEST_DELAY = 250;

  constructor() {
    super();
    this.queue = [];
    this.setRequestStarted(false);
    this.ids = [];
  }

  startQueue(id, quantity) {
    this.queue.push({ id, quantity });

    const interval = setInterval(() => {
      if (this.queue.length > 0) {
        if (!this.requestStarted) {
          this.sendRequest(this.queue);
        }
      } else {
        clearInterval(interval);
      }
    }, BulkAdd.ASYNC_REQUEST_DELAY);
  }

  sendRequest(queue) {
    this.setRequestStarted(true);
    const items = {};

    queue.forEach((queueItem) => {
      items[parseInt(queueItem.id)] = queueItem.quantity;
    });
    this.queue = this.queue.filter(
      (queueElement) => !queue.includes(queueElement)
    );

    this.updateMultipleQty(items);
  }

  setRequestStarted(requestStarted) {
    this._requestStarted = requestStarted;
  }

  get requestStarted() {
    return this._requestStarted;
  }

  resetQuantityInput(id) {
    const input = this.querySelector(`#Quantity-${id}`);
    input.value = input.getAttribute("value");
    this.isEnterPressed = false;
  }

  setValidity(event, index, message) {
    event.target.setCustomValidity(message);
    event.target.reportValidity();
    this.resetQuantityInput(index);
    event.target.select();
  }

  validateQuantity(event) {
    const inputValue = parseInt(event.target.value);
    const index = event.target.dataset.index;

    if (inputValue < event.target.dataset.min) {
      this.setValidity(
        event,
        index,
        window.quickOrderListStrings.min_error.replace(
          "[min]",
          event.target.dataset.min
        )
      );
    } else if (inputValue > parseInt(event.target.max)) {
      this.setValidity(
        event,
        index,
        window.quickOrderListStrings.max_error.replace(
          "[max]",
          event.target.max
        )
      );
    } else if (inputValue % parseInt(event.target.step) != 0) {
      this.setValidity(
        event,
        index,
        window.quickOrderListStrings.step_error.replace(
          "[step]",
          event.target.step
        )
      );
    } else {
      event.target.setCustomValidity("");
      event.target.reportValidity();
      event.target.setAttribute("value", inputValue);
      this.startQueue(index, inputValue);
    }
  }

  getSectionInnerHTML(html, selector) {
    return new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector(selector).innerHTML;
  }
}

if (!customElements.get("bulk-add")) {
  customElements.define("bulk-add", BulkAdd);
}

class CartPerformance {
  static #metric_prefix = "cart-performance";

  static createStartingMarker(benchmarkName) {
    const metricName = `${CartPerformance.#metric_prefix}:${benchmarkName}`;
    return performance.mark(`${metricName}:start`);
  }

  static measureFromEvent(benchmarkName, event) {
    const metricName = `${CartPerformance.#metric_prefix}:${benchmarkName}`;
    const startMarker = performance.mark(`${metricName}:start`, {
      startTime: event.timeStamp,
    });

    const endMarker = performance.mark(`${metricName}:end`);

    performance.measure(
      benchmarkName,
      `${metricName}:start`,
      `${metricName}:end`
    );
  }

  static measureFromMarker(benchmarkName, startMarker) {
    const metricName = `${CartPerformance.#metric_prefix}:${benchmarkName}`;
    const endMarker = performance.mark(`${metricName}:end`);

    performance.measure(benchmarkName, startMarker.name, `${metricName}:end`);
  }

  static measure(benchmarkName, callback) {
    const metricName = `${CartPerformance.#metric_prefix}:${benchmarkName}`;
    const startMarker = performance.mark(`${metricName}:start`);

    callback();

    const endMarker = performance.mark(`${metricName}:end`);

    performance.measure(
      benchmarkName,
      `${metricName}:start`,
      `${metricName}:end`
    );
  }
}

customElements.define(
  "card-action",
  class extends HTMLElement {
    constructor() {
      super();
    }

    connectedCallback() {
      this.handle = this.querySelector("[data-toggle]");
      if (!this.handle) return;

      this.style.setProperty(
        "--max-height",
        this.querySelector("[data-inner]").clientHeight + "px"
      );

      this.handle.addEventListener("click", () => {
        if (this.hasAttribute("open")) {
          this.removeAttribute("open");
        } else {
          this.setAttribute("open", "");
        }
      });
    }
  }
);

/*
  Demo:
  <common-swiper>
    <script type="application/json" data-swiper-config>
      {
        "slidesPerView": 1.4,
        "spaceBetween": 16,
        "ResizeObserverSize": true,
        "breakpoints": {
          "768": {
            "slidesPerView": 2.4,
            "spaceBetween": 20
          }
        }
      }
    </script>
    <div class="swiper">
      <div class="swiper-wrapper">
        <div class="swiper-slide"></div>
        <div class="swiper-slide"></div>
      </div>
    </div>
  </common-swiper>
*/
customElements.define(
  "common-swiper",
  class CommonSwiper extends HTMLElement {
    // 函数返回避免数据共享
    static config = () => ({
      slidesPerView: 1,
      spaceBetween: 10,
      breakpoints: {
        768: {
          spaceBetween: 24,
        },
        1240: {
          spaceBetween: 32,
        },
      },
      navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
      },
    });

    constructor() {
      super();

      this.only_mobile = this.hasAttribute("only-mobile");
      this.swiper = null;
    }

    checkAndInitSwiper() {
      const needCancel = this.hasAttribute("mobile-free-mode") && window.innerWidth <= 768;
      if (needCancel) {
        if (this.swiper) {
          this.swiper.destroy(true, true);
          this.swiper = null;
        }
      } else {
        if (!this.swiper) {
          this.initSwiper();
        }
      }
    }

    initSwiper() {
      this.config = this.getConfig();
      this.swiper = new Swiper(this.container, this.config);
    }

    getConfig() {
      let config =
        JSON.parse(
          this.querySelector("script[data-swiper-config]")?.textContent || null
        ) || null;
      config = config || CommonSwiper.config();
      if (config.navigation) {
        // 判断config.navigation.nextEl是dom对象还是字符串
        if (typeof config.navigation.nextEl === "string") {
          config.navigation.nextEl = this.querySelector(
            config.navigation.nextEl
          );
        }
        if (typeof config.navigation.prevEl === "string") {
          config.navigation.prevEl = this.querySelector(
            config.navigation.prevEl
          );
        }
      }
      if (config.scrollbar) {
        // 判断config.pagination.el是dom对象还是字符串
        if (typeof config.scrollbar.el === "string") {
          config.scrollbar.el = this.querySelector(config.scrollbar.el);
        }
      }
      if (this.querySelector(".swiper-pagination")) {
        config.pagination = {
          el: this.querySelector(".swiper-pagination"),
          clickable: true,
        };
      } else {
        delete config.pagination;
      }
      return config;
    }

    connectedCallback() {
      if (this.only_mobile && window.innerWidth > 768) return;
      this.container = this.querySelector(".swiper");
      if (!this.container) return;
      if (!this.querySelectorAll(".swiper-slide")?.length) return;

      this.checkAndInitSwiper();
      if (this.hasAttribute("mobile-free-mode")) {
        window.addEventListener("resize", this.checkAndInitSwiper.bind(this));
      }
    }

    disconnectedCallback() {
      if (this.hasAttribute("mobile-free-mode")) {
        window.removeEventListener("resize", this.checkAndInitSwiper.bind(this));
      }
      if (this.swiper) {
        this.swiper.destroy(true, true);
        this.swiper = null;
      }
    }
  }
);
customElements.define(
  "common-swiper1",
  class CommonSwiper1 extends HTMLElement {
    constructor() {
      super();

      this.only_mobile = this.hasAttribute("only-mobile");
    }
    connectedCallback() {
      if (this.only_mobile && window.innerWidth > 768) return;
      this.container = this.querySelector(".swiper");
      if (!this.container) return;
      if (!this.querySelectorAll(".swiper-slide")?.length) return;
      this.initSwiper();
    }
    initSwiper() {
      this.config = this.getConfig();
      this.swiper = new Swiper(this.container, this.config);
      this.querySelectorAll(".swiper-pagination .swiper-pagination-bullet").forEach((item, index) => {
        item.style.backgroundImage = `url(${this.config.medias[index].preview_image.src + '?width=90&height=90'})`;
      });
    }

    getConfig() {
      let config = window.kitchenProductInfoSwiperConfig;
      if (config.navigation) {
        // 判断config.navigation.nextEl是dom对象还是字符串
        if (typeof config.navigation.nextEl === "string") {
          config.navigation.nextEl = this.querySelector(
            config.navigation.nextEl
          );
        }
        if (typeof config.navigation.prevEl === "string") {
          config.navigation.prevEl = this.querySelector(
            config.navigation.prevEl
          );
        }
      }
      if (config.scrollbar) {
        // 判断config.pagination.el是dom对象还是字符串
        if (typeof config.scrollbar.el === "string") {
          config.scrollbar.el = this.querySelector(config.scrollbar.el);
        }
      }
      if (this.querySelector(".swiper-pagination")) {
        config.pagination = {
          el: this.querySelector(".swiper-pagination"),
          clickable: true
        };
      } else {
        delete config.pagination;
      }
      return config;
    }
  }
);
customElements.define(
  "countdown-timer",
  class extends HTMLElement {
    constructor() {
      super();

      this.attachShadow({ mode: "open" });
      this.start = new Date(this.dataset.start).getTime();
      this.end = new Date(this.dataset.end).getTime();

      this.controller = {
        days: {
          number: 0,
          cards: [],
        },
        hours: {
          number: 0,
          cards: [],
        },
        minutes: {
          number: 0,
          cards: [],
        },
        seconds: {
          number: 0,
          cards: [],
        },
      };

      if (this.dataset.start && this.start > Date.now()) {
        this.style.display = "none";
        // 设置一个定时器在开始时间到达时显示
        setTimeout(() => {
          this.style.display = "";
          this.init();
        }, this.start - Date.now());
        return;
      }

      this.init();
    }

    init() {
      // 初始化HTML结构
      this.shadowRoot.innerHTML = `
      <style>
        .countdown-wrapper {
          display: flex;
          gap: 10px;
          justify-content: center;
        }
        .countdown-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
        }
        .flip-deck {
          display: flex;
          gap: 1px;
        }
        .flip-card {
          --card-width: 16px;
          --card-height: 22px;
          width: var(--card-width);
          height: var(--card-height);
          box-sizing: border-box;
          text-align: center;
          font-size: 16px;
          font-weight: bold;
          line-height: var(--card-height);
        }
        .flip-card-wrapper{
          position: relative;
          height: calc(var(--card-height) / 2);
        }
        .top{
          position: relative;
        }
        .bottom{
          line-height: 0;
        }
        .block{
          width: 100%;
          height: 100%;
          background-color: black;
          overflow: hidden;
          border-radius: 3px 3px 0 0;
        }
        .block:last-child{
          border-radius: 0 0 3px 3px;
        }
        .card-box{
          position: absolute;
          top: 0;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transform-origin: bottom;
          transition: all 0.5s;
        }
        .card-box:hover{
          transform: perspective(var(--card-height)) rotateX(-180deg);
        }
        .card-block{
          position: absolute;
          width: 100%;
          height: 100%;
          backface-visibility:hidden;
          overflow: hidden;
        }
        .front {
          border-radius: 3px 3px 0 0;
          background-color: #000;
        }
        .back {
          border-radius: 0 0 3px 3px;
          background-color: #000;
          transform: rotateX(0deg) rotateY(-180deg) scale(-1);
          line-height: 0px;
        }
        .label {
          font-size: 14px;
          color: #666;
          display: none;
        }
        @media screen and (max-width: 768px) {
          .countdown-wrapper {
            gap: 5px;
          }
          .flip-card {
            --card-width: 13px;
            font-size: 12px;
          }
          .countdown-item:last-child {
            display: none;
          }
        }
      </style>
      <div class="countdown-wrapper">
        <div class="countdown-item">
          <div class="flip-deck" data-unit="days">
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
          </div>
          <span class="label">Days</span>
        </div>
        <div class="countdown-item">
          <div class="flip-deck" data-unit="hours">
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
          </div>
          <span class="label">Hours</span>
        </div>
        <div class="countdown-item">
          <div class="flip-deck" data-unit="minutes">
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
          </div>
          <span class="label">Mins</span>
        </div>
        <div class="countdown-item">
          <div class="flip-deck" data-unit="seconds">
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
            <div class="flip-card">
              <div class="flip-card-wrapper">
                <div class="top block">0</div>
                <div class="card-box">
                  <div class="card-block front">0</div>
                  <div class="card-block back">0</div>
                </div>
                <div class="bottom block">0</div>
              </div>
            </div>
          </div>
          <span class="label">Secs</span>
        </div>
      </div>
    `;

      this.flipDeck = {
        days: this.shadowRoot.querySelector('[data-unit="days"]'),
        hours: this.shadowRoot.querySelector('[data-unit="hours"]'),
        minutes: this.shadowRoot.querySelector('[data-unit="minutes"]'),
        seconds: this.shadowRoot.querySelector('[data-unit="seconds"]'),
      };
    }

    connectedCallback() {
      this.updateTimer(true);
      this.timer = setInterval(() => this.updateTimer(), 10);
      // requestAnimationFrame(this.updateTimer.bind(this));
    }

    disconnectedCallback() {
      clearInterval(this.timer);
    }

    updateTimer(init = false) {
      const now = Date.now();
      const timeLeft = Math.max(0, this.end - now);

      if (timeLeft === 0) {
        clearInterval(this.timer);
        this.dispatchEvent(new CustomEvent("countdown-end"));
        this.hide();
        return;
      }

      const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

      if (init) {
        this.initDateDom(days, hours, minutes, seconds);
        return;
      }

      this.updateFlipCard("days", days);
      this.updateFlipCard("hours", hours);
      this.updateFlipCard("minutes", minutes);
      this.updateFlipCard("seconds", seconds);
    }

    hide() {
      this.style.display = "none";
    }

    initDateDom(days, hours, minutes, seconds) {
      const arr = ["days", "hours", "minutes", "seconds"];
      this.controller.days.number = String(days).padStart(2, "0").split("");
      this.controller.hours.number = String(hours).padStart(2, "0").split("");
      this.controller.minutes.number = String(minutes)
        .padStart(2, "0")
        .split("");
      this.controller.seconds.number = String(seconds)
        .padStart(2, "0")
        .split("");
      arr.forEach((key, index) => {
        const current = String(arguments[index]).padStart(2, "0");
        const next =
          arguments[index] - 1 < 0
            ? this.getNextNumber(key)
            : String(arguments[index] + 1).padStart(2, "0");
        this.flipDeck[key].innerHTML = `
        <div class="flip-card">
          <div class="flip-card-wrapper">
            <div class="top block">${next.charAt(0)}</div>
            <div class="card-box">
              <div class="card-block front">${current.charAt(0)}</div>
              <div class="card-block back">${next.charAt(0)}</div>
            </div>
            <div class="bottom block">${current.charAt(0)}</div>
          </div>
        </div>
        <div class="flip-card">
          <div class="flip-card-wrapper">
            <div class="top block">${next.charAt(1)}</div>
            <div class="card-box">
              <div class="card-block front">${current.charAt(1)}</div>
              <div class="card-block back">${next.charAt(1)}</div>
            </div>
            <div class="bottom block">${current.charAt(1)}</div>
          </div>
        </div>
      `;
        this.flipDeck[key]
          .querySelectorAll(".flip-card")
          .forEach((card, index) => {
            this.controller[key].cards[index] = {
              box: card.querySelector(".card-box"),
              top: card.querySelector(".top"),
              back: card.querySelector(".back"),
              front: card.querySelector(".front"),
              bottom: card.querySelector(".bottom"),
            };
          });
      });
    }

    getNextNumber(unit) {
      switch (unit) {
        case "days":
          return "364";
        case "hours":
          return "23";
        case "minutes":
          return "59";
        case "seconds":
          return "59";
      }
    }

    updateFlipCard(unit, value) {
      const cell = this.controller[unit];
      const oldValue = JSON.parse(JSON.stringify(cell.number));
      const newValue = String(value).padStart(2, "0").split("");

      for (let i = 0; i < newValue.length; i++) {
        if (oldValue[i] !== newValue[i]) {
          this.controller[unit].number[i] = newValue[i];
          this.renderCard(cell.cards[i], newValue[i], oldValue[i]);
        }
      }
    }

    renderCard(card, newValue, oldValue) {
      const { box, top, back, bottom, front } = card;

      // 更新静态数字
      front.textContent = oldValue;
      bottom.textContent = oldValue;
      box.style.transition = "transform 0s";
      box.style.transform = "none";

      let timer = setTimeout(() => {
        box.style.transition = "transform 0.9s";
        back.textContent = newValue;
        top.textContent = newValue;
        box.style.transform =
          "perspective(var(--card-height)) rotateX(-180deg)";
        clearTimeout(timer);
      }, 100);
    }
  }
);

customElements.define(
  "footer-menu",
  class extends HTMLElement {
    constructor() {
      super();
    }

    connectedCallback() {
      const menuHeaders = this.querySelectorAll(".footer-block__menu-header");
      menuHeaders.forEach((item) => {
        item.addEventListener("click", (e) => {
          let openItem = e.target
          if (e.target.tagName !== "DIV") {
            openItem = e.target.closest("div");
          }
          if (openItem.hasAttribute("open")) {
            openItem.removeAttribute("open");
          } else {
            openItem.setAttribute("open", "");
          }
        });
      });
    }
  }
);

customElements.define(
  "product-list",
  class extends HTMLElement {
    constructor() {
      super();

      this.loadButon = this.querySelector(".load-more");
      if (!this.loadButon) return;
      this.section_id = this.loadButon.getAttribute("section-id");
      this.per_page = this.loadButon.getAttribute("per-page") || 8;
      this.container = this.querySelector("#product-grid");

      const { url, page } = this.getFetchConfig();
      this.url = url;
      this.page = page;
      this.url.searchParams.set("section_id", this.section_id);

      this.loadButon.addEventListener("click", this.loadMore.bind(this));
    }

    getFetchConfig() {
      const url = new URL(location.href);
      const page = url.searchParams.get("page") || 1;
      return { url, page };
    }

    loadMore() {
      if (
        this.loadButon.classList.contains("loading") &&
        this.loadButon.hasAttribute("disabled")
      )
        return;
      this.loadButon.classList.add("loading");
      this.url.searchParams.set("page", ++this.page);
      fetch(this.url.href)
        .then((response) => response.text())
        .then((responseText) => {
          const html = new DOMParser().parseFromString(
            responseText,
            "text/html"
          );
          const products = html.querySelectorAll("#product-grid li");
          if (products.length < this.per_page) {
            this.loadButon.setAttribute("disabled", "");
            this.loadButon.classList.add("hidden");
          }
          this.container.append(...Array.from(products));
        })
        .finally(() => {
          this.loadButon.classList.remove("loading");
        });
    }
  }
);

customElements.define(
  "product-collect",
  class ProductCollect extends HTMLElement {
    static key = "__product_wishlist__";
    static maxLength = 20;
    static wishlistVersion = '1.2'

    constructor() {
      super();

      const getwishlistVersion = localStorage.getItem('__product_wishlist_version__');
      if (getwishlistVersion !== ProductCollect.wishlistVersion) {
        localStorage.removeItem(ProductCollect.key);
        localStorage.setItem('__product_wishlist_version__', ProductCollect.wishlistVersion);
      }
      // this.productId = this.getAttribute("product-id");
      this.productHandle = this.getAttribute("product-handle");
      this.productTitle = this.getAttribute("product-title");
      this.productImage = this.getAttribute("product-img");
      this.productUrl = this.getAttribute("product-url");
      this.productSku = this.getAttribute("product-sku");
      this.productVariantId = this.getAttribute("product-variant-id");

      if (!this.productHandle) return;
      // if (!this.productId) return;
      this.collectList = JSON.parse(
        localStorage.getItem(ProductCollect.key) || "[]"
      );
      this.collect = this.collectList.some(item => item.handle === this.productHandle);
      if (this.collect) {
        this.setAttribute("collect", "");
      } else {
        this.removeAttribute("collect");
      }

      this.addEventListener("click", this.toggleCollect.bind(this));
    }

    toggleCollect() {
      if (this.collect) {
        this.removeCollect();
      } else {
        this.addCollect();
      }

      window.dispatchEvent(new Event("wishlist:change"));
    }

    addCollect() {
      this.collect = true;
      this.setAttribute("collect", "");
      if (this.collectList.includes(this.productHandle)) return;
      this.collectList = JSON.parse(
        localStorage.getItem(ProductCollect.key) || "[]"
      );
      if (this.collectList.length >= ProductCollect.maxLength) {
        this.collectList.shift();
      }
      this.collectList.push({
        handle: this.productHandle,
        img: this.productImage || '',
        title: this.productTitle || '',
        sku: this.productSku || '',
        variantId: this.productVariantId || '',
        url: this.productUrl || '',
        qty: 1
      })
      localStorage.setItem(
        ProductCollect.key,
        JSON.stringify(this.collectList)
      );
    }

    removeCollect() {
      this.collect = false;
      this.removeAttribute("collect");
      this.collectList = JSON.parse(
        localStorage.getItem(ProductCollect.key) || "[]"
      );
      this.collectList = this.collectList.filter(
        (item) => item.handle !== this.productHandle
      );
      localStorage.setItem(
        ProductCollect.key,
        JSON.stringify(this.collectList)
      );
    }
  }
);

class WishlistCountBubble extends HTMLElement {
  constructor() {
    super();

    this.wishlistKey = '__product_wishlist__'
  }

  connectedCallback() {
    this.updateCount();
    window.addEventListener("wishlist:change", (event) => {
      this.updateCount();
    });
  }

  updateCount() {
    const collectList = JSON.parse(
      localStorage.getItem(this.wishlistKey) || "[]"
    );
    const countSummary = collectList.reduce((sum, item) => sum + (item.qty || 1), 0);
    if (countSummary > 0) {
      this.textContent = countSummary;
    } else {
      this.textContent = "";
    }
  }
}

customElements.define("wishlist-count-bubble", WishlistCountBubble);

class FAQAccordion extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.mode = this.getAttribute('data-mode') || 'accordion';
    const style = document.createElement("style");
    const slot = document.createElement("slot");
    this.shadowRoot.append(style, slot);
  }

  connectedCallback() {
    // Wait until the DOM is painted
    requestAnimationFrame(() => this.setupItems());
  }

  setupItems() {
    const items = this.querySelectorAll(".faq-item");

    items.forEach((item) => {
      const question = item.querySelector(".faq-question");
      const answer = item.querySelector(".faq-answer");

      let icon = item.querySelector(".toggle-icon");
      if (!icon) {
        icon = document.createElement("span");
        icon.classList.add("toggle-icon");
        question.appendChild(icon);
      }

      question.addEventListener("click", () => {
        const isOpen = answer.classList.contains("open");

        // 获取当前模式
        const mode = this.getAttribute('data-mode') || '';

        // 如果是accordion模式，在打开当前项目前关闭所有其他项目
        if (mode === 'accordion' && !isOpen) {
          const allItems = this.querySelectorAll(".faq-item");
          allItems.forEach((otherItem) => {
            if (otherItem !== item) {
              const otherAnswer = otherItem.querySelector(".faq-answer");
              const otherIcon = otherItem.querySelector(".toggle-icon");

              if (otherAnswer && otherAnswer.classList.contains("open")) {
                otherAnswer.classList.remove("open");
                if (otherIcon) otherIcon.classList.remove("rotate");
              }
            }
          });
        }

        console.log("isOpen", answer.classList);
        answer.classList.toggle("open");
        icon.classList.toggle("rotate", !isOpen);
      });
    });
  }
}

customElements.define("faq-accordion", FAQAccordion);

class ExpandableText extends HTMLElement {
  constructor() {
    super();
    this.isCollapsed = true;
    this.maxLength = parseInt(this.getAttribute('max-length')) || 220;
    this.fullText = this.getAttribute('full-text') || '';
  }

  connectedCallback() {
    this.render();
    this.setupEventListeners();
  }

  truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;

    const truncated = text.substr(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');

    return text.substr(0, lastSpace > 0 ? lastSpace : maxLength);
  }

  render() {
    const previewText = this.truncateText(this.fullText, this.maxLength);

    this.innerHTML = `
      <div class="description-preview">
        <span>${previewText}...</span>
        <button class="product__description-toggle fs-20">Read More</button>
      </div>
      <div class="description-content">
        <span>${this.fullText}</span>
        <button class="product__description-toggle fs-20">Read Less</button>
      </div>
    `;

    this.classList.add('collapsed');

    if (this.fullText.length > this.maxLength) {
      this.querySelectorAll('.product__description-toggle').forEach(button => {
        button.classList.add('visible');
      });
    }
  }

  setupEventListeners() {
    this.querySelectorAll('.product__description-toggle').forEach(button => {
      button.addEventListener('click', () => this.toggle());
    });
  }

  toggle() {
    this.classList.toggle('collapsed');
  }
}

customElements.define('expandable-text', ExpandableText);

// 添加快速查看按钮的处理
class Quickview extends HTMLElement {
  constructor() {
    super();
    this.selector = '[data-drawer="quick-view-drawer"]';
    this.drawer = document.querySelector(this.selector);
    if (!this.drawer) return;
    this.data_close_drawer = this.drawer.querySelector('[data-drawer-close]');
    this.data_close_drawer.addEventListener('click', this.close.bind(this));
    this.addEventListener('click', this.onClick.bind(this));
  }

  onClick(event) {
    event.preventDefault();
    this.fetchProduct();
  }

  open() {
    if (this.drawer) {
      setTimeout(() => {
        this.drawer.classList.add('show');
      }, 200);
      setTimeout(() => {
        this.drawer.classList.add('shadow');
        document.body.style.overflow = 'hidden';
        this.data_close_drawer.tabIndex = 0;
        this.drawer.querySelector('[data-drawer-close]').focus();
        this.drawer.querySelector(".thumbnail-slider").style.setProperty('--thumbnail-height', '100% !important');

      }, 600);
      this.drawer.style.display = 'flex';
    }
  }
  close() {
    this.drawer.classList.remove('show');
    document.body.style.overflow = 'auto';

  }
  fetchProduct() {
    let sectionUrl = this.dataset.productUrl;
    
    if (!sectionUrl) return;
    fetch(sectionUrl)
      .then((response) => response.text())
      .then((responseText) => {
        const html = new DOMParser().parseFromString(responseText, 'text/html');
        // console.log('html', html);
        const productElement = html.querySelector('#MainContent > section > product-info');
        if (productElement) {
          this.drawer.querySelector('.quickview-modal__content').innerHTML = '';
          this.drawer.querySelector('.quickview-modal__content').append(productElement.cloneNode(true));
          this.open();
        }
      })
      .catch((error) => {
        console.info('Error fetching or parsing product content:', error);
      });
  }
}
customElements.define('quick-view', Quickview);

class ProductMediasModal extends HTMLElement {
  constructor() {
    super();
    this.mainSwiper = null;
    this.thumbsSwiper = null;
    this.isZoomed = false;
    this.init();
  }

  init() {
    // 初始化事件监听
    this.querySelector('.product-medias-modal__close').addEventListener('click', () => this.close());
    this.querySelector('.product-medias-modal__zoom').addEventListener('click', () => this.toggleZoom());
    this.querySelector('.product-medias-modal__prev').addEventListener('click', () => this.prevSlide());
    this.querySelector('.product-medias-modal__next').addEventListener('click', () => this.nextSlide());

    // 初始化Swiper
    this.initSwipers();
  }

  initSwipers() {
    this.updateThumbs(0);
    // 初始化主图Swiper
    this.mainSwiper = new Swiper(this.querySelector('.product-medias-modal__swiper'), {
      slidesPerView: 1,
      spaceBetween: 0,
      observer: true,
      observeParents: true,
    });

    // 初始化缩略图Swiper
    this.thumbsSwiper = new Swiper(this.querySelector('.product-medias-modal__thumbs-swiper'), {
      slidesPerView: 'auto',
      spaceBetween: 10,
      observer: true,
      observeParents: true,
    });

    // 同步主图和缩略图
    this.mainSwiper.on('slideChange', () => {
      const activeIndex = this.mainSwiper.activeIndex;
      this.updateThumbs(activeIndex);
    });

    // 点击缩略图切换主图
    this.querySelectorAll('.product-medias-modal__thumbs-swiper .swiper-slide').forEach((slide, index) => {
      slide.addEventListener('click', () => {
        this.mainSwiper.slideTo(index);
      });
    });
  }

  open() {
    this.classList.add('show');
    document.body.style.overflow = 'hidden';
    // 更新Swiper以确保正确显示
    if (this.mainSwiper) this.mainSwiper.update();
    if (this.thumbsSwiper) this.thumbsSwiper.update();
  }

  close() {
    this.classList.remove('show');
    document.body.style.overflow = 'auto';
    if (this.isZoomed) {
      this.toggleZoom();
    }
  }

  toggleZoom() {
    const currentSlide = this.querySelector('.product-medias-modal__swiper .swiper-slide-active');
    currentSlide.classList.toggle('zoomed');
    this.isZoomed = !this.isZoomed;
    const zoomButton = this.querySelector('.product-medias-modal__zoom');
    zoomButton.textContent = this.isZoomed ? 'zoom out' : 'zoom in';
  }

  prevSlide() {
    if (this.mainSwiper) this.mainSwiper.slidePrev();
  }

  nextSlide() {
    if (this.mainSwiper) this.mainSwiper.slideNext();
  }

  updateThumbs(activeIndex) {
    this.querySelectorAll('.product-medias-modal__thumbs-swiper .swiper-slide').forEach((thumb, i) => {
      thumb.classList.toggle('active', i === activeIndex);
    });
  }
}

customElements.define('product-medias-modal', ProductMediasModal);

class ProductModalOpener extends HTMLElement {
  constructor() {
    super();
    this.button = this.querySelector('button');
    if (!this.button) return;
    this.button.addEventListener('click', this.onClick.bind(this));
  }

  onClick(event) {
    event.preventDefault();
    const modal = document.querySelector(this.getAttribute('data-modal'));
    modal.show();
  }
}
customElements.define('product-modal-opener', ProductModalOpener);

const headerMenuPc = document.querySelector('header .header__inline-menu')
if (headerMenuPc) {
  const menuItems = headerMenuPc.querySelectorAll('details')

  menuItems.forEach(item => {
    const summary = item.querySelector('summary')
    if (summary) {
      summary.addEventListener('click', e => {
        e.preventDefault()
        const link = summary.getAttribute('data-href')
        if (link) window.location.href = link
      })
    }
    item.addEventListener('mouseenter', () => {
      item.setAttribute('open', '');
      const itemRect = item.getBoundingClientRect();
      const headerRect = document.querySelector('.header-wrapper').getBoundingClientRect();
      // console.log('itemRect', itemRect)
      // if (itemRect.left > 900) {
      //   item.querySelector('.mega-menu__content').style.left = 'auto';
      //   item.querySelector('.mega-menu__content').style.right = `calc(100vw - ${itemRect.right}px)`;
      // } else {
      //   item.querySelector('.mega-menu__content').style.left = '0';
      //   item.querySelector('.mega-menu__content').style.right = 'auto';
      // }
      // item.querySelector('.mega-menu__content').style.top = (itemRect.top - headerRect.top) + itemRect.height - 1 + 'px';
    });
    item.addEventListener('mouseleave', () => {
      item.removeAttribute('open')
    });
  });
}

class HeaderZipcodeLocator extends HTMLElement {
  constructor() {
    super();
    this.details = this.querySelector('details');
    this.summary = this.querySelector('summary')
    this.overlay = this.querySelector('.overlay');
    this.closeButton = this.querySelector('.icon-close-small');

    this.overlay.addEventListener('click', this.close.bind(this));
    this.closeButton.addEventListener('click', this.close.bind(this));
    this.summary.addEventListener('click', this.summaryClick.bind(this));

  }

  summaryClick() {
    document.querySelector('body').classList.add('disabled-scroll')
  }

  close() {
    this.details.removeAttribute('open');
    document.querySelector('body').classList.remove('disabled-scroll')
  }

  getCurrentStoreCode() {
    const storeCode = getCookie('mor_store_code');
    return storeCode || '';
  }

  getCurrentStoreZipcode() {
    const storeZipcode = getCookie('mor_zipcode');
    return storeZipcode || '';
  }

  connectedCallback() {
    const currentZipcode = this.getCurrentStoreZipcode();
    if (currentZipcode) {
      this.querySelector('.header-zipcode-locator__input').value = currentZipcode;
    }
  }

}
customElements.define('header-zipcode-locator', HeaderZipcodeLocator);


// 自定义下拉框组件
class CustomSelect extends HTMLElement {
  constructor() {
    super();
    this.options = [];
    this.selectedValue = '';
    this.selectedText = '';
  }

  static get observedAttributes() {
    return ['value', 'options', 'placeholder'];
  }

  connectedCallback() {
    this.initializeFromAttributes();
    this.createHiddenSelect();
    this.render();
    this.setupEventListeners();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) {
      this.render();
      this.setupEventListeners();
    }
  }

  initializeFromAttributes() {
    const optionsAttr = this.getAttribute('options');
    if (optionsAttr) {
      try {
        this.options = JSON.parse(optionsAttr);
      } catch (e) {
        console.error('Invalid options JSON:', optionsAttr);
      }
    }

    const valueAttr = this.getAttribute('value');
    if (valueAttr) {
      this.selectedValue = valueAttr;
      const selectedOption = this.options.find(opt => opt.value === valueAttr);
      if (selectedOption) {
        this.selectedText = selectedOption.text;
      }
    }
  }

  createHiddenSelect() {
    // 创建隐藏的select元素在外部DOM中
    this.hiddenSelect = document.createElement('select');
    this.hiddenSelect.style.display = 'none';
    this.hiddenSelect.name = this.getAttribute('name') || '';
    this.hiddenSelect.id = this.getAttribute('id') || '';
    
    // 复制所有属性到隐藏的select
    Array.from(this.attributes).forEach(attr => {
      if (attr.name !== 'options' && attr.name !== 'value') {
        this.hiddenSelect.setAttribute(attr.name, attr.value);
      }
    });

    // 添加选项到隐藏的select
    this.options.forEach(option => {
      const optionElement = document.createElement('option');
      optionElement.value = option.value;
      optionElement.textContent = option.text;
      if (option.value === this.selectedValue) {
        optionElement.selected = true;
      }
      this.hiddenSelect.appendChild(optionElement);
    });

    // 将隐藏的select插入到custom-select元素之后
    this.parentNode.insertBefore(this.hiddenSelect, this.nextSibling);
  }

  render() {
    this.ensureStyles();
    this.innerHTML = `
      <div class="custom-select-wrapper">
        <div class="custom-select">
          <div class="custom-select__trigger">
            <span class="custom-select__value">${this.selectedText || this.getAttribute('placeholder') || '请选择'}</span>
            <div class="custom-select__arrow">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="8" viewBox="0 0 14 8" fill="none">
                <path d="M13 1L7 7L1 0.999999" stroke="#616161" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
          </div>
          <div class="custom-select__options">
            ${this.options.map(option => `
              <div class="custom-select__option ${option.value === this.selectedValue ? 'active' : ''}" data-value="${option.value}">
                <span>${option.text}</span>
                <svg class="check-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M13.5 4.5L6 12L2.5 8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  ensureStyles() {
    // 检查样式是否已经添加
    if (document.getElementById('custom-select-styles')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'custom-select-styles';
    style.textContent = `
      /* 自定义下拉框样式 */
      .custom-select-wrapper {
        position: relative;
        width: 100%;
      }
      
      .custom-select {
        position: relative;
        width: 100%;
      }
      
      .custom-select__trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 500;
        color: #434341;
        min-height: 44px;
        margin-left: 8px;
        text-decoration: underline;
      }
      
      .custom-select__arrow {
        margin-left: 11px;
        transition: transform 0.3s ease;
      }
      
      .custom-select.open .custom-select__arrow {
        transform: rotate(180deg);
      }
      
      .custom-select__options {
        position: absolute;
        top: 100%;
        left: auto;
        right: 0;
        background: white;
        border-radius: 4px;
        box-shadow: 0 0 4px 0 rgba(0, 0, 0, 0.10);
        z-index: 1000;
        display: none;
        overflow: hidden;
        overflow-y: auto;
        max-height: 500px;
        min-width: 200px;
        border: 1px solid #D5D5D5;
        padding: 6px;
        margin-top: 4px;
      }
      
      .custom-select.open .custom-select__options {
        display: block;
      }
      
      .custom-select__option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 9px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 500;
        color: #434341;
        transition: background-color 0.2s ease;
        border-radius: 4px;
        margin-bottom: 9px;
      }
      
      .custom-select__option:last-child {
        border-bottom: none;
      }
      
      .custom-select__option:hover {
        background-color: #F8F8F8;
      }
      
      .custom-select__option.active {
        background-color: #E6F2F2;
        color: #537075;
      }
      
      .custom-select__option .check-icon {
        width: 16px;
        height: 16px;
        color: #537075;
        opacity: 0;
        transition: opacity 0.2s ease;
      }
      
      .custom-select__option.active .check-icon {
        opacity: 1;
      }
    `;
    
    document.head.appendChild(style);
  }

  setupEventListeners() {
    const customSelect = this.querySelector('.custom-select');
    const trigger = this.querySelector('.custom-select__trigger');
    const options = this.querySelectorAll('.custom-select__option');
    const valueSpan = this.querySelector('.custom-select__value');

    // 点击触发器打开/关闭下拉框
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      customSelect.classList.toggle('open');
    });

    // 点击选项
    options.forEach(option => {
      option.addEventListener('click', () => {
        const value = option.getAttribute('data-value');
        const text = option.querySelector('span').textContent;

        // 更新显示的值
        valueSpan.textContent = text;

        // 更新active状态
        options.forEach(opt => opt.classList.remove('active'));
        option.classList.add('active');

        // 更新外部DOM中的隐藏select
        this.hiddenSelect.value = value;

        // 更新内部状态
        this.selectedValue = value;
        this.selectedText = text;

        // 关闭下拉框
        customSelect.classList.remove('open');

        // 触发外部DOM中隐藏select的原生change事件
        const changeEvent = new Event('change', { bubbles: true });
        this.hiddenSelect.dispatchEvent(changeEvent);
        
        // 触发input事件（用于form提交）
        const inputEvent = new Event('input', { bubbles: true });
        this.hiddenSelect.dispatchEvent(inputEvent);

        // 触发自定义change事件
        this.dispatchEvent(new CustomEvent('change', {
          detail: { value, text },
          bubbles: true
        }));
      });
    });

    // 点击外部关闭下拉框
    document.addEventListener('click', () => {
      customSelect.classList.remove('open');
    });

    // 防止下拉框内部点击事件冒泡
    customSelect.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  // 公共方法
  getValue() {
    return this.selectedValue;
  }

  setValue(value) {
    const option = this.options.find(opt => opt.value === value);
    if (option) {
      this.selectedValue = value;
      this.selectedText = option.text;
      this.setAttribute('value', value);
      
      // 更新外部DOM中的隐藏select
      if (this.hiddenSelect) {
        this.hiddenSelect.value = value;
      }
      
      this.render();
      this.setupEventListeners();
    }
  }

  getOptions() {
    return this.options;
  }

  setOptions(options) {
    this.options = options;
    this.setAttribute('options', JSON.stringify(options));
    this.render();
    this.setupEventListeners();
  }

  disconnectedCallback() {
    // 清理外部DOM中的隐藏select
    if (this.hiddenSelect && this.hiddenSelect.parentNode) {
      this.hiddenSelect.parentNode.removeChild(this.hiddenSelect);
    }
  }
}

customElements.define('custom-select', CustomSelect);

class ScrollToTop extends HTMLElement {
  constructor() {
    super();
    this.addEventListener('click', this.scrollToTop.bind(this));
    window.addEventListener('scroll', this.toggleVisibility.bind(this));
  }
  
  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleVisibility() {
    if (window.scrollY > 300) {
      this.classList.add('visible');
    }else {
      this.classList.remove('visible');
    }
  }
}

customElements.define('scroll-to-top', ScrollToTop);

class WywModal extends HTMLElement {
  constructor() {
    super();
    this.init();
  }

  init() {
    this.closeButton = this.querySelector('.wyw-modal__close');
    this.overlay = this.querySelector('.wyw-modal__overlay');
    this.closeButton ? this.closeButton.addEventListener('click', this.close.bind(this)) : null;
    this.overlay ? this.overlay.addEventListener('click', this.close.bind(this)) : null;
  }

  open() {
    this.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.classList.remove('open');
    document.body.style.overflow = 'auto';
  }

  connectedCallback() {
    this.init()
    
  }
}

customElements.define('wyw-modal', WywModal);

class WywModalOpener extends HTMLElement {
  constructor() {
    super();
    this.button = this.querySelector('[data-modal-open]');
    this.button.addEventListener('click', this.onClick.bind(this));
    this.modalContent = this.querySelector('.wyw-modal-content');
  }

  onClick(event) {
    event.preventDefault();
    const modal = document.querySelector(this.button.getAttribute('data-modal'));
    console.log('modal', modal, this);
    if (modal) {
      modal.open();
    } else {
      // create modal
      const modalId = this.button.getAttribute('data-modal').replace('#', '');
      let modal = document.createElement('wyw-modal');
      modal.id = modalId;
      modal.classList.add('wyw-modal');
      modal.innerHTML = `
        <div class="wyw-modal__overlay"></div>
        <button class="wyw-modal__close" aria-label="Close modal">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M1 1L15 15M15 1L1 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <div class="wyw-modal__content">
          <div class="wyw-modal__body"></div>
        `;
      document.body.appendChild(modal);
      modal.querySelector('.wyw-modal__body').innerHTML = this.modalContent.innerHTML;
      setTimeout(() => {
        modal.open();
      }, 200);
    }
  }
}
customElements.define('wyw-modal-opener', WywModalOpener);


class RecentlyViewedProducts extends HTMLElement {
  static version = '1.0.2';

  constructor() {
    super();
    this.recentlyViewedProducts = [];
    this.localStorageKey = this.dataset.localStorageKey || '__recently_viewed_products__';
  }

  connectedCallback() {
    const storedVersion = localStorage.getItem('__recently_viewed_products_version__');
    if (storedVersion !== RecentlyViewedProducts.version) {
      localStorage.removeItem(this.localStorageKey);
      localStorage.setItem('__recently_viewed_products_version__', RecentlyViewedProducts.version);
    }
    this.loadRecentlyViewedProducts();
  }

  loadRecentlyViewedProducts() {
    const storedProducts = JSON.parse(localStorage.getItem(this.localStorageKey)) || [];
    this.recentlyViewedProducts = storedProducts;
    this.renderProducts();
  }

  renderProducts() {
    const container = this.querySelector('.recently-viewed-products .swiper-wrapper');
    if (!container) return;

    container.innerHTML = '';

    const productTemplate = this.querySelector('template.recently-viewed--item-template');
    if (!productTemplate) return;

    if (this.recentlyViewedProducts.length === 0) {
      // hide the section if no products
      this.closest('.shopify-section').style.display = 'none';
      return
    }
    this.recentlyViewedProducts.forEach(product => {
        const productElement = productTemplate.content.cloneNode(true);
        const productLink = `/products/${product.handle}`;

        const hoverImage = productElement.querySelector('.more-in-collection__image--hover');
        if (hoverImage) {
          if (product.hoverImage) {
            hoverImage.src = product.hoverImage + '&width=400';
          } else {
            hoverImage.remove();
          }
        }

        const productFormDom = productElement.querySelector('product-form')
        if (productFormDom) {
          if (product.variantId && product.id && productFormDom.querySelector('input[name="id"]') && productFormDom.querySelector('input[name="product-id"]')) {
            productFormDom.querySelector('input[name="id"]').value = product.variantId;
            productFormDom.querySelector('input[name="product-id"]').value = product.id;
          } else {
            productFormDom.remove();
          }
        }

        const quickViewDom = productElement.querySelector('quick-view');
        if (quickViewDom) {
          quickViewDom.setAttribute('data-product-url', productLink);
        }

        const currentStoreCode = getCookie('mor_store_code');
        const priceDom = productElement.querySelector('.more-in-collection__price')
        if (priceDom) {
          if (currentStoreCode && product.storePrice) {
            const priceInfo = product.storePrice[currentStoreCode]

            if (priceInfo) {
              const { webPrice, regionPrice, mapPrice, onSale } = priceInfo;
              let priceToDisplay = ''
              if (mapPrice > webPrice) {
                  priceToDisplay = `<span data-store-price-value="">See Price in Cart</span>`;
              } else if (onSale && webPrice < regionPrice) {
                  priceToDisplay = `<span data-store-price-value="">$${webPrice} </span><span data-store-original-price-value="">$${regionPrice}</span>`;
              } else if (onSale && webPrice >= regionPrice) {
                  priceToDisplay = `<span data-store-price-value="">$${webPrice}</span>`;
              } else {
                  priceToDisplay = `<span data-store-price-value="">$${webPrice}</span>`;
              }

              priceDom.innerHTML = priceToDisplay
            } else {
              priceDom.remove()
            }
          } else {
            priceDom.remove()
          }
        }

        const quickLookDom = productElement.querySelector('.more-in-collection__quicklook')
        if (quickLookDom) {
          productElement.querySelector('.more-in-collection__quicklook').href = productLink;
        }

        productElement.querySelector('product-collect').setAttribute('product-handle', product.handle);
        productElement.querySelector('.more-in-collection__title-link').innerHTML = product.title;
        productElement.querySelector('.more-in-collection__image-wrapper img').src = product.image + '&width=400';
        productElement.querySelector('product-collect').setAttribute('product-id', product.id);
        productElement.querySelector('.more-in-collection__title-link').href = productLink;
        productElement.querySelector('.more-in-collection__link').href = productLink;

        container.appendChild(productElement);
    });
  }
}

customElements.define('recently-viewed-products', RecentlyViewedProducts);

class StorePrice extends HTMLElement {
  constructor() {
    super();
    this.defaultProductPrice = ''
    this.storesPrice = {};
  }

  connectedCallback() {
    const storesPriceDom = this.querySelector('script[data-store-price]');
    this.defaultProductPrice = this.dataset.defaultPrice || ''
    if (!storesPriceDom) return

    const storesPriceString = storesPriceDom.textContent;
    // console.log('storesPriceString', storesPriceString)
    try {
      this.storesPrice = JSON.parse(storesPriceString);
    } catch (e) {
      this.storesPrice = {};
    }

    this.getCurrentStoreCode()
    // console.log('this.currentStoreCode', this.currentStoreCode)
    this.renderPrice();
    this.bindCustomAfterpayEvent()
  }

  bindCustomAfterpayEvent() {
    const customAfterpayDom = this.querySelector('.custom-after-pay')
    if (customAfterpayDom) {
      customAfterpayDom.addEventListener('click', () => {
        const afterpayModalDom = document.querySelector('custom-afterpay-modal')
        if (afterpayModalDom) afterpayModalDom.open()
      })
    }
  }

  formatPrice(value) {
    if (!value) return '';
    
    let _price = value.toString().replaceAll(',', '');
    const moneyFormat = this.dataset.moneyFormat || '${{amount}}';

    return moneyFormat.replace('{{amount}}', _price);
  }

  getFinalAndComparedPrice (currentStorePrice) {
    const res = {
      finalPrice: this.formatPrice(this.defaultProductPrice),
      comparedPrice: ''
    };

    if (currentStorePrice) {
      if (currentStorePrice.onSale === 'Y') {
        res.finalPrice = this.formatPrice(currentStorePrice.webPrice);
        res.comparedPrice = this.formatPrice(currentStorePrice.regionPrice);
      } else {
        res.finalPrice = this.formatPrice(currentStorePrice.regionPrice);
      }
    }

    return res;
  }

  renderPrice() {
    const priceDom = this.querySelector('[data-store-price-value]');
    const comparePriceDom = this.querySelector('[data-store-original-price-value]');
    let afterPayDom = this.querySelector('square-placement');
    const customAfterpayDom = this.querySelector('.custom-after-pay')

    const productInfo = this.closest('product-info');
    if (productInfo) {
      afterPayDom = productInfo.querySelector('square-placement');
    }
    const currentStorePrice = this.storesPrice[this.currentStoreCode];
    const mapPrice = currentStorePrice?.mapPrice;
    const webPrice = currentStorePrice?.webPrice;
    const regionPrice = currentStorePrice?.regionPrice;
    let finalPrice = regionPrice;
    let comparedPrice = ''

    if (mapPrice && mapPrice > Number(webPrice)) {
      finalPrice = 'See price in cart'
    } else {
      const res = this.getFinalAndComparedPrice(currentStorePrice)
      finalPrice = res.finalPrice
      comparedPrice = res.comparedPrice
    }

    priceDom ? priceDom.textContent = finalPrice : null;
    comparePriceDom ? comparePriceDom.textContent = comparedPrice : null;
    if (afterPayDom && finalPrice !== 'See price in cart') {
      afterPayDom.setAttribute('data-amount', finalPrice.replaceAll(',', '').replace(/[^\d.]/g, ''));
    }
    if (customAfterpayDom) {
      if (finalPrice === 'See price in cart') {
        customAfterpayDom.style.display = 'none';
      } else {
        const afterpayAmountString = finalPrice.replaceAll(',', '').replace(/[^\d.]/g, '');
        const afterpayAmount = Math.floor(Number(afterpayAmountString) / 22.33 * 100) / 100;
        customAfterpayDom.querySelector('.price-value').textContent = afterpayAmount;
      }
    }
  }

  getCurrentStoreCode() {
    const storeCode = this.getCookie('mor_store_code')

    if (!storeCode) return null;
    this.currentStoreCode = storeCode;
  }

  getCookie(name) {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
    return null;
  }
}

customElements.define('store-price', StorePrice);

class CustomAfterPayModal extends HTMLElement {
    constructor() {
      super();
      this.closeBtn = this.querySelector('.afterpay-close-button');
      this.overlaybg = this.querySelector('.modal-overlay');
    }

    open() {
        this.classList.add('active');
      }

      close() {
        this.classList.remove('active');
      }

    connectedCallback() {
      if (this.closeBtn) {
        this.closeBtn.addEventListener('click', this.close.bind(this));
      }
      
      if (this.overlaybg) {
        this.overlaybg.addEventListener('click', this.close.bind(this));
      }
    }
  }

customElements.define('custom-afterpay-modal', CustomAfterPayModal);