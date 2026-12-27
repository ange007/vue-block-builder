export const uiActions = {
  toggleLayersPanel(): void {
    this.layersPanel.isShow = !this.layersPanel.isShow;
  },

  showAddModal(types: string[] = [], options: { atRoot?: boolean; atIndex?: number | null } = {}) {
    // Nothing is added where the permissions say no (the control is hidden too; this is the stop).
    if (!this.can('insert', options.atRoot ? null : (this.selected?.element ?? null))) {
      return;
    }

    this.insertModal = {
      isShow: true,
      types,
      atRoot: !!options.atRoot,
      atIndex: typeof options.atIndex === 'number' ? options.atIndex : null
    };
  },

  hideAddModal() {
    this.insertModal = {
      isShow: false,
      types: [],
      atRoot: false,
      atIndex: null
    };
  },

  showOptionsModal() {
    this.optionsModal = {
      isShow: true
    };
  },

  hideOptionsModal() {
    this.optionsModal = {
      isShow: false
    };
  },

  showShortcutsHelp() {
    this.shortcutsHelp = {
      isShow: true
    };
  },

  hideShortcutsHelp() {
    this.shortcutsHelp = {
      isShow: false
    };
  },

  showExportModal() {
    this.exportModal = {
      isShow: true
    };
  },

  hideExportModal() {
    this.exportModal = {
      isShow: false
    };
  },

  showContrastModal() {
    this.contrastModal = {
      isShow: true
    };
  },

  hideContrastModal() {
    this.contrastModal = {
      isShow: false
    };
  },

  showCommandPalette() {
    this.commandPalette = {
      isShow: true
    };
  },

  hideCommandPalette() {
    this.commandPalette = {
      isShow: false
    };
  },

  toggleCommandPalette() {
    this.commandPalette = {
      isShow: !this.commandPalette.isShow
    };
  },

  showFocusOrderModal() {
    this.focusOrderModal = {
      isShow: true
    };
  },

  hideFocusOrderModal() {
    this.focusOrderModal = {
      isShow: false
    };
  },

  showPageChecksModal() {
    this.pageChecksModal = {
      isShow: true
    };
  },

  hidePageChecksModal() {
    this.pageChecksModal = {
      isShow: false
    };
  },

  showImportModal() {
    this.importModal = {
      isShow: true
    };
  },

  hideImportModal() {
    this.importModal = {
      isShow: false
    };
  },

  showCodeModal() {
    this.codeModal = {
      isShow: true
    };
  },

  hideCodeModal() {
    this.codeModal = {
      isShow: false
    };
  },

  showOptionsPanel() {
    this.optionsPanel = {
      isShow: true
    };
  },

  hideOptionsPanel() {
    this.optionsPanel = {
      isShow: false
    };
  }
};
