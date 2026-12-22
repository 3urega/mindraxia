import { Prec, StateEffect, StateField, type EditorState } from '@codemirror/state';
import { EditorView, keymap, ViewPlugin } from '@codemirror/view';
import { insertAtRange } from './document-insert';
import {
  filterSlashMenuActions,
  type InsertSnippetAction,
  type SlashMenuItem,
} from './editor-insert-snippets';

const SLASH_TRIGGER_REGEX = /(^|\s)\/([\wáéíóúñ-]*)$/;

export type SlashSpecialKind = 'openReferences' | 'openImageUpload';

export interface SlashSpecialPayload {
  kind: SlashSpecialKind;
  replaceFrom: number;
  replaceTo: number;
}

export interface SlashMenuContext {
  from: number;
  to: number;
  query: string;
  items: SlashMenuItem[];
  selectedIndex: number;
}

const setSlashMenu = StateEffect.define<SlashMenuContext | null>();

export const slashMenuField = StateField.define<SlashMenuContext | null>({
  create: () => null,
  update(value, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setSlashMenu)) return effect.value;
    }
    return value;
  },
});

function detectSlashContext(state: EditorState): SlashMenuContext | null {
  const main = state.selection.main;
  if (!main.empty) return null;
  const head = main.head;
  const line = state.doc.lineAt(head);
  const textBefore = state.doc.sliceString(line.from, head);
  const match = SLASH_TRIGGER_REGEX.exec(textBefore);
  if (!match) return null;
  const query = match[2] ?? '';
  const from = head - query.length - 1;
  const items = filterSlashMenuActions(query);
  if (items.length === 0) return null;
  return { from, to: head, query, items, selectedIndex: 0 };
}

let slashSpecialHandler: ((payload: SlashSpecialPayload) => void) | undefined;

export function setSlashSpecialHandler(handler?: (payload: SlashSpecialPayload) => void) {
  slashSpecialHandler = handler;
}

function applySlashItem(
  view: EditorView,
  menu: SlashMenuContext,
  item: InsertSnippetAction
): boolean {
  if (item.kind === 'openReferences') {
    slashSpecialHandler?.({
      kind: 'openReferences',
      replaceFrom: menu.from,
      replaceTo: menu.to,
    });
    view.dispatch({ effects: setSlashMenu.of(null) });
    return true;
  }
  if (item.kind === 'openImageUpload') {
    slashSpecialHandler?.({
      kind: 'openImageUpload',
      replaceFrom: menu.from,
      replaceTo: menu.to,
    });
    view.dispatch({ effects: setSlashMenu.of(null) });
    return true;
  }
  if (!item.snippet) return false;

  const doc = view.state.doc.toString();
  const { insertText, cursor } = insertAtRange(doc, menu.from, menu.to, item.snippet);
  view.dispatch({
    changes: { from: menu.from, to: menu.to, insert: insertText },
    selection: { anchor: cursor },
    effects: setSlashMenu.of(null),
  });
  return true;
}

const slashMenuPlugin = ViewPlugin.fromClass(
  class {
    menuEl: HTMLDivElement;

    constructor(public view: EditorView) {
      this.menuEl = document.createElement('div');
      this.menuEl.className = 'mindraxia-slash-menu';
      this.menuEl.setAttribute('role', 'listbox');
      const parent = view.dom.parentElement;
      if (parent && getComputedStyle(parent).position === 'static') {
        parent.style.position = 'relative';
      }
      parent?.appendChild(this.menuEl);
      this.render();
    }

    update() {
      this.render();
    }

    render() {
      const menu = this.view.state.field(slashMenuField);
      if (!menu) {
        this.menuEl.style.display = 'none';
        return;
      }
      const coords = this.view.coordsAtPos(menu.to);
      if (!coords) {
        this.menuEl.style.display = 'none';
        return;
      }
      const parent = this.view.dom.parentElement;
      const parentRect = parent?.getBoundingClientRect();
      const top = parentRect ? coords.top - parentRect.top + 20 : coords.top + 20;
      const left = parentRect ? coords.left - parentRect.left : coords.left;
      this.menuEl.style.display = 'block';
      this.menuEl.style.top = `${top}px`;
      this.menuEl.style.left = `${left}px`;

      this.menuEl.innerHTML = '';
      menu.items.forEach((item, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        if (index === menu.selectedIndex) button.className = 'is-selected';
        button.setAttribute('role', 'option');
        const strong = document.createElement('strong');
        strong.textContent = item.label;
        const span = document.createElement('span');
        span.textContent = item.description;
        button.append(strong, span);
        button.addEventListener('mousedown', (event) => {
          event.preventDefault();
          applySlashItem(this.view, menu, item);
        });
        this.menuEl.appendChild(button);
      });
    }

    destroy() {
      this.menuEl.remove();
    }
  }
);

function moveSelection(view: EditorView, delta: number): boolean {
  const menu = view.state.field(slashMenuField);
  if (!menu) return false;
  const next = (menu.selectedIndex + delta + menu.items.length) % menu.items.length;
  view.dispatch({ effects: setSlashMenu.of({ ...menu, selectedIndex: next }) });
  return true;
}

function confirmSelection(view: EditorView): boolean {
  const menu = view.state.field(slashMenuField);
  if (!menu) return false;
  return applySlashItem(view, menu, menu.items[menu.selectedIndex]);
}

function closeMenu(view: EditorView): boolean {
  const menu = view.state.field(slashMenuField);
  if (!menu) return false;
  view.dispatch({ effects: setSlashMenu.of(null) });
  return true;
}

export function createSlashMenuExtensions() {
  return [
    slashMenuField,
    EditorView.updateListener.of((update) => {
      if (!update.docChanged && !update.selectionSet) return;
      const detected = detectSlashContext(update.state);
      const current = update.state.field(slashMenuField);
      if (detected) {
        const sameAnchor = current && current.from === detected.from;
        const selectedIndex = sameAnchor
          ? Math.min(current.selectedIndex, detected.items.length - 1)
          : 0;
        if (
          !current ||
          current.from !== detected.from ||
          current.query !== detected.query ||
          current.items.length !== detected.items.length
        ) {
          update.view.dispatch({
            effects: setSlashMenu.of({ ...detected, selectedIndex }),
          });
        }
      } else if (current) {
        update.view.dispatch({ effects: setSlashMenu.of(null) });
      }
    }),
    slashMenuPlugin,
    Prec.highest(
      keymap.of([
        { key: 'ArrowDown', run: (view) => moveSelection(view, 1) },
        { key: 'ArrowUp', run: (view) => moveSelection(view, -1) },
        { key: 'Enter', run: confirmSelection },
        { key: 'Escape', run: closeMenu },
      ])
    ),
  ];
}