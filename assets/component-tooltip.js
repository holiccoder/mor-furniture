class Tooltip extends HTMLElement {
  constructor() {
    super();
    this.contentElement = null;
    this.triggerElement = null;
    this.position = this.getAttribute('position') || 'top';
    this.trigger = this.getAttribute('trigger') || 'hover';
    this.closeTimeout = null;
  }

  connectedCallback() {
    this.classList.add('tooltip');
    this.setupSlots();
    
    // Handle document clicks for closing tooltip
    document.addEventListener('click', (e) => {
      if (!this.contains(e.target) && this.isVisible()) {
        this.hide();
      }
    });
  }

  disconnectedCallback() {
    if (this.triggerElement) {
      this.triggerElement.removeEventListener('click', this.handleClick);
      this.triggerElement.removeEventListener('mouseenter', this.handleMouseEnter);
      this.triggerElement.removeEventListener('mouseleave', this.handleMouseLeave);
    }
    if (this.contentElement) {
      this.contentElement.removeEventListener('mouseenter', this.handleMouseEnter);
      this.contentElement.removeEventListener('mouseleave', this.handleMouseLeave);
    }
  }

  setupSlots() {
    // Create trigger slot
    const triggerSlot = document.createElement('slot');
    triggerSlot.name = 'trigger';
    this.appendChild(triggerSlot);

    // Create content slot
    const contentSlot = document.createElement('slot');
    contentSlot.name = 'content';
    contentSlot.setAttribute('data-position', this.position);
    this.appendChild(contentSlot);

    // Wait for slots to be populated
    Promise.all([
      customElements.whenDefined('tool-tip'),
      new Promise(resolve => requestAnimationFrame(resolve))
    ]).then(() => {
      // Get slotted elements
      this.triggerElement = this.querySelector('[slot="trigger"]');
      this.contentElement = this.querySelector('[slot="content"]');

      if (this.triggerElement && this.contentElement) {
        this.setupEventListeners();
      }
    });
  }

  setupEventListeners() {
    // Bind event handlers
    this.handleClick = this.handleClick.bind(this);
    this.handleMouseEnter = this.handleMouseEnter.bind(this);
    this.handleMouseLeave = this.handleMouseLeave.bind(this);

    if (this.trigger === 'hover' || this.trigger === 'both') {
      this.triggerElement.addEventListener('mouseenter', this.handleMouseEnter);
      this.triggerElement.addEventListener('mouseleave', this.handleMouseLeave);
      this.contentElement.addEventListener('mouseenter', this.handleMouseEnter);
      this.contentElement.addEventListener('mouseleave', this.handleMouseLeave);
    }
    
    if (this.trigger === 'click' || this.trigger === 'both') {
      this.triggerElement.addEventListener('click', this.handleClick);
    }
  }

  handleClick(event) {
    event.stopPropagation();
    this.toggle();
  }

  handleMouseEnter() {
    clearTimeout(this.closeTimeout);
    this.show();
  }

  handleMouseLeave() {
    this.closeTimeout = setTimeout(() => this.hide(), 100);
  }

  show() {
    this.contentElement.classList.add('active');
  }

  hide() {
    this.contentElement.classList.remove('active');
  }

  toggle() {
    if (this.isVisible()) {
      this.hide();
    } else {
      this.show();
    }
  }

  isVisible() {
    return this.contentElement.classList.contains('active');
  }
}

customElements.define('tool-tip', Tooltip);